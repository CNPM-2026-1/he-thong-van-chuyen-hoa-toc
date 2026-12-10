// Dò các lỗi tìm thấy khi rà code develop ngày 10/12/2026 (RUN-20261210-01).
// Mỗi case ghi rõ kết quả mong đợi theo đặc tả; "Fail" nghĩa là lỗi tái hiện được.
// Cần: backend :3000 trên DB vừa seed, PostgreSQL đọc được bằng psql (case STA dùng để đặt giờ tạo đơn).
// Case UI cần web-admin :5173. Case socket cần backend chạy với JWT_ACCESS_EXPIRES_IN=5s (chạy riêng).
// Chạy: node review-probe.mjs <thư-mục-kết-quả> [api|ui|socket]...   (mặc định: api ui)
// Biến môi trường: PSQL_URL (mặc định postgresql://postgres@localhost:5499/hoatoc), REPO (thư mục gốc repo)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const API = 'http://localhost:3000/api/v1';
const ORIGIN = 'http://localhost:3000';
const ADMIN_WEB = 'http://localhost:5173';
const OUT = process.argv[2] ?? '.';
const GROUPS = process.argv.slice(3).length ? process.argv.slice(3) : ['api', 'ui'];
const REPO = process.env.REPO ?? path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const PSQL_URL = process.env.PSQL_URL ?? 'postgresql://postgres@localhost:5499/hoatoc';
fs.mkdirSync(OUT, { recursive: true });
const PW = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444' };
const ROUTE = '33333333-3333-4333-8333-333333333333';
const results = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function record(id, bug, title, expected, actual, pass) {
  results.push({ id, bug, title, expected, actual, result: pass ? 'Pass' : 'Fail' });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${title}\n     mong đợi: ${expected}\n     thực tế : ${actual}`);
}

// ---------------------------------------------------------------- API helpers
let n = Date.now() % 1e5;
const uniq = () => String(++n).padStart(5, '0');
const phone = () => '09' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
async function call(method, p, token, body, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (method === 'POST') headers['Idempotency-Key'] ??= crypto.randomUUID();
  const r = await fetch(API + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let data; try { data = JSON.parse(t); } catch { data = t; }
  return { status: r.status, data, headers: r.headers };
}
const login = async (id) => (await call('POST', '/auth/login', null, { identifier: id, password: PW })).data;
const tk = {};
async function loginAll() {
  tk.S = (await login('staff@example.com')).accessToken;
  tk.M = (await login('manager@example.com')).accessToken;
  tk.A = (await login('admin@example.com')).accessToken;
  tk.C = (await login('customer@example.com')).accessToken;
}
const getOrder = async (id) => (await call('GET', `/orders/${id}`, tk.M)).data;
async function vehicleDriver() {
  const a = uniq();
  const v = (await call('POST', '/vehicles', tk.M, { plateNumber: `51C-${a.slice(0, 3)}.${a.slice(3)}`, vehicleType: 'TRUCK', capacityKg: 3000 })).data;
  const d = (await call('POST', '/drivers', tk.M, { fullName: `Tai Xe Do ${a}`, phone: phone(), licenseNumber: `FC-${uniq()}`, licenseClass: 'FC' })).data;
  return { v, d };
}
async function newTrip() {
  const { v, d } = await vehicleDriver();
  const dep = new Date(Date.now() + 2 * 3600e3), arr = new Date(Date.now() + 32 * 3600e3);
  const r = await call('POST', '/trips', tk.M, { code: `RV-HN-HCM-${uniq()}`, routeId: ROUTE, vehicleId: v.id, driverId: d.id, plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString() });
  if (r.status !== 201) throw new Error(`Tạo chuyến lỗi ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
}
async function receivedOrder(packageCount = 1) {
  const o = (await call('POST', '/orders', tk.C, { recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Hang thu', packageCount, weightGrams: 2000 * packageCount, serviceLevel: 'STANDARD', codAmountVnd: 0 })).data;
  const r = await call('POST', `/orders/${o.id}/receipt`, tk.S, { actualWeightGrams: o.weightGrams, receivedAtStationId: ST.HN });
  if (r.status !== 200) throw new Error(`Tiếp nhận lỗi ${r.status} ${JSON.stringify(r.data)}`);
  return o;
}
const items = async (t) => (await call('GET', `/trips/${t.id}/manifest`, tk.S)).data.items;
const setTrip = (t, status) => call('PATCH', `/trips/${t.id}/status`, tk.M, { status });
const scan = (it, status, note) => call('PATCH', `/manifest/items/${it.id}`, tk.S, { status, ...(note ? { note } : {}) });
const psql = (sql) => execFileSync('psql', [PSQL_URL, '-tAc', sql], { encoding: 'utf8' }).trim();

// ---------------------------------------------------------------- API cases
async function apiCases() {
  await loginAll();

  // BUG-TRP-002: kiện báo thiếu lúc xếp hàng làm chuyến không xuất bến được
  {
    const t = await newTrip();
    const o1 = await receivedOrder(), o2 = await receivedOrder();
    for (const o of [o1, o2]) await call('POST', `/trips/${t.id}/manifest/items`, tk.M, { orderId: o.id });
    await setTrip(t, 'BOARDING');
    const its = await items(t);
    const missing = its.find((i) => i.orderId === o1.id), ok = its.find((i) => i.orderId === o2.id);
    await scan(missing, 'MISSING', 'Khong thay kien khi xep hang');
    await scan(ok, 'LOADED');
    const dispatch = await setTrip(t, 'DISPATCHED');
    const remove = await call('DELETE', `/manifest/items/${missing.id}`, tk.M);
    const inc = (await call('GET', `/incidents?search=${encodeURIComponent('Khong thay kien')}&pageSize=5`, tk.M)).data.items?.[0];
    if (inc) await call('PATCH', `/incidents/${inc.id}`, tk.M, { status: 'RESOLVED', resolution: 'Tim thay kien', orderResolution: 'RESUME' });
    const missingAgain = await scan(missing, 'LOADED');
    const dispatch2 = await setTrip(t, 'DISPATCHED');
    record('TRP-00-R1', 'BUG-TRP-002', 'MANAGER cho xuất bến khi 1 đơn có kiện MISSING lúc xếp hàng, đơn còn lại đã LOADED',
      'Có cách đi tiếp: gỡ đơn có kiện thiếu khỏi phiếu kê, hoặc xuất bến với các đơn còn lại (2xx)',
      `Xuất bến ${dispatch.status}/${dispatch.data.code}; gỡ kiện DELETE ${remove.status}; sau khi đóng sự cố (RESUME), quét lại LOADED ${missingAgain.status}/${missingAgain.data.code}, xuất bến lần 2 ${dispatch2.status}/${dispatch2.data.code}. Chỉ còn cách hủy chuyến`,
      dispatch2.status < 300 || dispatch.status < 300);
  }

  // BUG-INC-002: RESUME sau sự cố trả đơn về IN_TRANSIT dù kiện đã dỡ hết, đơn không trả hàng được
  {
    const t = await newTrip();
    const o = await receivedOrder();
    await call('POST', `/trips/${t.id}/manifest/items`, tk.M, { orderId: o.id });
    await setTrip(t, 'BOARDING');
    for (const it of await items(t)) await scan(it, 'LOADED');
    await setTrip(t, 'DISPATCHED'); await setTrip(t, 'IN_TRANSIT');
    const inc = (await call('POST', '/incidents', tk.M, { type: 'DELAY', severity: 'LOW', orderId: o.id, tripId: t.id, description: 'Xe tre 2 tieng' })).data;
    await setTrip(t, 'ARRIVED');
    for (const it of await items(t)) await scan(it, 'UNLOADED');
    const afterUnload = (await getOrder(o.id)).status;
    const resolve = await call('PATCH', `/incidents/${inc.id}`, tk.M, { status: 'RESOLVED', resolution: 'Xe da den', orderResolution: 'RESUME' });
    const afterResume = (await getOrder(o.id)).status;
    const start = await call('POST', `/orders/${o.id}/delivery/start`, tk.S);
    record('INC-37-R1', 'BUG-INC-002', 'MANAGER đóng sự cố (RESUME) cho đơn mà mọi kiện đã dỡ ở bến nhận trong lúc tạm giữ',
      'Đơn về AT_DESTINATION; STAFF bắt đầu trả hàng được (200)',
      `Lúc dỡ: ${afterUnload}; đóng sự cố ${resolve.status}; sau RESUME: ${afterResume}; bắt đầu trả hàng ${start.status}/${start.data.code}`,
      afterResume === 'AT_DESTINATION' && start.status === 200);
  }

  // BUG-INC-002 (biến thể): kiện MISSING trên đường, RESUME → đơn không bao giờ trả được
  {
    const t = await newTrip();
    const o = await receivedOrder(2);
    await call('POST', `/trips/${t.id}/manifest/items`, tk.M, { orderId: o.id });
    await setTrip(t, 'BOARDING');
    for (const it of await items(t)) await scan(it, 'LOADED');
    await setTrip(t, 'DISPATCHED'); await setTrip(t, 'IN_TRANSIT');
    const [p1, p2] = await items(t);
    await scan(p1, 'MISSING', `Mat kien tren duong ${o.id.slice(0, 8)}`);
    await setTrip(t, 'ARRIVED');
    await scan(p2, 'UNLOADED');
    const inc = (await call('GET', `/incidents?search=${o.id.slice(0, 8)}&pageSize=5`, tk.M)).data.items?.[0];
    const resolve = await call('PATCH', `/incidents/${inc.id}`, tk.M, { status: 'RESOLVED', resolution: 'Tim thay kien', orderResolution: 'RESUME' });
    const afterResume = (await getOrder(o.id)).status;
    const start = await call('POST', `/orders/${o.id}/delivery/start`, tk.S);
    const rescan = await scan(p1, 'UNLOADED');
    record('INC-37-R2', 'BUG-INC-002', 'MANAGER đóng sự cố kiện thiếu (RESUME) sau khi tìm thấy kiện ở bến nhận',
      'Có đường đi tiếp tới trả hàng (ghi nhận lại kiện, đơn về AT_DESTINATION), hoặc hệ thống chặn RESUME và yêu cầu RETURN',
      `Đóng sự cố ${resolve.status}; sau RESUME: ${afterResume}; dỡ lại kiện thiếu ${rescan.status}/${rescan.data.code}; bắt đầu trả hàng ${start.status}/${start.data.code}`,
      start.status === 200 || resolve.status >= 400);
  }

  // BUG-AUTH-002: không giới hạn số lần thử
  {
    const N = 30;
    const codes = [];
    for (let i = 0; i < N; i++) codes.push((await call('POST', '/auth/login', null, { identifier: 'staff@example.com', password: `sai-${i}` })).status);
    const track = [];
    for (let i = 0; i < N; i++) track.push((await call('GET', `/public/tracking/HT20261210${String(i).padStart(6, '0')}`)).status);
    const okLogin = (await call('POST', '/auth/login', null, { identifier: 'staff@example.com', password: PW })).status;
    record('AUTH-02-R1', 'BUG-AUTH-002', `Gửi ${N} lần đăng nhập sai liên tiếp cho cùng tài khoản rồi đăng nhập đúng`,
      'Sau vài lần sai bị chặn tạm (429) hoặc khóa tạm',
      `${N} lần đều ${[...new Set(codes)].join('/')}; lần đăng nhập đúng ngay sau đó ${okLogin}`,
      codes.includes(429));
    record('TRK-38-R1', 'BUG-AUTH-002', `Tra cứu công khai ${N} mã vận đơn liên tiếp (dò mã)`,
      'Bị giới hạn tốc độ (429)', `${N} lần đều ${[...new Set(track)].join('/')}`, track.includes(429));
  }

  // BUG-AUTH-004: CORS của Socket.IO và Swagger
  {
    const evil = 'http://evil.example';
    const http = await fetch(`${API}/stations`, { headers: { Origin: evil } });
    const io = await fetch(`${ORIGIN}/socket.io/?EIO=4&transport=polling`, { headers: { Origin: evil } });
    const sw = await fetch(`${ORIGIN}/api/docs`);
    const httpAcao = http.headers.get('access-control-allow-origin');
    const ioAcao = io.headers.get('access-control-allow-origin');
    record('AUTH-00-R1', 'BUG-AUTH-004', 'Origin lạ gọi REST và Socket.IO khi CORS_ORIGINS chỉ có 2 web của nhóm',
      'Cả REST và Socket.IO đều không trả Access-Control-Allow-Origin cho origin lạ',
      `REST: ${httpAcao ?? '(không có)'}; Socket.IO: ${ioAcao ?? '(không có)'} (HTTP ${io.status})`,
      !httpAcao && !ioAcao);
    record('AUTH-00-R2', 'BUG-AUTH-004', 'Mở /api/docs (Swagger) khi chạy bản build (node dist/main)',
      'Tắt Swagger khi NODE_ENV=production', `HTTP ${sw.status} (không có cờ nào để tắt)`, sw.status === 404);
  }

  // BUG-STA-001: thống kê cắt ngày theo UTC
  {
    const o = (await call('POST', '/orders', tk.C, { recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Don luc 1h sang', packageCount: 1, weightGrams: 1000, serviceLevel: 'STANDARD', codAmountVnd: 0 })).data;
    // Đặt giờ tạo = 01:00 ngày 05/12/2026 giờ Việt Nam (= 18:00 ngày 04/12 UTC). Ngày 05/12 không có đơn seed nào khác.
    psql(`update orders set created_at = '2026-12-04T18:00:00Z' where id = '${o.id}'`);
    const day5 = (await call('GET', '/statistics/overview?from=2026-12-05&to=2026-12-05', tk.M)).data.totalOrders;
    const day4 = (await call('GET', '/statistics/overview?from=2026-12-04&to=2026-12-04', tk.M)).data.totalOrders;
    const other5 = Number(psql(`select count(*) from orders where id <> '${o.id}' and created_at >= '2026-12-04T17:00:00Z' and created_at < '2026-12-05T17:00:00Z'`));
    record('STA-42-R1', 'BUG-STA-001', 'MANAGER xem thống kê ngày 05/12 có 1 đơn tạo lúc 01:00 sáng 05/12 giờ Việt Nam',
      `Tổng đơn ngày 05/12 = ${other5 + 1}`, `Ngày 05/12: ${day5} đơn; ngày 04/12: ${day4} đơn (đơn bị tính sang ngày hôm trước)`,
      day5 === other5 + 1);
  }

  // BUG-INC-003: đóng đồng thời 2 sự cố của cùng đơn
  {
    let stuck = 0; const runs = 8; const detail = [];
    for (let i = 0; i < runs; i++) {
      const o = await receivedOrder();
      const a = (await call('POST', '/incidents', tk.M, { type: 'OTHER', severity: 'LOW', orderId: o.id, description: `Su co A ${i}` })).data;
      const b = (await call('POST', '/incidents', tk.A, { type: 'OTHER', severity: 'LOW', orderId: o.id, description: `Su co B ${i}` })).data;
      const body = { status: 'RESOLVED', resolution: 'Xong', orderResolution: 'RESUME' };
      const [ra, rb] = await Promise.all([call('PATCH', `/incidents/${a.id}`, tk.M, body), call('PATCH', `/incidents/${b.id}`, tk.A, body)]);
      const st = (await getOrder(o.id)).status;
      detail.push(`${ra.status}/${rb.status}→${st}`);
      if (st === 'INCIDENT_HOLD') stuck++;
    }
    record('INC-37-R3', 'BUG-INC-003', `MANAGER và ADMIN cùng lúc đóng 2 sự cố của một đơn (${runs} lần)`,
      'Đơn luôn được trả về trạng thái trước sự cố (RECEIVED)', `${stuck}/${runs} lần đơn kẹt ở INCIDENT_HOLD dù không còn sự cố mở (${detail.join(', ')})`,
      stuck === 0);
  }

  // BUG-TRP-003: xung đột ghi đồng thời trả 500
  {
    let five = 0; const runs = 5; const detail = [];
    for (let i = 0; i < runs; i++) {
      const t = await newTrip();
      const rs = await Promise.all([1, 2, 3, 4].map(() => setTrip(t, 'BOARDING')));
      const s = rs.map((r) => r.status);
      detail.push(s.join('/'));
      five += s.filter((x) => x === 500).length;
    }
    record('TRP-22-R1', 'BUG-TRP-003', 'MANAGER bấm "Bắt đầu xếp hàng" 4 lần cùng lúc cho một chuyến',
      'Một lần 200, các lần còn lại 409 (INVALID_TRIP_STATUS_TRANSITION hoặc CONCURRENT_MODIFICATION)',
      `${five} phản hồi 500 "Lỗi hệ thống" (${detail.join(', ')})`, five === 0);
  }

  // BUG-RCV-001: ADMIN không tiếp nhận được
  {
    const o = (await call('POST', '/orders', tk.C, { recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Hang thu', packageCount: 1, weightGrams: 1000, serviceLevel: 'STANDARD', codAmountVnd: 0 })).data;
    const r = await call('POST', `/orders/${o.id}/receipt`, tk.A, { actualWeightGrams: 1000, receivedAtStationId: ST.HN });
    const t = await newTrip();
    const adminStatus = await setTrip(t, 'BOARDING');
    record('RCV-18-R1', 'BUG-RCV-001', 'ADMIN tiếp nhận đơn tại quầy (ADMIN làm được trả hàng tại quầy, điều phối chuyến)',
      'Thống nhất quyền với các thao tác quầy khác: 200', `HTTP ${r.status}/${r.data.code}; cùng ADMIN đổi trạng thái chuyến: ${adminStatus.status}`, r.status === 200);
  }

  // BUG-AUTH-005: tài khoản xóa mềm giữ số điện thoại
  {
    const p = phone();
    const u = (await call('POST', '/users', tk.A, { fullName: 'Nhan Vien Nghi', phone: p, password: PW, role: 'STAFF' })).data;
    const del = await call('DELETE', `/users/${u.id}`, tk.A);
    const reg = await call('POST', '/auth/register', null, { fullName: 'Khach Moi', phone: p, password: PW });
    record('AUTH-01-R1', 'BUG-AUTH-005', 'Khách đăng ký bằng số điện thoại của một tài khoản đã bị xóa',
      'Đăng ký được (201), hoặc SRS ghi rõ số đã dùng thì không dùng lại', `Xóa tài khoản ${del.status}; đăng ký ${reg.status}/${reg.data.code} "${reg.data.message}"`,
      reg.status === 201);
  }

  // BUG-TRK-005 (thông báo lỗi làm API trả 500 sau khi đã lưu) không tái hiện được từ ngoài API:
  // cần lỗi CSDL đúng lúc gửi thông báo. Xem bug-log.
}

// ---------------------------------------------------------------- UI cases (web-admin)
async function uiCases() {
  await loginAll();
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 }, locale: 'vi-VN' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

  // BUG-AUTH-003: trang đăng nhập in sẵn tài khoản và mật khẩu
  await page.goto(ADMIN_WEB);
  const loginText = await page.locator('.login-card').innerText();
  await shot('UI-QT01-R1_20261210_tai-khoan-demo');
  const built = fs.readdirSync(path.join(REPO, 'web-admin/dist/assets')).filter((f) => f.endsWith('.js'))
    .some((f) => fs.readFileSync(path.join(REPO, 'web-admin/dist/assets', f), 'utf8').includes(PW));
  record('UI-QT01-R1', 'BUG-AUTH-003', 'Mở trang đăng nhập web quản trị',
    'Không hiện email và mật khẩu của tài khoản ADMIN/MANAGER/STAFF', `Trang hiện: "${loginText.match(/ADMIN:[^\n]*/)?.[0]}"; bản build production (vite build) cũng chứa mật khẩu: ${built ? 'có' : 'không'}`,
    !loginText.includes(PW) && !built);

  async function uiLogin(id) {
    await page.goto(ADMIN_WEB);
    await page.evaluate(() => localStorage.clear());
    await page.goto(ADMIN_WEB);
    await page.getByPlaceholder('admin@example.com').fill(id);
    await page.getByPlaceholder('Nhập mật khẩu').fill(PW);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await page.getByText('Hệ thống vận chuyển hỏa tốc').waitFor();
  }
  async function tripRowText(code) {
    await page.getByRole('menuitem', { name: 'Chuyến xe' }).click();
    await page.getByPlaceholder(/Tìm/).first().fill(code);
    const row = page.locator('tr', { hasText: code });
    await row.waitFor();
    await sleep(1500);
    return row.innerText();
  }

  // BUG-CAT-002 (a): đổi tài khoản trong cùng tab
  {
    const t = await newTrip();
    const vehicle = (await call('GET', `/vehicles/${t.vehicleId}`, tk.M)).data;
    await uiLogin('staff@example.com');
    await tripRowText(t.code);
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.getByPlaceholder('admin@example.com').fill('manager@example.com');
    await page.getByPlaceholder('Nhập mật khẩu').fill(PW);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await page.getByText('Hệ thống vận chuyển hỏa tốc').waitFor();
    const txt = await tripRowText(t.code);
    await shot('UI-QT10-R1_20261210_doi-tai-khoan-mat-nhan');
    record('UI-QT10-R1', 'BUG-CAT-002', 'STAFF đăng xuất, MANAGER đăng nhập trên cùng tab rồi mở Chuyến xe',
      `Cột Xe hiện biển số ${vehicle.plateNumber}`, `Dòng chuyến: "${txt.replace(/\s+/g, ' ').slice(0, 140)}"`, txt.includes(vehicle.plateNumber));
  }

  // BUG-CAT-002 (b): hơn 100 xe
  {
    const total = (await call('GET', '/vehicles?pageSize=1', tk.M)).data.total;
    for (let i = total; i < 101; i++) await vehicleDriver();
    // Danh mục xe sắp theo biển số tăng dần: biển 99Z-... đứng cuối, ngoài 100 xe đầu mà trang nạp
    const a = uniq();
    const vehicle = (await call('POST', '/vehicles', tk.M, { plateNumber: `99Z-${a.slice(0, 3)}.${a.slice(3)}`, vehicleType: 'VAN', capacityKg: 900 })).data;
    const { d } = await vehicleDriver();
    const dep = new Date(Date.now() + 2 * 3600e3), arr = new Date(Date.now() + 32 * 3600e3);
    const t = (await call('POST', '/trips', tk.M, { code: `RV-HN-HCM-${uniq()}`, routeId: ROUTE, vehicleId: vehicle.id, driverId: d.id, plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString() })).data;
    await uiLogin('manager@example.com');
    const txt = await tripRowText(t.code);
    await shot('UI-QT10-R2_20261210_hon-100-xe');
    record('UI-QT10-R2', 'BUG-CAT-002', 'MANAGER mở Chuyến xe khi danh mục có hơn 100 xe',
      `Cột Xe hiện biển số ${vehicle.plateNumber}`, `Dòng chuyến: "${txt.replace(/\s+/g, ' ').slice(0, 140)}" (danh mục ${(await call('GET', '/vehicles?pageSize=1', tk.M)).data.total} xe)`, txt.includes(vehicle.plateNumber));
  }
  await browser.close();
}

// ---------------------------------------------------------------- socket case (backend chạy với JWT_ACCESS_EXPIRES_IN=5s)
async function socketCase() {
  const { io } = createRequire(path.join(REPO, 'web-customer/package.json'))('socket.io-client');
  const auth = await login('customer@example.com');
  // Giống web-customer/src/api.js: token lấy một lần lúc tạo socket
  const s = io(ORIGIN, { auth: { token: auth.accessToken }, transports: ['websocket'], reconnectionDelay: 500 });
  const events = [];
  s.on('connect', () => events.push('connect'));
  s.on('connect_error', (e) => events.push(`connect_error:${e.message}`));
  await sleep(1500);
  await sleep(6000); // access token hết hạn
  s.io.engine.close(); // mạng chập chờn: mất kết nối
  await sleep(8000);
  const active = s.active, connected = s.connected;
  s.close();
  record('TRK-40-R1', 'BUG-TRK-004', 'Web khách mất kết nối socket sau khi access token hết hạn',
    'Socket tự kết nối lại với token mới và tiếp tục nhận thông báo',
    `Sự kiện: ${events.join(', ')}; sau 8 giây: connected=${connected}, còn thử lại=${active}`, connected);
}

if (GROUPS.includes('api')) await apiCases();
if (GROUPS.includes('ui')) await uiCases();
if (GROUPS.includes('socket')) await socketCase();
const file = path.join(OUT, `results-${GROUPS.join('-')}.json`);
fs.writeFileSync(file, JSON.stringify(results, null, 2));
console.log(`\n${results.filter((r) => r.result === 'Fail').length}/${results.length} case Fail (lỗi tái hiện được). Kết quả: ${file}`);
