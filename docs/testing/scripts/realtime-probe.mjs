// Kiểm tra realtime của trang Chi tiết đơn (US-39) ở mức Socket.IO, dùng cho BUG-TRK-002 và BUG-TRK-003.
// Cần: backend :3000 trên DB đã seed; đã chạy npm install trong web-customer (dùng socket.io-client của nó).
// Chạy (từ thư mục gốc repo): node docs/testing/scripts/realtime-probe.mjs
// Kết quả: mỗi dòng PASS/FAIL; thoát mã 1 nếu có FAIL.
import { createRequire } from 'node:module';

const { io } = createRequire(new URL('../../../web-customer/package.json', import.meta.url))('socket.io-client');
const API = process.env.API_URL ?? 'http://localhost:3000/api/v1';
const ORIGIN = new URL(API).origin;
const PW = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444' };
const ROUTE = '33333333-3333-4333-8333-333333333333';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const digits = (k) => Array.from({ length: k }, () => Math.floor(Math.random() * 10)).join('');

async function call(method, path, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (method === 'POST') headers['Idempotency-Key'] = crypto.randomUUID();
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}
const login = async (id) => (await call('POST', '/auth/login', null, { identifier: id, password: PW })).accessToken;
const C = await login('customer@example.com');
const S = await login('staff@example.com');
const M = await login('manager@example.com');

let fails = 0;
const result = (ok, name, detail) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(48)} ${detail}`); };
const connect = () => io(ORIGIN, { auth: { token: C }, transports: ['websocket'] });
const join = (s, id) => new Promise((r) => s.emit('room:join', { resourceType: 'order', resourceId: id }, r));

// Dữ liệu: 1 chuyến HN → HCM và 1 đơn của customer@example.com
const vehicle = await call('POST', '/vehicles', M, { plateNumber: `51E-${digits(3)}.${digits(2)}`, vehicleType: 'TRUCK', capacityKg: 3000 });
const driver = await call('POST', '/drivers', M, { fullName: `Probe ${digits(4)}`, phone: `09${digits(8)}`, licenseNumber: `PR-${digits(6)}`, licenseClass: 'FC' });
const trip = await call('POST', '/trips', M, {
  code: `PROBE-${digits(6)}`, routeId: ROUTE, vehicleId: vehicle.id, driverId: driver.id,
  plannedDepartureAt: new Date(Date.now() + 2 * 3600e3).toISOString(), plannedArrivalAt: new Date(Date.now() + 32 * 3600e3).toISOString(),
});
const order = await call('POST', '/orders', C, {
  senderName: 'Nguyen Van A', senderPhone: '0900000001', recipientName: 'Tran Van Nhan', recipientPhone: '0912345678',
  originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Probe', packageCount: 1, weightGrams: 2000, serviceLevel: 'EXPRESS', codAmountVnd: 100000,
});
console.log(`Đơn ${order.trackingCode}, chuyến ${trip.code}\n`);

// --- BUG-TRK-003: xin vào room ngay khi vừa kết nối (web khách làm như vậy sau khi tải lại trang)
console.log('BUG-TRK-003 – vào room ngay khi kết nối');
for (let i = 1; i <= 5; i++) {
  const s = connect();
  const ack = await new Promise((r) => s.on('connect', () => join(s, order.id).then(r)));
  result(ack?.ok === true, `Lần ${i}: room:join ngay trong sự kiện connect`, JSON.stringify(ack));
  s.close();
}
{
  const s = connect();
  await new Promise((r) => s.on('connect', r));
  await sleep(1500);
  const ack = await join(s, order.id);
  console.log(`(đối chứng) room:join sau 1,5 giây: ${JSON.stringify(ack)}`);
  s.close();
}

// --- BUG-TRK-002: thao tác nào đổi trạng thái đơn thì phải gửi order:status_changed vào room của đơn
console.log('\nBUG-TRK-002 – sự kiện order:status_changed theo từng thao tác');
const s = connect();
await new Promise((r) => s.on('connect', r));
await sleep(1500);
await join(s, order.id);
let events = [];
s.onAny((ev, payload) => { if (payload?.data?.orderId === order.id) events.push(ev); });

async function step(name, expectStatus, run) {
  events = [];
  await run();
  await sleep(800);
  const o = await call('GET', `/orders/${order.id}`, M);
  const changed = events.includes('order:status_changed');
  result(changed, `${name} (đơn → ${o.status})`, `sự kiện nhận: ${events.join(', ') || 'không có'}`);
  if (o.status !== expectStatus) console.log(`      lưu ý: trạng thái đơn là ${o.status}, mong đợi ${expectStatus}`);
}
await step('Tiếp nhận tại quầy', 'RECEIVED', () => call('POST', `/orders/${order.id}/receipt`, S, { actualWeightGrams: 2000, receivedAtStationId: ST.HN }));
await step('Thêm vào phiếu kê', 'WAITING_FOR_DISPATCH', () => call('POST', `/trips/${trip.id}/manifest/items`, M, { orderId: order.id }));
await call('PATCH', `/trips/${trip.id}/status`, M, { status: 'BOARDING' });
const [item] = (await call('GET', `/trips/${trip.id}/manifest`, S)).items;
await call('PATCH', `/manifest/items/${item.id}`, S, { status: 'LOADED' });
await call('PATCH', `/trips/${trip.id}/status`, M, { status: 'DISPATCHED' });
await step('Chuyến bắt đầu chạy', 'IN_TRANSIT', () => call('PATCH', `/trips/${trip.id}/status`, M, { status: 'IN_TRANSIT' }));
await call('PATCH', `/trips/${trip.id}/status`, M, { status: 'ARRIVED' });
await step('Dỡ kiện xuống tại bến nhận', 'AT_DESTINATION', () => call('PATCH', `/manifest/items/${item.id}`, S, { status: 'UNLOADED' }));
await step('Bắt đầu trả hàng', 'OUT_FOR_DELIVERY', () => call('POST', `/orders/${order.id}/delivery/start`, S));
await step('Xác nhận đã trả hàng', 'DELIVERED', () => call('POST', `/orders/${order.id}/delivery/confirm`, S, { codCollectedVnd: 100000, recipientName: 'Tran Van Nhan' }));
s.close();

console.log(`\n${fails ? `${fails} kiểm tra FAIL` : 'Tất cả PASS'}`);
process.exit(fails ? 1 : 0);
