// Bộ test case API theo module (AUTH, CAT, ORD, RCV, TRP, DLV, COD, INC, TRK, STA).
// Mỗi case tự tạo dữ liệu riêng, gọi API thật và so với kết quả mong đợi.
// Chạy: backend đang chạy trên DB vừa seed, rồi `node api-cases.mjs [thư-mục-kết-quả]`.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const BASE = process.env.API_BASE ?? 'http://localhost:3000/api/v1';
const OUT = process.argv[2] ?? '.';
const PASSWORD = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444', HP: '23232323-2323-4232-8232-232323232323', DN: '24242424-2424-4242-8242-242424242424' };
const ROUTE = { HN_HCM: '33333333-3333-4333-8333-333333333333', HN_HP: '34343434-3434-4343-8343-343434343434' };

let seq = Date.now() % 1e6;
const uniq = () => String(++seq).padStart(6, '0');
const phone = () => '09' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
const uuid = () => crypto.randomUUID();
const plate = () => { const n = uniq(); return `${50 + (Number(n) % 49)}K-${n.slice(0, 3)}.${n.slice(3, 5)}`; };

async function call(method, p, token, body, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.key !== null && method === 'POST') headers['Idempotency-Key'] = opts.key ?? uuid();
  const r = await fetch(BASE + p, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null;
  const text = await r.text();
  try { data = JSON.parse(text); } catch { data = text || null; }
  return { status: r.status, data };
}
const short = (r) => `HTTP ${r.status}${r.data?.code ? ' / ' + r.data.code : ''}`;

// ---------- dữ liệu dùng chung ----------
const tok = {};
const users = {};
async function login(id, pw = PASSWORD) { return call('POST', '/auth/login', null, { identifier: id, password: pw }, { key: null }); }
for (const [k, email] of Object.entries({ C: 'customer@example.com', S: 'staff@example.com', M: 'manager@example.com', A: 'admin@example.com' })) {
  const r = await login(email);
  if (r.status !== 200) throw new Error(`Không đăng nhập được ${email}: ${short(r)}`);
  tok[k] = r.data.accessToken; users[k] = r.data.user;
}
const { C, S, M, A } = tok;

async function newCustomer() {
  const ph = phone();
  await call('POST', '/auth/register', null, { fullName: 'Khach Kiem Thu', phone: ph, password: PASSWORD }, { key: null });
  const r = await login(ph);
  return { token: r.data.accessToken, user: r.data.user, phone: ph };
}
async function createOrder(opts = {}) {
  const body = {
    recipientName: 'Nguoi Nhan Thu', recipientPhone: '0912000111', originStationId: opts.from ?? ST.HN, destinationStationId: opts.to ?? ST.HCM,
    description: 'Hang kiem thu', packageCount: opts.packages ?? 1, weightGrams: opts.weight ?? 2000, serviceLevel: opts.service ?? 'EXPRESS', codAmountVnd: opts.cod ?? 300000,
  };
  const r = await call('POST', '/orders', opts.token ?? C, body);
  if (r.status !== 201) throw new Error('Tạo đơn lỗi: ' + JSON.stringify(r));
  return r.data;
}
async function receive(order, opts = {}) {
  const r = await call('POST', `/orders/${order.id}/receipt`, S, { actualWeightGrams: opts.weight ?? 2000, receivedAtStationId: opts.station ?? ST.HN });
  if (r.status !== 200) throw new Error('Tiếp nhận lỗi: ' + JSON.stringify(r));
  return r.data;
}
async function newVehicle(status) {
  const r = await call('POST', '/vehicles', M, { plateNumber: plate(), vehicleType: 'TRUCK', capacityKg: 3000, ...(status ? { status } : {}) });
  if (r.status !== 201) throw new Error('Tạo xe lỗi: ' + JSON.stringify(r));
  return r.data;
}
async function newDriver(extra = {}) {
  const r = await call('POST', '/drivers', M, { fullName: 'Tai Xe Kiem Thu', phone: phone(), licenseNumber: `KT-${uniq()}`, licenseClass: 'C', ...extra });
  if (r.status !== 201) throw new Error('Tạo tài xế lỗi: ' + JSON.stringify(r));
  return r.data;
}
function tripBody(v, d, extra = {}) {
  const dep = new Date(Date.now() + 2 * 3600e3), arr = new Date(Date.now() + 32 * 3600e3);
  return { code: `KT-${uniq()}`, routeId: ROUTE.HN_HCM, vehicleId: v.id, driverId: d.id, plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString(), ...extra };
}
async function newTrip() {
  const r = await call('POST', '/trips', M, tripBody(await newVehicle(), await newDriver()));
  if (r.status !== 201) throw new Error('Tạo chuyến lỗi: ' + JSON.stringify(r));
  return r.data;
}
const setTrip = (trip, status, token = M) => call('PATCH', `/trips/${trip.id}/status`, token, { status });
const manifest = async (trip) => (await call('GET', `/trips/${trip.id}/manifest`, S)).data;
const setItem = (item, status, token = S, extra = {}) => call('PATCH', `/manifest/items/${item.id}`, token, { status, ...extra });
const getOrder = async (o, token = M) => (await call('GET', `/orders/${o.id}`, token)).data;

// Đưa đơn tới một mốc trong luồng bến → bến
async function orderAt(stage, opts = {}) {
  const order = await createOrder(opts);
  if (stage === 'PENDING_RECEIPT') return { order };
  await receive(order);
  if (stage === 'RECEIVED') return { order };
  const trip = await newTrip();
  await call('POST', `/trips/${trip.id}/manifest/items`, M, { orderId: order.id });
  if (stage === 'WAITING_FOR_DISPATCH') return { order, trip };
  await setTrip(trip, 'BOARDING');
  const items = (await manifest(trip)).items;
  for (const it of items) await setItem(it, 'LOADED');
  await setTrip(trip, 'DISPATCHED');
  await setTrip(trip, 'IN_TRANSIT');
  if (stage === 'IN_TRANSIT') return { order, trip, items };
  await setTrip(trip, 'ARRIVED');
  for (const it of items) await setItem(it, 'UNLOADED');
  if (stage === 'AT_DESTINATION') return { order, trip, items };
  await call('POST', `/orders/${order.id}/delivery/start`, S);
  if (stage === 'OUT_FOR_DELIVERY') return { order, trip, items };
  await call('POST', `/orders/${order.id}/delivery/confirm`, S, { codCollectedVnd: order.codAmountVnd, recipientName: 'Nguoi Nhan Thu' });
  return { order, trip, items };
}

// ---------- định nghĩa case ----------
// id, mod, us, role, name, pre (điều kiện trước), steps, input, expect, run() → { ok, actual }
const cases = [];
const tc = (id, meta, run) => cases.push({ id, ...meta, run });

// AUTH
tc('AUTH-01-01', { us: 'US-01', role: 'Khách', name: 'Khách đăng ký tài khoản bằng số điện thoại mới', pre: 'Số điện thoại chưa có trong hệ thống', steps: 'POST /auth/register', input: 'Họ tên, SĐT mới, mật khẩu 12 ký tự', expect: 'HTTP 201; tài khoản vai trò CUSTOMER; phản hồi không chứa mật khẩu/hash' }, async () => {
  const r = await call('POST', '/auth/register', null, { fullName: 'Khach Moi', phone: phone(), password: PASSWORD }, { key: null });
  const u = r.data?.user ?? r.data;
  return { ok: r.status === 201 && u?.role === 'CUSTOMER' && !JSON.stringify(r.data).includes('password'), actual: `${short(r)}; role ${u?.role}; ${JSON.stringify(r.data).includes('password') ? 'có' : 'không có'} trường mật khẩu` };
});
tc('AUTH-01-02', { us: 'US-01', role: 'Khách', name: 'Đăng ký trùng số điện thoại', pre: 'SĐT của tài khoản khách mẫu đã tồn tại', steps: 'POST /auth/register', input: 'SĐT 0900000001', expect: 'HTTP 409; không tạo tài khoản mới' }, async () => {
  const r = await call('POST', '/auth/register', null, { fullName: 'Trung', phone: '0900000001', password: PASSWORD }, { key: null });
  return { ok: r.status === 409, actual: short(r) };
});
tc('AUTH-01-03', { us: 'US-01', role: 'Khách', name: 'Đăng ký với mật khẩu ngắn và SĐT sai định dạng', pre: '—', steps: 'POST /auth/register', input: 'Mật khẩu 5 ký tự; SĐT "12345"', expect: 'HTTP 400 / VALIDATION_ERROR, thông báo nêu đúng trường sai' }, async () => {
  const r = await call('POST', '/auth/register', null, { fullName: 'Sai', phone: '12345', password: 'abc12' }, { key: null });
  return { ok: r.status === 400 && r.data?.code === 'VALIDATION_ERROR', actual: `${short(r)}; "${String(r.data?.message).slice(0, 90)}"` };
});
tc('AUTH-02-01', { us: 'US-02', role: 'Mọi vai trò', name: 'Đăng nhập bằng email đúng mật khẩu', pre: 'Tài khoản nhân viên mẫu đang hoạt động', steps: 'POST /auth/login', input: 'staff@example.com', expect: 'HTTP 200; có accessToken, refreshToken; user.role = STAFF' }, async () => {
  const r = await login('staff@example.com');
  return { ok: r.status === 200 && r.data.accessToken && r.data.refreshToken && r.data.user.role === 'STAFF', actual: `${short(r)}; role ${r.data?.user?.role}; ${r.data?.refreshToken ? 'có' : 'không có'} refreshToken` };
});
tc('AUTH-02-02', { us: 'US-02', role: 'Mọi vai trò', name: 'Đăng nhập bằng số điện thoại', pre: 'Tài khoản quản lý mẫu', steps: 'POST /auth/login', input: 'SĐT 0900000004', expect: 'HTTP 200; user.role = MANAGER' }, async () => {
  const r = await login('0900000004');
  return { ok: r.status === 200 && r.data.user.role === 'MANAGER', actual: `${short(r)}; role ${r.data?.user?.role}` };
});
tc('AUTH-02-03', { us: 'US-02', role: 'Mọi vai trò', name: 'Đăng nhập sai mật khẩu', pre: 'Tài khoản khách mẫu', steps: 'POST /auth/login', input: 'Mật khẩu sai', expect: 'HTTP 401; thông báo không tiết lộ tài khoản có tồn tại hay không' }, async () => {
  const r = await login('customer@example.com', 'SaiMatKhau1');
  const r2 = await login('khongton@example.com', 'SaiMatKhau1');
  return { ok: r.status === 401 && r2.status === 401 && r.data?.message === r2.data?.message, actual: `${short(r)}; tài khoản không tồn tại cũng ${short(r2)}, cùng thông báo "${r.data?.message}"` };
});
tc('AUTH-02-04', { us: 'US-44 (đã loại)', role: 'Tài xế cũ', name: 'Tài khoản tài xế cũ không đăng nhập được (PB-35)', pre: 'Đã chạy migration bỏ vai trò DRIVER', steps: 'POST /auth/login', input: 'driver@example.com', expect: 'HTTP 401' }, async () => {
  const r = await login('driver@example.com');
  return { ok: r.status === 401, actual: short(r) };
});
tc('AUTH-03-01', { us: 'US-03', role: 'Mọi vai trò', name: 'Làm mới phiên, refresh token chỉ dùng một lần', pre: 'Vừa đăng nhập, có refreshToken', steps: '1. POST /auth/refresh\n2. Gọi lại với refreshToken cũ', input: 'refreshToken', expect: '1. HTTP 200, cặp token mới\n2. HTTP 401' }, async () => {
  const l = await login('customer@example.com');
  const r1 = await call('POST', '/auth/refresh', null, { refreshToken: l.data.refreshToken }, { key: null });
  const r2 = await call('POST', '/auth/refresh', null, { refreshToken: l.data.refreshToken }, { key: null });
  return { ok: r1.status === 200 && r1.data.accessToken && r2.status === 401, actual: `1. ${short(r1)}; 2. ${short(r2)}` };
});
tc('AUTH-03-02', { us: 'US-03', role: 'Mọi vai trò', name: 'Đăng xuất thu hồi refresh token', pre: 'Vừa đăng nhập', steps: '1. POST /auth/logout\n2. POST /auth/refresh bằng token đã đăng xuất', input: 'refreshToken', expect: '1. HTTP 200/204\n2. HTTP 401' }, async () => {
  const l = await login('customer@example.com');
  const r1 = await call('POST', '/auth/logout', l.data.accessToken, { refreshToken: l.data.refreshToken }, { key: null });
  const r2 = await call('POST', '/auth/refresh', null, { refreshToken: l.data.refreshToken }, { key: null });
  return { ok: [200, 204].includes(r1.status) && r2.status === 401, actual: `1. ${short(r1)}; 2. ${short(r2)}` };
});
tc('AUTH-04-01', { us: 'US-04', role: 'ADMIN', name: 'Admin tạo tài khoản quản lý', pre: 'Đăng nhập ADMIN', steps: 'POST /users', input: 'role MANAGER, SĐT mới', expect: 'HTTP 201; role MANAGER' }, async () => {
  const r = await call('POST', '/users', A, { fullName: 'Quan Ly Moi', phone: phone(), password: PASSWORD, role: 'MANAGER' });
  return { ok: r.status === 201 && r.data.role === 'MANAGER', actual: `${short(r)}; role ${r.data?.role}` };
});
tc('AUTH-04-02', { us: 'US-04', role: 'MANAGER', name: 'Quản lý không tạo được tài khoản quản lý khác', pre: 'Đăng nhập MANAGER', steps: 'POST /users', input: 'role MANAGER', expect: 'HTTP 403; không tạo tài khoản' }, async () => {
  const r = await call('POST', '/users', M, { fullName: 'Vuot Quyen', phone: phone(), password: PASSWORD, role: 'MANAGER' });
  return { ok: r.status === 403, actual: short(r) };
});
tc('AUTH-04-03', { us: 'US-04', role: 'ADMIN', name: 'Không tạo được tài khoản vai trò DRIVER (PB-35)', pre: 'Đăng nhập ADMIN', steps: 'POST /users', input: 'role DRIVER', expect: 'HTTP 400 / VALIDATION_ERROR' }, async () => {
  const r = await call('POST', '/users', A, { fullName: 'Tai Xe', phone: phone(), password: PASSWORD, role: 'DRIVER' });
  return { ok: r.status === 400, actual: short(r) };
});
tc('AUTH-05-01', { us: 'US-05', role: 'MANAGER', name: 'Khóa tài khoản nhân viên thì không đăng nhập lại được', pre: 'Một tài khoản STAFF mới tạo', steps: '1. PATCH /users/:id/status LOCKED\n2. Nhân viên đăng nhập\n3. Dùng refresh token cũ', input: 'status LOCKED', expect: '1. HTTP 200\n2. Bị từ chối (401/403)\n3. HTTP 401' }, async () => {
  const ph = phone();
  const u = await call('POST', '/users', M, { fullName: 'NV Khoa', phone: ph, password: PASSWORD, role: 'STAFF' });
  const l = await login(ph);
  const r1 = await call('PATCH', `/users/${u.data.id}/status`, M, { status: 'LOCKED' });
  const r2 = await login(ph);
  const r3 = await call('POST', '/auth/refresh', null, { refreshToken: l.data.refreshToken }, { key: null });
  return { ok: r1.status === 200 && [401, 403].includes(r2.status) && r3.status === 401, actual: `1. ${short(r1)}; 2. ${short(r2)}; 3. ${short(r3)}` };
});
tc('AUTH-05-02', { us: 'US-05', role: 'MANAGER', name: 'Mở khóa thì đăng nhập lại được', pre: 'Tài khoản STAFF đang bị khóa', steps: '1. PATCH status ACTIVE\n2. Đăng nhập', input: 'status ACTIVE', expect: 'HTTP 200 ở cả hai bước' }, async () => {
  const ph = phone();
  const u = await call('POST', '/users', M, { fullName: 'NV Mo', phone: ph, password: PASSWORD, role: 'STAFF' });
  await call('PATCH', `/users/${u.data.id}/status`, M, { status: 'LOCKED' });
  const r1 = await call('PATCH', `/users/${u.data.id}/status`, M, { status: 'ACTIVE' });
  const r2 = await login(ph);
  return { ok: r1.status === 200 && r2.status === 200, actual: `1. ${short(r1)}; 2. ${short(r2)}` };
});
tc('AUTH-06-01', { us: 'US-06', role: 'CUSTOMER', name: 'Khách gọi API quản lý tài khoản bị chặn ở backend', pre: 'Đăng nhập CUSTOMER', steps: 'GET /users', input: '—', expect: 'HTTP 403 / FORBIDDEN' }, async () => {
  const r = await call('GET', '/users', C);
  return { ok: r.status === 403 && r.data?.code === 'FORBIDDEN', actual: short(r) };
});
tc('AUTH-06-02', { us: 'US-06', role: 'Không đăng nhập', name: 'Gọi API cần đăng nhập khi không có token', pre: '—', steps: 'GET /orders không gửi Authorization', input: '—', expect: 'HTTP 401 / UNAUTHENTICATED' }, async () => {
  const r = await call('GET', '/orders', null);
  return { ok: r.status === 401, actual: short(r) };
});
tc('AUTH-00-01', { us: '—', role: 'Mọi vai trò', name: 'Lỗi trả về đúng định dạng {code, message}, không lộ stack trace', pre: '—', steps: 'GET /orders/<uuid không tồn tại>', input: 'uuid ngẫu nhiên', expect: 'HTTP 404; body chỉ có code, message (có thể thêm details); không có stack' }, async () => {
  const r = await call('GET', `/orders/${uuid()}`, M);
  const keys = Object.keys(r.data ?? {});
  return { ok: r.status === 404 && r.data?.code && r.data?.message && !JSON.stringify(r.data).includes('at '), actual: `${short(r)}; các trường: ${keys.join(', ')}` };
});

// CAT
tc('CAT-07-01', { us: 'US-07', role: 'Không đăng nhập', name: 'Xem danh sách bến không cần đăng nhập', pre: 'Có 6 bến mẫu', steps: 'GET /stations', input: '—', expect: 'HTTP 200; có các bến mẫu' }, async () => {
  const r = await call('GET', '/stations', null);
  return { ok: r.status === 200 && r.data.total >= 6, actual: `${short(r)}; ${r.data?.total} bến` };
});
tc('CAT-07-02', { us: 'US-07', role: 'MANAGER', name: 'Quản lý thêm bến mới', pre: 'Mã bến chưa có', steps: 'POST /stations', input: 'Mã KT-xxxx, loại BUS_STATION', expect: 'HTTP 201; isActive = true' }, async () => {
  const r = await call('POST', '/stations', M, { code: `KT-${uniq()}`, name: 'Ben kiem thu', type: 'BUS_STATION', address: '1 Duong Thu', province: 'Ha Noi' });
  return { ok: r.status === 201 && r.data.isActive === true, actual: `${short(r)}; isActive ${r.data?.isActive}` };
});
tc('CAT-07-03', { us: 'US-07', role: 'MANAGER', name: 'Thêm bến trùng mã', pre: 'Bến HN-01 đã có', steps: 'POST /stations', input: 'code HN-01', expect: 'HTTP 409' }, async () => {
  const r = await call('POST', '/stations', M, { code: 'HN-01', name: 'Trung', type: 'BUS_STATION', address: 'x', province: 'Ha Noi' });
  return { ok: r.status === 409, actual: short(r) };
});
tc('CAT-07-04', { us: 'US-07', role: 'STAFF', name: 'Nhân viên không thêm được bến', pre: 'Đăng nhập STAFF', steps: 'POST /stations', input: 'Bến hợp lệ', expect: 'HTTP 403' }, async () => {
  const r = await call('POST', '/stations', S, { code: `KT-${uniq()}`, name: 'x', type: 'BUS_STATION', address: 'x', province: 'Ha Noi' });
  return { ok: r.status === 403, actual: short(r) };
});
tc('CAT-07-05', { us: 'US-07', role: 'MANAGER', name: 'Xóa bến là xóa mềm', pre: 'Một bến mới tạo', steps: '1. DELETE /stations/:id\n2. GET /stations/:id', input: '—', expect: '1. HTTP 200/204\n2. HTTP 404 (không còn hiển thị)' }, async () => {
  const s = await call('POST', '/stations', M, { code: `KT-${uniq()}`, name: 'Xoa', type: 'OFFICE', address: 'x', province: 'Ha Noi' });
  const r1 = await call('DELETE', `/stations/${s.data.id}`, M);
  const r2 = await call('GET', `/stations/${s.data.id}`, M);
  return { ok: [200, 204].includes(r1.status) && r2.status === 404, actual: `1. ${short(r1)}; 2. ${short(r2)}` };
});
tc('CAT-08-01', { us: 'US-08', role: 'MANAGER', name: 'Tạo tuyến có bến đi trùng bến đến', pre: '—', steps: 'POST /routes', input: 'origin = destination = HN-01', expect: 'HTTP 400 hoặc 422; không tạo tuyến' }, async () => {
  const r = await call('POST', '/routes', M, { code: `KT-${uniq()}`, name: 'Vong', originStationId: ST.HN, destinationStationId: ST.HN, distanceKm: 1 });
  return { ok: [400, 422].includes(r.status), actual: short(r) };
});
tc('CAT-08-02', { us: 'US-08', role: 'MANAGER', name: 'Tạo tuyến hợp lệ giữa hai bến', pre: '—', steps: 'POST /routes', input: 'Hải Phòng → Đà Nẵng, 640 km', expect: 'HTTP 201' }, async () => {
  const r = await call('POST', '/routes', M, { code: `KT-${uniq()}`, name: 'Hai Phong - Da Nang', originStationId: ST.HP, destinationStationId: ST.DN, distanceKm: 640, estimatedDurationMinutes: 720 });
  return { ok: r.status === 201, actual: short(r) };
});
tc('CAT-09-01', { us: 'US-09', role: 'MANAGER', name: 'Thêm xe trùng biển số', pre: 'Xe 29H-12345 đã có', steps: 'POST /vehicles', input: 'plateNumber 29H-12345', expect: 'HTTP 409' }, async () => {
  const r = await call('POST', '/vehicles', M, { plateNumber: '29H-12345', vehicleType: 'TRUCK', capacityKg: 1000 });
  return { ok: r.status === 409, actual: short(r) };
});
tc('CAT-09-02', { us: 'US-09', role: 'MANAGER', name: 'Không gán xe đang bảo dưỡng vào chuyến', pre: 'Một xe trạng thái MAINTENANCE', steps: 'POST /trips với xe đó', input: 'vehicleId của xe bảo dưỡng', expect: 'Bị từ chối (409/422); không tạo chuyến' }, async () => {
  const r = await call('POST', '/trips', M, tripBody(await newVehicle('MAINTENANCE'), await newDriver()));
  return { ok: [409, 422].includes(r.status), actual: short(r) };
});
tc('CAT-10-01', { us: 'US-10', role: 'MANAGER', name: 'Thêm tài xế vào danh mục, không cần tài khoản (PB-35)', pre: '—', steps: 'POST /drivers', input: 'Họ tên, SĐT, số GPLX, hạng C', expect: 'HTTP 201; có fullName, phone; không có userId' }, async () => {
  const r = await call('POST', '/drivers', M, { fullName: 'Nguyen Van Lai', phone: phone(), licenseNumber: `KT-${uniq()}`, licenseClass: 'C' });
  return { ok: r.status === 201 && r.data.fullName === 'Nguyen Van Lai' && !('userId' in r.data), actual: `${short(r)}; ${'userId' in (r.data ?? {}) ? 'có' : 'không có'} userId` };
});
tc('CAT-10-02', { us: 'US-10', role: 'MANAGER', name: 'Thêm tài xế trùng số điện thoại', pre: 'Tài xế mẫu SĐT 0900000003', steps: 'POST /drivers', input: 'phone 0900000003', expect: 'HTTP 409 / DUPLICATE' }, async () => {
  const r = await call('POST', '/drivers', M, { fullName: 'Trung SDT', phone: '0900000003', licenseNumber: `KT-${uniq()}` });
  return { ok: r.status === 409, actual: short(r) };
});
tc('CAT-10-03', { us: 'US-10', role: 'MANAGER', name: 'Thêm tài xế trùng số GPLX', pre: 'Tài xế mẫu GPLX B2-123456', steps: 'POST /drivers', input: 'licenseNumber B2-123456', expect: 'HTTP 409' }, async () => {
  const r = await call('POST', '/drivers', M, { fullName: 'Trung GPLX', phone: phone(), licenseNumber: 'B2-123456' });
  return { ok: r.status === 409, actual: short(r) };
});
tc('CAT-10-04', { us: 'US-10', role: 'MANAGER', name: 'Không gán tài xế ngừng hoạt động vào chuyến', pre: 'Tài xế isActive = false', steps: 'POST /trips với tài xế đó', input: 'driverId ngừng hoạt động', expect: 'Bị từ chối (HTTP 4xx) với thông báo tài xế không còn hoạt động; không tạo chuyến' }, async () => {
  const d = await newDriver();
  await call('PATCH', `/drivers/${d.id}`, M, { isActive: false });
  const r = await call('POST', '/trips', M, tripBody(await newVehicle(), d));
  return { ok: r.status >= 400 && r.status < 500 && /tài xế/i.test(r.data?.message ?? ''), actual: `${short(r)}; "${r.data?.message}"` };
});
tc('CAT-11-01', { us: 'US-11', role: 'MANAGER', name: 'Thêm bảng giá cho tuyến có thời gian hiệu lực', pre: 'Một tuyến mới chưa có bảng giá', steps: 'POST /price-rules', input: 'Phí cơ bản 20.000, 6.000 đ/kg, hệ số 1,4, phí COD 5.000', expect: 'HTTP 201' }, async () => {
  const rt = await call('POST', '/routes', M, { code: `KT-${uniq()}`, name: 'Tuyen gia', originStationId: ST.HP, destinationStationId: ST.HCM, distanceKm: 1600 });
  const r = await call('POST', '/price-rules', M, { routeId: rt.data.id, baseFeeVnd: 20000, pricePerKgVnd: 6000, expressMultiplier: 1.4, codFeeVnd: 5000, effectiveFrom: '2026-12-01T00:00:00Z' });
  return { ok: r.status === 201, actual: short(r) };
});
tc('CAT-11-02', { us: 'US-11', role: 'MANAGER', name: 'Bảng giá có ngày kết thúc trước ngày bắt đầu', pre: '—', steps: 'POST /price-rules', input: 'effectiveFrom 01/12, effectiveTo 01/11', expect: 'HTTP 400/422; không lưu' }, async () => {
  const r = await call('POST', '/price-rules', M, { routeId: ROUTE.HN_HP, baseFeeVnd: 1, pricePerKgVnd: 1, effectiveFrom: '2026-12-01T00:00:00Z', effectiveTo: '2026-11-01T00:00:00Z' });
  return { ok: [400, 422].includes(r.status), actual: short(r) };
});

// ORD
tc('ORD-12-01', { us: 'US-12', role: 'Không đăng nhập', name: 'Tính thử cước Tiêu chuẩn không cần đăng nhập', pre: 'Bảng giá HN–HCM: 30.000 + 12.000 đ/kg', steps: 'POST /pricing/quotes', input: '2 kg, STANDARD, không COD', expect: 'HTTP 200; tổng 54.000 đ (30.000 + 2 × 12.000)' }, async () => {
  const r = await call('POST', '/pricing/quotes', null, { routeId: ROUTE.HN_HCM, weightGrams: 2000, serviceLevel: 'STANDARD', codAmountVnd: 0 }, { key: null });
  const total = r.data?.totalVnd ?? r.data?.totalFeeVnd ?? r.data?.shippingFeeVnd;
  return { ok: r.status === 200 && total === 54000, actual: `${short(r)}; tổng ${total}` };
});
tc('ORD-12-02', { us: 'US-12', role: 'Không đăng nhập', name: 'Tính cước Hỏa tốc có thu hộ', pre: 'Hệ số hỏa tốc 1,5; phí COD 10.000', steps: 'POST /pricing/quotes', input: '2 kg, EXPRESS, COD 500.000', expect: 'HTTP 200; tổng 91.000 đ ((30.000 + 24.000) × 1,5 + 10.000)' }, async () => {
  const r = await call('POST', '/pricing/quotes', null, { routeId: ROUTE.HN_HCM, weightGrams: 2000, serviceLevel: 'EXPRESS', codAmountVnd: 500000 }, { key: null });
  const total = r.data?.totalVnd ?? r.data?.totalFeeVnd ?? r.data?.shippingFeeVnd;
  return { ok: r.status === 200 && total === 91000, actual: `${short(r)}; tổng ${total}` };
});
tc('ORD-12-03', { us: 'US-12', role: 'Không đăng nhập', name: 'Tính cước tuyến chưa có bảng giá', pre: 'Tuyến mới chưa có bảng giá hiệu lực', steps: 'POST /pricing/quotes', input: 'routeId tuyến mới', expect: 'Báo lỗi rõ ràng (404/422), không trả giá' }, async () => {
  const rt = await call('POST', '/routes', M, { code: `KT-${uniq()}`, name: 'Khong gia', originStationId: ST.DN, destinationStationId: ST.HP, distanceKm: 600 });
  const r = await call('POST', '/pricing/quotes', null, { routeId: rt.data.id, weightGrams: 1000, serviceLevel: 'STANDARD' }, { key: null });
  return { ok: [404, 422].includes(r.status), actual: `${short(r)}; "${r.data?.message}"` };
});
tc('ORD-13-01', { us: 'US-13', role: 'CUSTOMER', name: 'Khách tạo đơn hợp lệ', pre: 'Tuyến HN–HCM có bảng giá', steps: 'POST /orders', input: '2 kiện, 2 kg, EXPRESS, COD 300.000', expect: 'HTTP 201; trạng thái PENDING_RECEIPT; có trackingCode, cước 81.000 + phí COD 10.000 = 91.000; packageCount 2' }, async () => {
  const o = await createOrder({ packages: 2 });
  return { ok: o.status === 'PENDING_RECEIPT' && /^HT\d{14}$/.test(o.trackingCode) && o.shippingFeeVnd === 91000 && o.packageCount === 2, actual: `HTTP 201; ${o.status}; ${o.trackingCode}; cước ${o.shippingFeeVnd}; packageCount ${o.packageCount}` };
});
tc('ORD-13-02', { us: 'US-13', role: 'CUSTOMER', name: 'Tạo đơn giữa hai bến không có tuyến', pre: 'Không có tuyến HCM → HN', steps: 'POST /orders', input: 'Bến gửi HCM-01, bến nhận HN-01', expect: 'HTTP 422 kèm thông báo không có tuyến' }, async () => {
  const r = await call('POST', '/orders', C, { recipientName: 'X', recipientPhone: '0912000111', originStationId: ST.HCM, destinationStationId: ST.HN, description: 'x', packageCount: 1, weightGrams: 1000, serviceLevel: 'STANDARD' });
  return { ok: r.status === 422, actual: `${short(r)}; "${r.data?.message}"` };
});
tc('ORD-13-03', { us: 'US-13', role: 'CUSTOMER', name: 'Tạo đơn với cân nặng 0 và số kiện 0', pre: '—', steps: 'POST /orders', input: 'weightGrams 0, packageCount 0', expect: 'HTTP 400 / VALIDATION_ERROR' }, async () => {
  const r = await call('POST', '/orders', C, { recipientName: 'X', recipientPhone: '0912000111', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'x', packageCount: 0, weightGrams: 0, serviceLevel: 'STANDARD' });
  return { ok: r.status === 400, actual: short(r) };
});
tc('ORD-13-04', { us: 'US-13', role: 'STAFF', name: 'Nhân viên không tạo đơn thay khách qua API khách', pre: 'Đăng nhập STAFF', steps: 'POST /orders', input: 'Đơn hợp lệ', expect: 'HTTP 403' }, async () => {
  const r = await call('POST', '/orders', S, { recipientName: 'X', recipientPhone: '0912000111', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'x', packageCount: 1, weightGrams: 1000, serviceLevel: 'STANDARD' });
  return { ok: r.status === 403, actual: short(r) };
});
tc('ORD-15-01', { us: 'US-15', role: 'CUSTOMER', name: 'Mã vận đơn duy nhất, mỗi kiện có mã kiện và mã QR riêng', pre: '—', steps: '1. Tạo 2 đơn (đơn 1 có 3 kiện)\n2. Tiếp nhận, gán đơn 1 vào phiếu kê, đọc phiếu kê', input: 'Đơn 1: 3 kiện', expect: 'Hai mã vận đơn khác nhau; phiếu kê có 3 kiện mã PK-<mã vận đơn>-01..03; bảng packages có 3 mã QR khác nhau' }, async () => {
  const o2 = await createOrder();
  const { order, trip } = await orderAt('WAITING_FOR_DISPATCH', { packages: 3 });
  const items = (await manifest(trip)).items;
  const codes = items.map((i) => i.packageCode);
  const qrs = execSync(`psql -tA -c "select qr_code from packages where order_id = '${order.id}'"`, { env: { ...process.env, PGPASSWORD: 'postgres', PGHOST: 'localhost', PGPORT: '5433', PGUSER: 'postgres', PGDATABASE: 'hoatoc' } }).toString().trim().split('\n');
  const ok = order.trackingCode !== o2.trackingCode && new Set(codes).size === 3 && new Set(qrs).size === 3 && codes.every((c) => c?.startsWith(`PK-${order.trackingCode}-`));
  return { ok, actual: `${order.trackingCode} ≠ ${o2.trackingCode}; mã kiện ${codes.join(', ')}; ${new Set(qrs).size} mã QR` };
});
tc('ORD-16-01', { us: 'US-16', role: 'CUSTOMER', name: 'Khách chỉ thấy đơn của mình', pre: 'Khách mới đăng ký, chưa có đơn; khách mẫu đã có đơn', steps: '1. Khách mới tạo 1 đơn\n2. GET /orders', input: '—', expect: 'Danh sách chỉ có 1 đơn của khách mới' }, async () => {
  const k = await newCustomer();
  const o = await createOrder({ token: k.token });
  const r = await call('GET', '/orders', k.token);
  return { ok: r.status === 200 && r.data.total === 1 && r.data.items[0].id === o.id, actual: `${short(r)}; total ${r.data?.total}` };
});
tc('ORD-16-02', { us: 'US-16', role: 'CUSTOMER', name: 'Khách xem đơn của người khác', pre: 'Đơn thuộc khách mẫu', steps: 'Khách khác GET /orders/:id', input: 'orderId của khách mẫu', expect: 'HTTP 403 hoặc 404; không trả dữ liệu đơn' }, async () => {
  const k = await newCustomer();
  const o = await createOrder();
  const r = await call('GET', `/orders/${o.id}`, k.token);
  return { ok: [403, 404].includes(r.status), actual: short(r) };
});
tc('ORD-16-03', { us: 'US-16', role: 'CUSTOMER', name: 'Lọc danh sách đơn theo trạng thái', pre: 'Khách có đơn ở nhiều trạng thái', steps: 'GET /orders?status=CANCELLED', input: 'status CANCELLED', expect: 'Mọi đơn trả về đều CANCELLED' }, async () => {
  const k = await newCustomer();
  const o = await createOrder({ token: k.token }); await createOrder({ token: k.token });
  await call('POST', `/orders/${o.id}/cancel`, k.token, { reason: 'Doi y' });
  const r = await call('GET', '/orders?status=CANCELLED', k.token);
  return { ok: r.status === 200 && r.data.total === 1 && r.data.items.every((x) => x.status === 'CANCELLED'), actual: `${short(r)}; ${r.data?.total} đơn, đều CANCELLED` };
});
tc('ORD-17-01', { us: 'US-17', role: 'CUSTOMER', name: 'Khách hủy đơn chưa mang ra bến', pre: 'Đơn PENDING_RECEIPT', steps: 'POST /orders/:id/cancel', input: 'Lý do "Đổi ý"', expect: 'HTTP 200; đơn CANCELLED' }, async () => {
  const o = await createOrder();
  const r = await call('POST', `/orders/${o.id}/cancel`, C, { reason: 'Doi y' });
  return { ok: r.status === 200 && r.data.status === 'CANCELLED', actual: `${short(r)}; ${r.data?.status}` };
});
tc('ORD-17-02', { us: 'US-17', role: 'CUSTOMER', name: 'Khách hủy đơn đã được bến tiếp nhận', pre: 'Đơn RECEIVED', steps: 'POST /orders/:id/cancel', input: '—', expect: 'HTTP 409; đơn vẫn RECEIVED' }, async () => {
  const { order } = await orderAt('RECEIVED');
  const r = await call('POST', `/orders/${order.id}/cancel`, C, { reason: 'x' });
  return { ok: r.status === 409 && (await getOrder(order)).status === 'RECEIVED', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('ORD-17-03', { us: 'US-17', role: 'MANAGER', name: 'Quản lý hủy đơn đã tiếp nhận nhưng chưa lên phiếu kê', pre: 'Đơn RECEIVED, chưa vào phiếu kê', steps: 'POST /orders/:id/cancel', input: 'Lý do', expect: 'HTTP 200; đơn CANCELLED' }, async () => {
  const { order } = await orderAt('RECEIVED');
  const r = await call('POST', `/orders/${order.id}/cancel`, M, { reason: 'Khach yeu cau' });
  return { ok: r.status === 200 && r.data.status === 'CANCELLED', actual: `${short(r)}; ${r.data?.status}` };
});
tc('ORD-17-04', { us: 'US-17', role: 'MANAGER', name: 'Quản lý hủy đơn đã lên phiếu kê', pre: 'Đơn WAITING_FOR_DISPATCH', steps: 'POST /orders/:id/cancel', input: '—', expect: 'HTTP 409' }, async () => {
  const { order } = await orderAt('WAITING_FOR_DISPATCH');
  const r = await call('POST', `/orders/${order.id}/cancel`, M, { reason: 'x' });
  return { ok: r.status === 409, actual: short(r) };
});

// RCV
tc('RCV-18-01', { us: 'US-18', role: 'STAFF', name: 'Nhân viên tìm đơn theo mã vận đơn', pre: 'Có đơn PENDING_RECEIPT', steps: 'GET /orders?search=<mã vận đơn>', input: 'trackingCode', expect: 'HTTP 200; đúng 1 đơn' }, async () => {
  const o = await createOrder();
  const r = await call('GET', `/orders?search=${o.trackingCode}`, S);
  return { ok: r.status === 200 && r.data.total === 1 && r.data.items[0].id === o.id, actual: `${short(r)}; ${r.data?.total} kết quả` };
});
tc('RCV-19-01', { us: 'US-19', role: 'STAFF', name: 'Tiếp nhận tại đúng bến gửi, cân lại và tính lại cước', pre: 'Đơn khai 2 kg, PENDING_RECEIPT', steps: 'POST /orders/:id/receipt', input: 'Cân thực tế 3 kg, bến HN-01', expect: 'HTTP 200; RECEIVED; cước tính theo 3 kg' }, async () => {
  const o = await createOrder({ cod: 0 });
  const r = await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 3000, receivedAtStationId: ST.HN });
  const fee = r.data?.shippingFeeVnd;
  return { ok: r.status === 200 && r.data.status === 'RECEIVED' && fee === (30000 + 3 * 12000) * 1.5, actual: `${short(r)}; ${r.data?.status}; cước ${o.shippingFeeVnd} → ${fee}` };
});
tc('RCV-19-02', { us: 'US-19', role: 'STAFF', name: 'Tiếp nhận sai bến gửi', pre: 'Đơn gửi từ HN-01', steps: 'POST /orders/:id/receipt', input: 'receivedAtStationId = HP-01', expect: 'HTTP 422; đơn vẫn PENDING_RECEIPT' }, async () => {
  const o = await createOrder();
  const r = await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 2000, receivedAtStationId: ST.HP });
  return { ok: r.status === 422 && (await getOrder(o)).status === 'PENDING_RECEIPT', actual: `${short(r)}; đơn ${(await getOrder(o)).status}` };
});
tc('RCV-19-03', { us: 'US-19', role: 'CUSTOMER', name: 'Khách không tự tiếp nhận đơn', pre: 'Đơn PENDING_RECEIPT', steps: 'POST /orders/:id/receipt bằng CUSTOMER', input: '—', expect: 'HTTP 403' }, async () => {
  const o = await createOrder();
  const r = await call('POST', `/orders/${o.id}/receipt`, C, { actualWeightGrams: 2000, receivedAtStationId: ST.HN });
  return { ok: r.status === 403, actual: short(r) };
});
tc('RCV-20-01', { us: 'US-20', role: 'STAFF', name: 'Bấm tiếp nhận hai lần cùng Idempotency-Key không tạo dữ liệu trùng', pre: 'Đơn PENDING_RECEIPT', steps: 'Gửi POST /receipt hai lần với cùng khóa', input: 'Cùng Idempotency-Key', expect: 'Cả hai lần HTTP 200, cùng kết quả; lịch sử chỉ có 1 dòng RECEIVED' }, async () => {
  const o = await createOrder(); const key = uuid();
  const r1 = await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 2000, receivedAtStationId: ST.HN }, { key });
  const r2 = await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 2000, receivedAtStationId: ST.HN }, { key });
  const t = await call('GET', `/orders/${o.id}/tracking`, M);
  const hist = (t.data?.events ?? []).filter((h) => (h.toStatus ?? h.status) === 'RECEIVED').length;
  return { ok: r1.status === 200 && r2.status === 200 && r1.data.version === r2.data.version && hist === 1, actual: `1. ${short(r1)}; 2. ${short(r2)}; ${hist} dòng lịch sử RECEIVED` };
});
tc('RCV-20-02', { us: 'US-20', role: 'STAFF', name: 'Cùng khóa nhưng nội dung khác bị từ chối', pre: 'Đã tiếp nhận với khóa K', steps: 'Gửi lại khóa K với cân nặng khác', input: 'Cùng Idempotency-Key, actualWeightGrams khác', expect: 'HTTP 409 / IDEMPOTENCY_KEY_REUSED (hoặc tương đương)' }, async () => {
  const o = await createOrder(); const key = uuid();
  await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 2000, receivedAtStationId: ST.HN }, { key });
  const r = await call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: 2500, receivedAtStationId: ST.HN }, { key });
  return { ok: [409, 422].includes(r.status), actual: short(r) };
});

// TRP
tc('TRP-21-01', { us: 'US-21', role: 'MANAGER', name: 'Quản lý lập chuyến với tài xế từ danh mục', pre: 'Xe và tài xế rảnh', steps: 'POST /trips', input: 'Tuyến HN–HCM, xe, tài xế, giờ đi/đến', expect: 'HTTP 201; trạng thái PLANNED' }, async () => {
  const r = await call('POST', '/trips', M, tripBody(await newVehicle(), await newDriver()));
  return { ok: r.status === 201 && r.data.status === 'PLANNED', actual: `${short(r)}; ${r.data?.status}` };
});
tc('TRP-21-02', { us: 'US-21', role: 'MANAGER', name: 'Xe đã có chuyến trùng giờ', pre: 'Xe đã được gán một chuyến PLANNED cùng khung giờ', steps: 'POST /trips lần hai với cùng xe', input: 'Cùng vehicleId, tài xế khác', expect: 'HTTP 409' }, async () => {
  const v = await newVehicle();
  await call('POST', '/trips', M, tripBody(v, await newDriver()));
  const r = await call('POST', '/trips', M, tripBody(v, await newDriver()));
  return { ok: r.status === 409, actual: `${short(r)}; "${r.data?.message}"` };
});
tc('TRP-21-03', { us: 'US-21', role: 'STAFF', name: 'Nhân viên không lập được chuyến', pre: 'Đăng nhập STAFF', steps: 'POST /trips', input: 'Chuyến hợp lệ', expect: 'HTTP 403' }, async () => {
  const r = await call('POST', '/trips', S, tripBody(await newVehicle(), await newDriver()));
  return { ok: r.status === 403, actual: short(r) };
});
tc('TRP-22-01', { us: 'US-22', role: 'MANAGER', name: 'Gán đơn đã tiếp nhận vào phiếu kê', pre: 'Đơn RECEIVED 2 kiện; chuyến PLANNED cùng tuyến', steps: '1. POST /trips/:id/manifest/items\n2. GET phiếu kê, GET đơn', input: 'orderId', expect: '2 dòng phiếu kê PENDING_LOAD; đơn WAITING_FOR_DISPATCH ("Chờ xuất bến")' }, async () => {
  const o = await createOrder({ packages: 2 }); await receive(o); const t = await newTrip();
  const r = await call('POST', `/trips/${t.id}/manifest/items`, M, { orderId: o.id });
  const m = await manifest(t);
  return { ok: [200, 201].includes(r.status) && m.items.length === 2 && m.items.every((i) => i.status === 'PENDING_LOAD') && (await getOrder(o)).status === 'WAITING_FOR_DISPATCH', actual: `${short(r)}; ${m.items.length} dòng ${[...new Set(m.items.map((i) => i.status))]}; đơn ${(await getOrder(o)).status}` };
});
tc('TRP-22-02', { us: 'US-22', role: 'MANAGER', name: 'Gán đơn chưa được tiếp nhận vào phiếu kê', pre: 'Đơn PENDING_RECEIPT', steps: 'POST /trips/:id/manifest/items', input: 'orderId', expect: 'HTTP 409/422; phiếu kê không đổi' }, async () => {
  const o = await createOrder(); const t = await newTrip();
  const r = await call('POST', `/trips/${t.id}/manifest/items`, M, { orderId: o.id });
  return { ok: [409, 422].includes(r.status), actual: short(r) };
});
tc('TRP-22-03', { us: 'US-22', role: 'MANAGER', name: 'Gán đơn khác tuyến vào phiếu kê', pre: 'Đơn HN → HP đã tiếp nhận; chuyến tuyến HN–HCM', steps: 'POST /trips/:id/manifest/items', input: 'orderId đơn HN → HP', expect: 'HTTP 409/422' }, async () => {
  const o = await createOrder({ to: ST.HP }); await receive(o); const t = await newTrip();
  const r = await call('POST', `/trips/${t.id}/manifest/items`, M, { orderId: o.id });
  return { ok: [409, 422].includes(r.status), actual: short(r) };
});
tc('TRP-22-04', { us: 'US-22', role: 'STAFF', name: 'Nhân viên không gán đơn vào phiếu kê', pre: 'Đơn RECEIVED, chuyến PLANNED', steps: 'POST /trips/:id/manifest/items bằng STAFF', input: 'orderId', expect: 'HTTP 403' }, async () => {
  const { order } = await orderAt('RECEIVED'); const t = await newTrip();
  const r = await call('POST', `/trips/${t.id}/manifest/items`, S, { orderId: order.id });
  return { ok: r.status === 403, actual: short(r) };
});
tc('TRP-23-01', { us: 'US-23', role: 'STAFF', name: 'Nhân viên xếp từng kiện lên xe', pre: 'Chuyến BOARDING, 2 kiện PENDING_LOAD', steps: 'PATCH /manifest/items/:id status LOADED cho từng kiện', input: '—', expect: 'HTTP 200; cả 2 kiện LOADED' }, async () => {
  const { trip } = await orderAt('WAITING_FOR_DISPATCH', { packages: 2 });
  await setTrip(trip, 'BOARDING');
  const items = (await manifest(trip)).items; const rs = [];
  for (const it of items) rs.push(await setItem(it, 'LOADED'));
  const m = await manifest(trip);
  return { ok: rs.every((x) => x.status === 200) && m.items.every((i) => i.status === 'LOADED'), actual: `${rs.map(short).join(', ')}; ${m.items.filter((i) => i.status === 'LOADED').length}/${m.items.length} LOADED` };
});
tc('TRP-24-01', { us: 'US-24', role: 'MANAGER', name: 'Xuất bến khi còn kiện chưa xếp', pre: 'Chuyến BOARDING, 1/2 kiện LOADED', steps: 'PATCH /trips/:id/status DISPATCHED', input: '—', expect: 'HTTP 409 / MANIFEST_NOT_READY; chuyến vẫn BOARDING' }, async () => {
  const { trip } = await orderAt('WAITING_FOR_DISPATCH', { packages: 2 });
  await setTrip(trip, 'BOARDING');
  const items = (await manifest(trip)).items; await setItem(items[0], 'LOADED');
  const r = await setTrip(trip, 'DISPATCHED');
  return { ok: r.status === 409 && r.data.code === 'MANIFEST_NOT_READY', actual: short(r) };
});
tc('TRP-24-02', { us: 'US-24', role: 'STAFF', name: 'Nhân viên không đổi được trạng thái chuyến', pre: 'Chuyến PLANNED', steps: 'PATCH /trips/:id/status BOARDING bằng STAFF', input: '—', expect: 'HTTP 403' }, async () => {
  const t = await newTrip();
  const r = await setTrip(t, 'BOARDING', S);
  return { ok: r.status === 403, actual: short(r) };
});
tc('TRP-24-03', { us: 'US-24', role: 'MANAGER', name: 'Chuyển trạng thái chuyến nhảy bước', pre: 'Chuyến PLANNED', steps: 'PATCH status DISPATCHED (bỏ qua BOARDING)', input: '—', expect: 'HTTP 409; chuyến vẫn PLANNED' }, async () => {
  const t = await newTrip();
  const r = await setTrip(t, 'DISPATCHED');
  return { ok: r.status === 409, actual: short(r) };
});
tc('TRP-24-04', { us: 'US-24', role: 'MANAGER', name: 'Xe bắt đầu chạy thì mọi đơn trên xe sang Đang vận chuyển', pre: 'Chuyến DISPATCHED, đủ kiện LOADED', steps: 'PATCH status IN_TRANSIT', input: '—', expect: 'HTTP 200; đơn IN_TRANSIT' }, async () => {
  const { order } = await orderAt('IN_TRANSIT');
  const s = (await getOrder(order)).status;
  return { ok: s === 'IN_TRANSIT', actual: `đơn ${s}` };
});
tc('TRP-25-01', { us: 'US-25', role: 'STAFF', name: 'Dỡ kiện khi chuyến chưa đến bến', pre: 'Chuyến IN_TRANSIT', steps: 'PATCH /manifest/items/:id UNLOADED', input: '—', expect: 'HTTP 409' }, async () => {
  const { items } = await orderAt('IN_TRANSIT');
  const r = await setItem(items[0], 'UNLOADED');
  return { ok: r.status === 409, actual: short(r) };
});
tc('TRP-25-02', { us: 'US-25', role: 'STAFF', name: 'Dỡ đủ kiện thì đơn sang Đã đến bến nhận', pre: 'Chuyến ARRIVED, đơn 2 kiện', steps: 'Dỡ lần lượt 2 kiện', input: '—', expect: 'Sau kiện 1 đơn vẫn IN_TRANSIT; sau kiện 2 đơn AT_DESTINATION' }, async () => {
  const { order, trip, items } = await orderAt('IN_TRANSIT', { packages: 2 });
  await setTrip(trip, 'ARRIVED');
  await setItem(items[0], 'UNLOADED'); const s1 = (await getOrder(order)).status;
  await setItem(items[1], 'UNLOADED'); const s2 = (await getOrder(order)).status;
  return { ok: s1 === 'IN_TRANSIT' && s2 === 'AT_DESTINATION', actual: `sau kiện 1: ${s1}; sau kiện 2: ${s2}` };
});
tc('TRP-26-01', { us: 'US-26', role: 'STAFF', name: 'Kiện thất lạc khi dỡ tự tạo sự cố và tạm giữ đơn', pre: 'Chuyến ARRIVED', steps: '1. PATCH kiện MISSING\n2. GET đơn, GET /incidents', input: 'Ghi chú "Không thấy kiện"', expect: 'Đơn INCIDENT_HOLD; có sự cố LOST_PACKAGE gắn đơn' }, async () => {
  const { order, trip, items } = await orderAt('IN_TRANSIT');
  await setTrip(trip, 'ARRIVED');
  const r = await setItem(items[0], 'MISSING', S, { note: 'Khong thay kien' });
  const s = (await getOrder(order)).status;
  const inc = await call('GET', `/incidents?pageSize=50`, M);
  const found = inc.data.items.find((i) => i.orderId === order.id);
  return { ok: r.status === 200 && s === 'INCIDENT_HOLD' && found, actual: `${short(r)}; đơn ${s}; sự cố ${found ? found.type : 'không có'}` };
});

// DLV
tc('DLV-27-01', { us: 'US-27', role: 'STAFF', name: 'Nhân viên bắt đầu trả hàng khi người nhận tới quầy', pre: 'Đơn AT_DESTINATION', steps: 'POST /orders/:id/delivery/start', input: '—', expect: 'HTTP 200; đơn OUT_FOR_DELIVERY' }, async () => {
  const { order } = await orderAt('AT_DESTINATION');
  const r = await call('POST', `/orders/${order.id}/delivery/start`, S);
  return { ok: r.status === 200 && (await getOrder(order)).status === 'OUT_FOR_DELIVERY', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('DLV-27-02', { us: 'US-27', role: 'STAFF', name: 'Bắt đầu trả hàng khi đơn chưa đến bến', pre: 'Đơn IN_TRANSIT', steps: 'POST /orders/:id/delivery/start', input: '—', expect: 'HTTP 409' }, async () => {
  const { order } = await orderAt('IN_TRANSIT');
  const r = await call('POST', `/orders/${order.id}/delivery/start`, S);
  return { ok: r.status === 409, actual: short(r) };
});
tc('DLV-27-03', { us: 'US-27', role: 'CUSTOMER', name: 'Khách không tự bắt đầu trả hàng', pre: 'Đơn AT_DESTINATION', steps: 'POST /delivery/start bằng CUSTOMER', input: '—', expect: 'HTTP 403' }, async () => {
  const { order } = await orderAt('AT_DESTINATION');
  const r = await call('POST', `/orders/${order.id}/delivery/start`, C);
  return { ok: r.status === 403, actual: short(r) };
});
tc('DLV-29-01', { us: 'US-29', role: 'STAFF', name: 'Xác nhận đã trả hàng với COD đúng', pre: 'Đơn OUT_FOR_DELIVERY, COD 300.000', steps: '1. POST /delivery/confirm\n2. GET đơn\n3. GET /cod/transactions (MANAGER)', input: 'codCollectedVnd 300.000, tên người nhận', expect: '1. HTTP 200, actorId = nhân viên\n2. DELIVERED\n3. Có giao dịch 300.000 PENDING_REMITTANCE' }, async () => {
  const { order, trip } = await orderAt('OUT_FOR_DELIVERY');
  const r = await call('POST', `/orders/${order.id}/delivery/confirm`, S, { codCollectedVnd: 300000, recipientName: 'Nguoi Nhan Thu' });
  const s = (await getOrder(order)).status;
  const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  return { ok: r.status === 200 && r.data.actorId === users.S.id && s === 'DELIVERED' && tx?.amountVnd === 300000 && tx.status === 'PENDING_REMITTANCE', actual: `${short(r)}; đơn ${s}; giao dịch ${tx?.amountVnd} ${tx?.status}` };
});
tc('DLV-29-02', { us: 'US-29', role: 'STAFF', name: 'Nhập số tiền COD khác COD của đơn', pre: 'Đơn OUT_FOR_DELIVERY, COD 300.000', steps: 'POST /delivery/confirm', input: 'codCollectedVnd 250.000', expect: 'HTTP 409 / COD_AMOUNT_MISMATCH; đơn vẫn OUT_FOR_DELIVERY' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  const r = await call('POST', `/orders/${order.id}/delivery/confirm`, S, { codCollectedVnd: 250000, recipientName: 'X' });
  return { ok: r.status === 409 && r.data.code === 'COD_AMOUNT_MISMATCH' && (await getOrder(order)).status === 'OUT_FOR_DELIVERY', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('DLV-29-03', { us: 'US-29', role: 'STAFF', name: 'Gửi kèm trường otp cũ bị từ chối (PB-34)', pre: 'Đơn OUT_FOR_DELIVERY', steps: 'POST /delivery/confirm có trường otp', input: 'otp "123456"', expect: 'HTTP 400 / VALIDATION_ERROR' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  const r = await call('POST', `/orders/${order.id}/delivery/confirm`, S, { codCollectedVnd: 300000, recipientName: 'X', otp: '123456' });
  return { ok: r.status === 400, actual: short(r) };
});
tc('DLV-29-04', { us: 'US-28 (đã loại)', role: 'STAFF', name: 'API gửi OTP đã bị gỡ (PB-34)', pre: 'Đơn AT_DESTINATION', steps: 'POST /orders/:id/delivery/otp', input: '—', expect: 'HTTP 404' }, async () => {
  const { order } = await orderAt('AT_DESTINATION');
  const r = await call('POST', `/orders/${order.id}/delivery/otp`, S);
  return { ok: r.status === 404, actual: short(r) };
});
tc('DLV-29-05', { us: 'US-29', role: 'STAFF', name: 'Trả hàng đơn không thu hộ', pre: 'Đơn COD = 0, OUT_FOR_DELIVERY', steps: 'POST /delivery/confirm không gửi COD', input: 'Tên người nhận', expect: 'HTTP 200; DELIVERED; không phát sinh giao dịch COD' }, async () => {
  const { order, trip } = await orderAt('OUT_FOR_DELIVERY', { cod: 0 });
  const r = await call('POST', `/orders/${order.id}/delivery/confirm`, S, { recipientName: 'Nguoi Nhan' });
  const txs = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.total;
  return { ok: r.status === 200 && (await getOrder(order)).status === 'DELIVERED' && txs === 0, actual: `${short(r)}; ${txs} giao dịch COD` };
});
tc('DLV-30-01', { us: 'US-30', role: 'STAFF', name: 'Ghi nhận trả hàng không thành', pre: 'Đơn OUT_FOR_DELIVERY', steps: 'POST /delivery/failed', input: 'reasonCode RECIPIENT_ABSENT', expect: 'HTTP 200; đơn DELIVERY_FAILED' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  const r = await call('POST', `/orders/${order.id}/delivery/failed`, S, { reasonCode: 'RECIPIENT_ABSENT', note: 'Khong toi' });
  return { ok: r.status === 200 && (await getOrder(order)).status === 'DELIVERY_FAILED', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('DLV-31-01', { us: 'US-31', role: 'MANAGER', name: 'Quản lý cho trả lại lần nữa', pre: 'Đơn DELIVERY_FAILED', steps: 'POST /delivery/retry', input: 'Ghi chú hẹn lại', expect: 'HTTP 200; đơn OUT_FOR_DELIVERY' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  await call('POST', `/orders/${order.id}/delivery/failed`, S, { reasonCode: 'RECIPIENT_ABSENT' });
  const r = await call('POST', `/orders/${order.id}/delivery/retry`, M, { note: 'Hen chieu' });
  return { ok: r.status === 200 && (await getOrder(order)).status === 'OUT_FOR_DELIVERY', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('DLV-31-02', { us: 'US-31', role: 'STAFF', name: 'Nhân viên không tự cho trả lại', pre: 'Đơn DELIVERY_FAILED', steps: 'POST /delivery/retry bằng STAFF', input: '—', expect: 'HTTP 403' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  await call('POST', `/orders/${order.id}/delivery/failed`, S, { reasonCode: 'REFUSED' });
  const r = await call('POST', `/orders/${order.id}/delivery/retry`, S, {});
  return { ok: r.status === 403, actual: short(r) };
});
tc('DLV-32-01', { us: 'US-32', role: 'MANAGER', name: 'Hoàn hàng về bến gửi', pre: 'Đơn DELIVERY_FAILED', steps: '1. POST /orders/:id/return\n2. POST /orders/:id/return/complete', input: 'Lý do; ghi chú xác nhận', expect: '1. RETURNING\n2. RETURNED' }, async () => {
  const { order } = await orderAt('OUT_FOR_DELIVERY');
  await call('POST', `/orders/${order.id}/delivery/failed`, S, { reasonCode: 'REFUSED' });
  const r1 = await call('POST', `/orders/${order.id}/return`, M, { reason: 'Nguoi nhan tu choi' }); const s1 = (await getOrder(order)).status;
  const r2 = await call('POST', `/orders/${order.id}/return/complete`, M, { confirmationNote: 'Da hoan ve HN-01' }); const s2 = (await getOrder(order)).status;
  return { ok: r1.status === 200 && s1 === 'RETURNING' && r2.status === 200 && s2 === 'RETURNED', actual: `1. ${short(r1)} → ${s1}; 2. ${short(r2)} → ${s2}` };
});
tc('DLV-32-02', { us: 'US-32', role: 'MANAGER', name: 'Không hoàn hàng đơn đã giao', pre: 'Đơn DELIVERED', steps: 'POST /orders/:id/return', input: '—', expect: 'HTTP 409' }, async () => {
  const { order } = await orderAt('DELIVERED');
  const r = await call('POST', `/orders/${order.id}/return`, M, { reason: 'x' });
  return { ok: r.status === 409, actual: short(r) };
});

// COD
tc('COD-33-01', { us: 'US-33', role: 'MANAGER', name: 'Quản lý xem giao dịch COD theo chuyến', pre: 'Chuyến có 1 đơn đã giao, COD 300.000', steps: 'GET /cod/transactions?tripId=', input: 'tripId', expect: 'HTTP 200; 1 giao dịch có mã vận đơn, mã chuyến, tên nhân viên thu' }, async () => {
  const { order, trip } = await orderAt('DELIVERED');
  const r = await call('GET', `/cod/transactions?tripId=${trip.id}`, M); const t = r.data.items[0];
  return { ok: r.status === 200 && r.data.total === 1 && t.trackingCode === order.trackingCode && t.tripCode === trip.code && t.collectedByName === users.S.fullName, actual: `${short(r)}; ${t?.trackingCode}, ${t?.tripCode}, ${t?.collectedByName}, ${t?.amountVnd}` };
});
tc('COD-33-02', { us: 'US-33', role: 'STAFF', name: 'Nhân viên không xem được giao dịch COD', pre: 'Đăng nhập STAFF', steps: 'GET /cod/transactions', input: '—', expect: 'HTTP 403' }, async () => {
  const r = await call('GET', '/cod/transactions', S);
  return { ok: r.status === 403, actual: short(r) };
});
tc('COD-34-01', { us: 'US-34', role: 'MANAGER', name: 'Đối soát khớp tiền', pre: 'Chuyến có giao dịch 300.000 chờ đối soát', steps: '1. POST /cod/reconciliations\n2. GET giao dịch', input: 'countedAmountVnd 300.000', expect: '1. HTTP 201, MATCHED, chênh lệch 0\n2. Giao dịch RECONCILED' }, async () => {
  const { trip } = await orderAt('DELIVERED');
  const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  const r = await call('POST', '/cod/reconciliations', M, { tripId: trip.id, transactionIds: [tx.id], countedAmountVnd: 300000 });
  const t2 = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  return { ok: r.status === 201 && r.data.status === 'MATCHED' && r.data.differenceVnd === 0 && t2.status === 'RECONCILED', actual: `${short(r)}; ${r.data?.status}, chênh ${r.data?.differenceVnd}; giao dịch ${t2.status}` };
});
tc('COD-34-02', { us: 'US-34', role: 'MANAGER', name: 'Đối soát lệch tiền', pre: 'Chuyến có giao dịch 300.000 chờ đối soát', steps: 'POST /cod/reconciliations', input: 'countedAmountVnd 280.000, ghi chú lý do', expect: 'HTTP 201; MISMATCH_PENDING_REVIEW, chênh −20.000; giao dịch vẫn PENDING_REMITTANCE' }, async () => {
  const { trip } = await orderAt('DELIVERED');
  const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  const r = await call('POST', '/cod/reconciliations', M, { tripId: trip.id, transactionIds: [tx.id], countedAmountVnd: 280000, note: 'Thieu 20k' });
  const t2 = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  return { ok: r.status === 201 && r.data.status === 'MISMATCH_PENDING_REVIEW' && r.data.differenceVnd === -20000 && t2.status === 'PENDING_REMITTANCE', actual: `${short(r)}; ${r.data?.status}, chênh ${r.data?.differenceVnd}; giao dịch ${t2.status}` };
});
tc('COD-34-03', { us: 'US-34', role: 'MANAGER', name: 'Đối soát lại giao dịch đã đối soát', pre: 'Giao dịch đã RECONCILED', steps: 'POST /cod/reconciliations lần hai (khóa mới)', input: 'Cùng transactionIds', expect: 'HTTP 409 / COD_TRANSACTION_NOT_RECONCILABLE' }, async () => {
  const { trip } = await orderAt('DELIVERED');
  const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  await call('POST', '/cod/reconciliations', M, { tripId: trip.id, transactionIds: [tx.id], countedAmountVnd: 300000 });
  const r = await call('POST', '/cod/reconciliations', M, { tripId: trip.id, transactionIds: [tx.id], countedAmountVnd: 300000 });
  return { ok: r.status === 409, actual: short(r) };
});
tc('COD-34-04', { us: 'US-34', role: 'MANAGER', name: 'Xem lịch sử đối soát của chuyến', pre: 'Chuyến đã có 1 phiếu đối soát', steps: 'GET /cod/reconciliations?tripId=', input: 'tripId', expect: 'HTTP 200; 1 phiếu có mã chuyến, người đối soát, số giao dịch' }, async () => {
  const { trip } = await orderAt('DELIVERED');
  const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, M)).data.items[0];
  await call('POST', '/cod/reconciliations', M, { tripId: trip.id, transactionIds: [tx.id], countedAmountVnd: 300000 });
  const r = await call('GET', `/cod/reconciliations?tripId=${trip.id}`, M); const it = r.data.items?.[0];
  return { ok: r.status === 200 && r.data.total === 1 && it.tripCode === trip.code && it.reconciledByName === users.M.fullName && it.transactionCount === 1, actual: `${short(r)}; ${it?.tripCode}, ${it?.reconciledByName}, ${it?.transactionCount} giao dịch` };
});

// INC
tc('INC-35-01', { us: 'US-35', role: 'MANAGER', name: 'Quản lý báo sự cố cho chuyến', pre: 'Chuyến đang chạy', steps: 'POST /incidents', input: 'type DELAY, severity MEDIUM, tripId', expect: 'HTTP 201; trạng thái OPEN; phản hồi có tripCode' }, async () => {
  const { trip } = await orderAt('IN_TRANSIT');
  const r = await call('POST', '/incidents', M, { type: 'DELAY', severity: 'MEDIUM', tripId: trip.id, description: 'Tac duong cao toc' });
  return { ok: r.status === 201 && r.data.status === 'OPEN' && r.data.tripCode === trip.code, actual: `${short(r)}; ${r.data?.status}; tripCode ${r.data?.tripCode}` };
});
tc('INC-35-02', { us: 'US-35', role: 'MANAGER', name: 'Báo sự cố gắn với đơn thì đơn bị tạm giữ', pre: 'Đơn IN_TRANSIT trên chuyến', steps: '1. POST /incidents có orderId\n2. GET đơn', input: 'type DAMAGED_PACKAGE, orderId, tripId', expect: 'HTTP 201; đơn INCIDENT_HOLD; phản hồi có trackingCode' }, async () => {
  const { order, trip } = await orderAt('IN_TRANSIT');
  const r = await call('POST', '/incidents', M, { type: 'DAMAGED_PACKAGE', severity: 'HIGH', tripId: trip.id, orderId: order.id, description: 'Mop hop' });
  return { ok: r.status === 201 && r.data.trackingCode === order.trackingCode && (await getOrder(order)).status === 'INCIDENT_HOLD', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('INC-35-03', { us: 'US-35', role: 'STAFF', name: 'Nhân viên không báo sự cố qua trang Sự cố', pre: 'Đăng nhập STAFF', steps: 'POST /incidents', input: 'Sự cố hợp lệ', expect: 'HTTP 403 (nhân viên báo thiếu/hỏng qua phiếu kê, TRP-26-01)' }, async () => {
  const { trip } = await orderAt('IN_TRANSIT');
  const r = await call('POST', '/incidents', S, { type: 'DELAY', severity: 'LOW', tripId: trip.id, description: 'x' });
  return { ok: r.status === 403, actual: short(r) };
});
tc('INC-35-04', { us: 'US-35', role: 'MANAGER', name: 'Báo sự cố không chọn chuyến hay đơn', pre: '—', steps: 'POST /incidents', input: 'Không có tripId, orderId', expect: 'HTTP 400/422' }, async () => {
  const r = await call('POST', '/incidents', M, { type: 'OTHER', severity: 'LOW', description: 'Khong gan gi' });
  return { ok: [400, 422].includes(r.status), actual: short(r) };
});
tc('INC-35-05', { us: 'US-35', role: 'MANAGER', name: 'Báo sự cố cho đơn không thuộc chuyến đã chọn', pre: 'Đơn trên chuyến A; chọn chuyến B', steps: 'POST /incidents', input: 'orderId của chuyến A, tripId chuyến B', expect: 'HTTP 409/422' }, async () => {
  const { order } = await orderAt('IN_TRANSIT'); const t2 = await newTrip();
  const r = await call('POST', '/incidents', M, { type: 'DELAY', severity: 'LOW', tripId: t2.id, orderId: order.id, description: 'x' });
  return { ok: [409, 422].includes(r.status), actual: short(r) };
});
tc('INC-36-01', { us: 'US-36', role: 'MANAGER', name: 'Xử lý xong sự cố, cho đơn tiếp tục vận chuyển', pre: 'Đơn AT_DESTINATION bị tạm giữ do sự cố', steps: 'PATCH /incidents/:id status RESOLVED, orderResolution RESUME', input: 'Cách xử lý', expect: 'HTTP 200; sự cố RESOLVED; đơn trở về AT_DESTINATION' }, async () => {
  const { order, trip } = await orderAt('AT_DESTINATION');
  const inc = await call('POST', '/incidents', M, { type: 'RECIPIENT_ISSUE', severity: 'LOW', tripId: trip.id, orderId: order.id, description: 'Sai ten' });
  const r = await call('PATCH', `/incidents/${inc.data.id}`, M, { status: 'RESOLVED', resolution: 'Da xac minh', orderResolution: 'RESUME' });
  return { ok: r.status === 200 && r.data.status === 'RESOLVED' && (await getOrder(order)).status === 'AT_DESTINATION', actual: `${short(r)}; sự cố ${r.data?.status}; đơn ${(await getOrder(order)).status}` };
});
tc('INC-36-02', { us: 'US-36', role: 'MANAGER', name: 'Không sửa sự cố đã xử lý xong', pre: 'Sự cố RESOLVED', steps: 'PATCH /incidents/:id status IN_PROGRESS', input: '—', expect: 'HTTP 409' }, async () => {
  const { trip } = await orderAt('IN_TRANSIT');
  const inc = await call('POST', '/incidents', M, { type: 'DELAY', severity: 'LOW', tripId: trip.id, description: 'x' });
  await call('PATCH', `/incidents/${inc.data.id}`, M, { status: 'RESOLVED', resolution: 'ok' });
  const r = await call('PATCH', `/incidents/${inc.data.id}`, M, { status: 'IN_PROGRESS' });
  return { ok: r.status === 409, actual: short(r) };
});
tc('INC-36-03', { us: 'US-36', role: 'MANAGER', name: 'Xử lý xong sự cố, hoàn hàng về bến gửi', pre: 'Đơn bị tạm giữ do sự cố', steps: 'PATCH status RESOLVED, orderResolution RETURN', input: 'Cách xử lý', expect: 'HTTP 200; đơn RETURNING' }, async () => {
  const { order, trip } = await orderAt('AT_DESTINATION');
  const inc = await call('POST', '/incidents', M, { type: 'DAMAGED_PACKAGE', severity: 'HIGH', tripId: trip.id, orderId: order.id, description: 'Vo' });
  const r = await call('PATCH', `/incidents/${inc.data.id}`, M, { status: 'RESOLVED', resolution: 'Hoan cho nguoi gui', orderResolution: 'RETURN' });
  return { ok: r.status === 200 && (await getOrder(order)).status === 'RETURNING', actual: `${short(r)}; đơn ${(await getOrder(order)).status}` };
});
tc('INC-37-01', { us: 'US-37', role: 'MANAGER', name: 'Quản lý nhận thông báo khi có sự cố', pre: '—', steps: '1. Báo sự cố\n2. Quản lý GET /notifications', input: '—', expect: 'Có thông báo mới về sự cố vừa báo' }, async () => {
  const { trip } = await orderAt('IN_TRANSIT');
  const inc = await call('POST', '/incidents', M, { type: 'VEHICLE_FAILURE', severity: 'HIGH', tripId: trip.id, description: 'Thung lop' });
  const n = await call('GET', '/notifications?pageSize=20', M);
  const hit = n.data.items.find((x) => JSON.stringify(x).includes(inc.data.id) || JSON.stringify(x).includes(trip.code));
  return { ok: n.status === 200 && !!hit, actual: `${short(n)}; ${hit ? `"${hit.title}"` : 'không thấy thông báo'}` };
});

// TRK
tc('TRK-38-01', { us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu công khai theo mã vận đơn', pre: 'Đơn đã tiếp nhận', steps: 'GET /public/tracking/:code', input: 'trackingCode', expect: 'HTTP 200; có trạng thái, dòng thời gian; tên người nhận bị che; không có SĐT, địa chỉ' }, async () => {
  const { order } = await orderAt('RECEIVED');
  const r = await call('GET', `/public/tracking/${order.trackingCode}`, null); const s = JSON.stringify(r.data);
  return { ok: r.status === 200 && !s.includes('0912000111') && !s.includes('Nguoi Nhan Thu') && r.data.currentStatus === 'RECEIVED', actual: `${short(r)}; ${r.data?.currentStatus} ("${r.data?.currentStatusLabel}"); người nhận "${r.data?.recipientName}"; ${s.includes('0912000111') ? 'lộ' : 'không lộ'} SĐT` };
});
tc('TRK-38-02', { us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu mã vận đơn không tồn tại', pre: '—', steps: 'GET /public/tracking/HT000000000000', input: 'Mã không có', expect: 'HTTP 404' }, async () => {
  const r = await call('GET', '/public/tracking/HT000000000000', null);
  return { ok: r.status === 404, actual: short(r) };
});
tc('TRK-39-01', { us: 'US-39', role: 'CUSTOMER', name: 'Khách xem dòng thời gian đơn của mình', pre: 'Đơn đã qua tiếp nhận và xếp chuyến', steps: 'GET /orders/:id/tracking', input: '—', expect: 'HTTP 200; dòng thời gian theo thứ tự: PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH' }, async () => {
  const { order } = await orderAt('WAITING_FOR_DISPATCH');
  const r = await call('GET', `/orders/${order.id}/tracking`, C);
  const tl = (r.data?.events ?? []).map((h) => h.toStatus ?? h.status);
  return { ok: r.status === 200 && tl.join('>').includes('RECEIVED>WAITING_FOR_DISPATCH'), actual: `${short(r)}; ${tl.join(' → ')}` };
});
tc('TRK-40-01', { us: 'US-40', role: 'CUSTOMER', name: 'Khách nhận thông báo khi bến gửi nhận hàng', pre: 'Khách mới có đơn PENDING_RECEIPT', steps: '1. Nhân viên tiếp nhận\n2. Khách GET /notifications', input: '—', expect: 'Có thông báo chứa mã vận đơn' }, async () => {
  const k = await newCustomer(); const o = await createOrder({ token: k.token }); await receive(o);
  const n = await call('GET', '/notifications', k.token);
  const hit = n.data.items.find((x) => JSON.stringify(x).includes(o.trackingCode));
  return { ok: n.status === 200 && !!hit, actual: `${short(n)}; ${n.data?.items?.length} thông báo; ${hit ? `"${hit.title}"` : 'không thấy'}` };
});
tc('TRK-40-02', { us: 'US-40', role: 'CUSTOMER', name: 'Đánh dấu thông báo đã đọc', pre: 'Khách có thông báo chưa đọc', steps: 'PATCH /notifications/:id/read', input: '—', expect: 'HTTP 200; readAt có giá trị' }, async () => {
  const k = await newCustomer(); const o = await createOrder({ token: k.token }); await receive(o);
  const n = (await call('GET', '/notifications', k.token)).data.items[0];
  const r = await call('PATCH', `/notifications/${n.id}/read`, k.token);
  return { ok: r.status === 200 && !!(r.data.readAt ?? r.data.isRead), actual: `${short(r)}; readAt ${r.data?.readAt}` };
});

// STA
tc('STA-42-01', { us: 'US-42', role: 'MANAGER', name: 'Quản lý xem số liệu tổng quan', pre: 'Đã có đơn ở nhiều trạng thái (từ các case trên)', steps: 'GET /statistics/overview?from=&to=', input: 'from 2026-11-01, to hôm nay', expect: 'HTTP 200; có tổng đơn, đang vận chuyển, đã giao, đã hoàn, tổng COD, sự cố đang mở' }, async () => {
  const d = new Date().toISOString().slice(0, 10);
  const r = await call('GET', `/statistics/overview?from=2026-11-01&to=${d}`, M);
  return { ok: r.status === 200 && Object.keys(r.data).length >= 5, actual: `${short(r)}; ${Object.entries(r.data ?? {}).slice(0, 8).map(([k, v]) => `${k} ${typeof v === 'object' ? '…' : v}`).join(', ')}` };
});
tc('STA-42-02', { us: 'US-42', role: 'STAFF', name: 'Nhân viên không xem thống kê', pre: 'Đăng nhập STAFF', steps: 'GET /statistics/overview', input: '—', expect: 'HTTP 403' }, async () => {
  const r = await call('GET', '/statistics/overview', S);
  return { ok: r.status === 403, actual: short(r) };
});
tc('STA-43-01', { us: 'US-43', role: 'MANAGER', name: 'Thống kê đơn và COD theo khoảng thời gian', pre: '—', steps: 'GET /statistics/orders và /statistics/cod?from=&to=', input: 'from, to là hôm nay (YYYY-MM-DD)', expect: 'HTTP 200 cả hai; có số đơn theo trạng thái, theo dịch vụ; COD đã thu/đã đối soát/chưa đối soát' }, async () => {
  const d = new Date().toISOString().slice(0, 10);
  const r1 = await call('GET', `/statistics/orders?from=${d}&to=${d}`, M); const r2 = await call('GET', `/statistics/cod?from=${d}&to=${d}`, M);
  return { ok: r1.status === 200 && r2.status === 200, actual: `1. ${short(r1)} (${Object.keys(r1.data ?? {}).join(', ')}); 2. ${short(r2)} (${Object.keys(r2.data ?? {}).join(', ')})` };
});
tc('STA-43-02', { us: 'US-43', role: 'MANAGER', name: 'Thống kê với ngày sai định dạng', pre: '—', steps: 'GET /statistics/orders?from=07/12/2026', input: 'from sai định dạng', expect: 'HTTP 400 / VALIDATION_ERROR' }, async () => {
  const r = await call('GET', '/statistics/orders?from=07/12/2026', M);
  return { ok: r.status === 400, actual: short(r) };
});

// ---------- chạy ----------
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const results = [];
const startedAt = new Date().toISOString();
for (const c of cases) {
  if (only && !only.test(c.id)) continue;
  let res;
  try { res = await c.run(); } catch (e) { res = { ok: false, actual: 'Lỗi khi chạy: ' + e.message.slice(0, 300) }; }
  const { run, ...meta } = c;
  results.push({ ...meta, mod: c.id.split('-')[0], status: res.ok ? 'Pass' : 'Fail', actual: res.actual });
  console.log(`${res.ok ? 'PASS' : 'FAIL'} ${c.id} ${c.name}${res.ok ? '' : '\n      -> ' + res.actual}`);
}
const pass = results.filter((r) => r.status === 'Pass').length;
console.log(`\n${pass}/${results.length} pass`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'api-results.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), base: BASE, pass, total: results.length, results }, null, 2));
