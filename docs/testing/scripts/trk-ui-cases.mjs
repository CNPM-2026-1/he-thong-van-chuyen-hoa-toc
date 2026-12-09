// Bộ case bổ sung của Ninh (lượt RUN-20261209-01):
//   - TRK: API + Socket.IO cho US-38 – 40 (bổ sung TRK-38-03 … TRK-40-07)
//   - UI: realtime trang Chi tiết đơn, badge thông báo, tra cứu, nhãn Phiếu kê, phân quyền web quản trị
//   - MB: kiểm tra hiển thị web khách trên điện thoại (360, 390, 412 px)
// Cần: backend :3000, web-admin :5173, web-customer :5174 trên DB đã seed; đã npm install trong web-customer
// (dùng socket.io-client của nó) và có gói playwright (npm i -g playwright hoặc trong NODE_PATH).
// Chạy (từ thư mục gốc repo): node docs/testing/scripts/trk-ui-cases.mjs docs/testing/artifacts/RUN-20261209-01
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const custReq = createRequire(new URL('../../../web-customer/package.json', import.meta.url));
const { io } = custReq('socket.io-client');
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = createRequire(process.env.PLAYWRIGHT_DIR ?? '/opt/node-tools/node_modules/')('playwright')); }

const API = 'http://localhost:3000/api/v1';
const ORIGIN = new URL(API).origin;
const ADMIN = 'http://localhost:5173';
const CUST = 'http://localhost:5174';
const OUT = process.argv[2] ?? '.';
const DATE = new Date().toISOString().slice(0, 10).replace(/-/g, '');
fs.mkdirSync(OUT, { recursive: true });
const PW = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444' };
const ROUTE = '33333333-3333-4333-8333-333333333333';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let seq = Date.now() % 1e5;
const uniq = () => String(++seq).padStart(5, '0');
const phone = () => '09' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');

async function call(method, p, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (method === 'POST') headers['Idempotency-Key'] = crypto.randomUUID();
  const r = await fetch(API + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  let data; try { data = JSON.parse(t); } catch { data = t; }
  return { status: r.status, data };
}
const short = (r) => `HTTP ${r.status}${r.data?.code ? ` / ${r.data.code}` : ''}`;
const login = async (id) => (await call('POST', '/auth/login', null, { identifier: id, password: PW })).data.accessToken;
const S = await login('staff@example.com');
const M = await login('manager@example.com');
async function newCustomer(name = 'Le Thi Khach') {
  const ph = phone();
  await call('POST', '/auth/register', null, { fullName: name, phone: ph, password: PW });
  return { phone: ph, token: await login(ph) };
}
async function order(k, extra = {}) {
  return (await call('POST', '/orders', k.token, { senderName: 'Le Thi Khach', senderPhone: k.phone, recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Linh kien dien tu', packageCount: 1, weightGrams: 2000, serviceLevel: 'EXPRESS', codAmountVnd: 300000, ...extra })).data;
}
const receive = (o) => call('POST', `/orders/${o.id}/receipt`, S, { actualWeightGrams: o.weightGrams, receivedAtStationId: ST.HN });
async function trip() {
  const n1 = uniq();
  const v = (await call('POST', '/vehicles', M, { plateNumber: `51D-${n1.slice(0, 3)}.${n1.slice(3)}`, vehicleType: 'TRUCK', capacityKg: 3000 })).data;
  const d = (await call('POST', '/drivers', M, { fullName: 'Pham Van Lai', phone: phone(), licenseNumber: `NI-${uniq()}`, licenseClass: 'FC' })).data;
  return (await call('POST', '/trips', M, { code: `NINH-${uniq()}`, routeId: ROUTE, vehicleId: v.id, driverId: d.id, plannedDepartureAt: new Date(Date.now() + 2 * 3600e3).toISOString(), plannedArrivalAt: new Date(Date.now() + 32 * 3600e3).toISOString() })).data;
}
const items = async (t) => (await call('GET', `/trips/${t.id}/manifest`, S)).data.items;
const addToManifest = (t, o) => call('POST', `/trips/${t.id}/manifest/items`, M, { orderId: o.id });
async function toArrived(o, t) {
  await receive(o); await addToManifest(t, o);
  await call('PATCH', `/trips/${t.id}/status`, M, { status: 'BOARDING' });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, S, { status: 'LOADED' });
  for (const s of ['DISPATCHED', 'IN_TRANSIT', 'ARRIVED']) await call('PATCH', `/trips/${t.id}/status`, M, { status: s });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, S, { status: 'UNLOADED' });
}

const cases = [];
const tc = (id, meta, run) => cases.push({ id, ...meta, run });

// =============== TRK – API và Socket.IO ===============
const A = await newCustomer('Nguyen Thi Chu Don');   // chủ đơn
const B = await newCustomer('Pham Van Nguoi La');    // khách khác

tc('TRK-38-03', { kind: 'api', us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu công khai đơn đã giao: đủ hành trình, không lộ thông tin người gửi', pre: 'Đơn đã giao (DELIVERED)', steps: 'GET /public/tracking/:code', input: 'trackingCode', expect: 'HTTP 200; trạng thái DELIVERED; dòng thời gian đủ các mốc từ RECEIVED đến DELIVERED; không có SĐT người gửi, người nhận, mã khách' }, async () => {
  const o = await order(A); const t = await trip(); await toArrived(o, t);
  await call('POST', `/orders/${o.id}/delivery/start`, S);
  await call('POST', `/orders/${o.id}/delivery/confirm`, S, { codCollectedVnd: 300000, recipientName: 'Tran Van Nhan' });
  const r = await call('GET', `/public/tracking/${o.trackingCode}`, null); const s = JSON.stringify(r.data);
  const tl = (r.data?.events ?? r.data?.timeline ?? []).map((e) => e.toStatus ?? e.status);
  const leak = [A.phone, '0912345678', o.customerId].filter((x) => x && s.includes(x));
  return { ok: r.status === 200 && r.data.currentStatus === 'DELIVERED' && tl.includes('IN_TRANSIT') && tl.includes('DELIVERED') && leak.length === 0, actual: `${short(r)}; ${r.data?.currentStatus}; ${tl.length} mốc: ${tl.join(' → ')}; ${leak.length ? `LỘ ${leak.length} trường` : 'không lộ SĐT/mã khách'}` };
});
tc('TRK-38-04', { kind: 'api', us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu với mã vận đơn viết thường', pre: 'Đơn đã tiếp nhận', steps: 'GET /public/tracking/:code (mã viết thường)', input: 'trackingCode.toLowerCase()', expect: 'HTTP 200 hoặc 404 có thông báo rõ; web tự đổi sang chữ hoa trước khi gọi (xem UI-KH02-03)' }, async () => {
  const o = await order(A); await receive(o);
  const r = await call('GET', `/public/tracking/${o.trackingCode.toLowerCase()}`, null);
  return { ok: r.status === 200 || r.status === 404, actual: `${short(r)}${r.status === 404 ? ' (API phân biệt hoa/thường; web khách đã chuyển chữ hoa)' : ''}` };
});
tc('TRK-39-02', { kind: 'api', us: 'US-39', role: 'CUSTOMER khác', name: 'Khách không xem được dòng thời gian đơn của người khác', pre: 'Đơn của khách A', steps: 'Khách B GET /orders/:id/tracking', input: 'id đơn của A', expect: 'HTTP 403 hoặc 404; không trả dữ liệu đơn' }, async () => {
  const o = await order(A);
  const r = await call('GET', `/orders/${o.id}/tracking`, B.token);
  return { ok: (r.status === 403 || r.status === 404) && !JSON.stringify(r.data).includes(o.trackingCode), actual: short(r) };
});
tc('TRK-39-03', { kind: 'api', us: 'US-39', role: 'Không đăng nhập', name: 'Gọi API dòng thời gian khi chưa đăng nhập', pre: 'Có đơn bất kỳ', steps: 'GET /orders/:id/tracking không có token', input: '—', expect: 'HTTP 401' }, async () => {
  const o = await order(A);
  const r = await call('GET', `/orders/${o.id}/tracking`, null);
  return { ok: r.status === 401, actual: short(r) };
});

const sock = (token) => io(ORIGIN, { auth: token ? { token } : {}, transports: ['websocket'], reconnection: false });
const join = (s, id) => new Promise((r) => { s.emit('room:join', { resourceType: 'order', resourceId: id }, r); setTimeout(() => r({ timeout: true }), 4000); });
const waitConnect = (s) => new Promise((r) => { s.on('connect', () => r('connect')); s.on('connect_error', (e) => r(`connect_error: ${e.message}`)); s.on('disconnect', (why) => r(`disconnect: ${why}`)); setTimeout(() => r('timeout'), 5000); });

tc('TRK-39-04', { kind: 'api', us: 'US-39', role: 'CUSTOMER', name: 'Trang chi tiết nhận order:status_changed khi quản lý thêm đơn vào phiếu kê (kiểm thử lại BUG-TRK-002)', pre: 'Đơn RECEIVED của khách A; socket đã vào room đơn', steps: '1. Khách A kết nối socket, room:join đơn\n2. Quản lý POST /trips/:id/manifest/items', input: '—', expect: 'Trong 3 giây nhận order:status_changed với toStatus WAITING_FOR_DISPATCH' }, async () => {
  const o = await order(A); await receive(o); const t = await trip();
  const s = sock(A.token); await waitConnect(s); await join(s, o.id);
  const got = new Promise((r) => { s.on('order:status_changed', (e) => r(e)); setTimeout(() => r(null), 3000); });
  await addToManifest(t, o);
  const e = await got; s.close();
  const to = e?.data?.toStatus ?? e?.data?.status;
  return { ok: !!e && to === 'WAITING_FOR_DISPATCH', actual: e ? `nhận order:status_changed, toStatus ${to}` : 'không nhận sự kiện trong 3 giây' };
});
tc('TRK-39-05', { kind: 'api', us: 'US-39', role: 'CUSTOMER', name: 'Vào room đơn ngay trong sự kiện connect (kiểm thử lại BUG-TRK-003)', pre: 'Đơn của khách A', steps: 'Kết nối socket và gửi room:join ngay khi connect, lặp 5 lần', input: '—', expect: 'Cả 5 lần ack { ok: true }' }, async () => {
  const o = await order(A); const acks = [];
  for (let i = 0; i < 5; i++) {
    const s = sock(A.token);
    acks.push(await new Promise((r) => { s.on('connect', () => join(s, o.id).then(r)); setTimeout(() => r({ timeout: true }), 5000); }));
    s.close();
  }
  const okN = acks.filter((a) => a?.ok === true).length;
  return { ok: okN === 5, actual: `${okN}/5 lần ack ok` };
});
tc('TRK-39-06', { kind: 'api', us: 'US-39', role: 'CUSTOMER khác', name: 'Khách không vào được room realtime của đơn người khác', pre: 'Đơn của khách A', steps: 'Khách B kết nối socket, room:join đơn của A', input: 'resourceId = id đơn của A', expect: 'ack ok false, code FORBIDDEN' }, async () => {
  const o = await order(A);
  const s = sock(B.token); await waitConnect(s); const ack = await join(s, o.id); s.close();
  return { ok: ack?.ok === false && JSON.stringify(ack).includes('FORBIDDEN'), actual: JSON.stringify(ack) };
});
tc('TRK-39-07', { kind: 'api', us: 'US-39', role: 'Không đăng nhập', name: 'Socket không có token không vào được room đơn', pre: 'Có đơn bất kỳ', steps: 'Kết nối socket không gửi token, room:join', input: '—', expect: 'Bị từ chối kết nối hoặc ack ok false (UNAUTHENTICATED)' }, async () => {
  const o = await order(A);
  const s = sock(null); const st = await waitConnect(s);
  let ack = null; if (st === 'connect') ack = await join(s, o.id);
  s.close();
  return { ok: st !== 'connect' || ack?.ok === false, actual: st === 'connect' ? `kết nối được; ack ${JSON.stringify(ack)}` : `không kết nối được (${st})` };
});

tc('TRK-40-03', { kind: 'api', us: 'US-40', role: 'CUSTOMER', name: 'Khách nhận thông báo khi quản lý hủy đơn', pre: 'Đơn PENDING_RECEIPT của khách mới', steps: '1. Quản lý hủy đơn (POST /orders/:id/cancel)\n2. Khách GET /notifications', input: 'reason', expect: 'Có thông báo "Đơn hàng đã bị hủy" kèm mã vận đơn (khách tự hủy thì không cần thông báo, theo orders.service)' }, async () => {
  const k = await newCustomer(); const o = await order(k);
  const c = await call('POST', `/orders/${o.id}/cancel`, M, { reason: 'Khach bao huy qua dien thoai' });
  const n = await call('GET', '/notifications', k.token);
  const hit = (n.data.items ?? []).find((x) => JSON.stringify(x).includes(o.trackingCode) && /hủy/i.test(x.title));
  return { ok: c.status < 300 && !!hit, actual: `hủy ${short(c)}; ${hit ? `có "${hit.title}"` : `không thấy (có ${n.data.items?.length} thông báo)`}` };
});
tc('TRK-40-04', { kind: 'api', us: 'US-40', role: 'CUSTOMER', name: 'Khách nhận thông báo khi bắt đầu trả hàng và khi đã giao', pre: 'Đơn AT_DESTINATION của khách mới', steps: '1. Nhân viên bắt đầu trả hàng, xác nhận đã trả\n2. Khách GET /notifications', input: 'COD 300.000', expect: 'Có 2 thông báo mới cho 2 mốc OUT_FOR_DELIVERY và DELIVERED' }, async () => {
  const k = await newCustomer(); const o = await order(k); const t = await trip(); await toArrived(o, t);
  const before = (await call('GET', '/notifications', k.token)).data.items.length;
  await call('POST', `/orders/${o.id}/delivery/start`, S);
  await call('POST', `/orders/${o.id}/delivery/confirm`, S, { codCollectedVnd: 300000, recipientName: 'Tran Van Nhan' });
  const after = (await call('GET', '/notifications', k.token)).data.items;
  const fresh = after.slice(0, after.length - before).map((x) => x.title);
  return { ok: fresh.length >= 2, actual: `${fresh.length} thông báo mới: ${fresh.join(' | ')}` };
});
tc('TRK-40-05', { kind: 'api', us: 'US-40', role: 'CUSTOMER', name: 'Khách nhận thông báo khi trả hàng không thành', pre: 'Đơn OUT_FOR_DELIVERY của khách mới', steps: '1. Nhân viên POST /orders/:id/delivery/failed\n2. Khách GET /notifications', input: 'reasonCode RECIPIENT_ABSENT', expect: 'Có thông báo trả không thành kèm mã vận đơn' }, async () => {
  const k = await newCustomer(); const o = await order(k); const t = await trip(); await toArrived(o, t);
  await call('POST', `/orders/${o.id}/delivery/start`, S);
  const f = await call('POST', `/orders/${o.id}/delivery/failed`, S, { reasonCode: 'RECIPIENT_ABSENT', note: 'Nguoi nhan khong den' });
  const n = (await call('GET', '/notifications', k.token)).data.items;
  return { ok: f.status < 300 && n[0] && JSON.stringify(n[0]).includes(o.trackingCode), actual: `failed ${short(f)}; thông báo mới nhất "${n[0]?.title}"` };
});
tc('TRK-40-06', { kind: 'api', us: 'US-40', role: 'CUSTOMER', name: 'Số thông báo chưa đọc giảm sau khi đánh dấu đã đọc', pre: 'Khách có ít nhất 2 thông báo chưa đọc', steps: '1. GET /notifications?unreadOnly=true\n2. PATCH /notifications/:id/read\n3. GET lại', input: '—', expect: 'total sau = total trước − 1' }, async () => {
  const k = await newCustomer(); const o = await order(k); await receive(o); const o2 = await order(k); await receive(o2);
  const b = (await call('GET', '/notifications?unreadOnly=true&pageSize=1', k.token)).data;
  const first = (await call('GET', '/notifications', k.token)).data.items[0];
  await call('PATCH', `/notifications/${first.id}/read`, k.token);
  const a = (await call('GET', '/notifications?unreadOnly=true&pageSize=1', k.token)).data;
  return { ok: a.total === b.total - 1, actual: `chưa đọc ${b.total} → ${a.total}` };
});
tc('TRK-40-07', { kind: 'api', us: 'US-40', role: 'CUSTOMER khác', name: 'Khách không đánh dấu được thông báo của người khác', pre: 'Khách A có thông báo', steps: 'Khách B PATCH /notifications/:id/read với id thông báo của A', input: '—', expect: 'HTTP 403 hoặc 404; thông báo của A vẫn chưa đọc' }, async () => {
  const k = await newCustomer(); const o = await order(k); await receive(o);
  const n = (await call('GET', '/notifications', k.token)).data.items[0];
  const r = await call('PATCH', `/notifications/${n.id}/read`, B.token);
  const still = (await call('GET', '/notifications', k.token)).data.items[0];
  return { ok: (r.status === 403 || r.status === 404) && !still.readAt, actual: `${short(r)}; thông báo của A ${still.readAt ? 'đã bị đánh dấu đọc' : 'vẫn chưa đọc'}` };
});

// =============== Giao diện ===============
const browser = await chromium.launch();
const shot = async (page, id, slug, full = false) => { const f = `${id}_${DATE}_${slug}.png`; await page.screenshot({ path: path.join(OUT, f), fullPage: full }); return f; };
async function ctxPage(viewport = { width: 1366, height: 820 }, mobile = false) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: 'vi-VN', isMobile: mobile, hasTouch: mobile });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); return p;
}
async function custLogin(page, id) {
  await page.goto(`${CUST}/#/dang-nhap`);
  await page.getByLabel('Số điện thoại hoặc email').fill(id);
  await page.getByLabel('Mật khẩu').fill(PW);
  await page.getByRole('button', { name: 'Đăng nhập' }).last().click();
  await page.waitForFunction(() => !location.hash.startsWith('#/dang-nhap'), null, { timeout: 8000 });
}
async function adminLogin(page, id) {
  await page.goto(ADMIN);
  await page.getByLabel('Email hoặc số điện thoại').fill(id);
  await page.getByLabel('Mật khẩu').fill(PW);
  await page.getByRole('button', { name: /Đăng nhập/ }).click();
}
const text = (page) => page.locator('body').innerText();

tc('UI-KH08-03', { kind: 'ui', screen: 'KH-08 Chi tiết đơn', us: 'US-39', role: 'Khách hàng', name: 'Trạng thái tự đổi sang "Chờ xuất bến" khi quản lý thêm đơn vào phiếu kê (không tải lại trang)', steps: '1. Khách mở chi tiết đơn Đã tiếp nhận\n2. Quản lý thêm đơn vào phiếu kê\n3. Chờ tối đa 5 giây, không bấm tải lại', expect: 'Nhãn trạng thái đổi sang "Chờ xuất bến"; hiện thông báo "Trạng thái đơn vừa được cập nhật"' }, async () => {
  const k = await newCustomer(); const o = await order(k); await receive(o); const t = await trip();
  const page = await ctxPage(); await custLogin(page, k.phone);
  await page.goto(`${CUST}/#/don-hang/${o.id}`); await page.locator('.code-badge').waitFor(); await sleep(1500);
  await addToManifest(t, o);
  const ok = await page.getByText('Chờ xuất bến').first().waitFor({ timeout: 5000 }).then(() => true, () => false);
  const toast = (await text(page)).includes('vừa được cập nhật');
  const f = await shot(page, 'UI-KH08-03', 'realtime-cho-xuat-ben');
  await page.context().close();
  return { ok, actual: ok ? `Tự đổi sang "Chờ xuất bến"; ${toast ? 'có' : 'không thấy'} thông báo cập nhật` : 'Sau 5 giây vẫn chưa đổi trạng thái', evidence: f };
});
tc('UI-KH08-04', { kind: 'ui', screen: 'KH-08 Chi tiết đơn', us: 'US-39', role: 'Khách hàng', name: 'Sau khi tải lại trang (F5), trang vẫn nhận cập nhật realtime khi dỡ kiện', steps: '1. Khách mở chi tiết đơn Đang vận chuyển, bấm F5\n2. Nhân viên dỡ kiện ở bến nhận\n3. Chờ tối đa 5 giây', expect: 'Nhãn đổi sang trạng thái đã đến bến nhận mà không cần tải lại lần nữa' }, async () => {
  const k = await newCustomer(); const o = await order(k); const t = await trip();
  await receive(o); await addToManifest(t, o);
  await call('PATCH', `/trips/${t.id}/status`, M, { status: 'BOARDING' });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, S, { status: 'LOADED' });
  for (const s of ['DISPATCHED', 'IN_TRANSIT', 'ARRIVED']) await call('PATCH', `/trips/${t.id}/status`, M, { status: s });
  const page = await ctxPage(); await custLogin(page, k.phone);
  await page.goto(`${CUST}/#/don-hang/${o.id}`); await page.locator('.code-badge').waitFor();
  await page.reload(); await page.locator('.code-badge').waitFor(); await sleep(1500);
  const before = (await page.locator('.ant-tag').first().innerText()).trim();
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, S, { status: 'UNLOADED' });
  const changed = await page.waitForFunction((b) => document.querySelector('.ant-tag')?.innerText.trim() !== b, before, { timeout: 5000 }).then(() => true, () => false);
  const after = (await page.locator('.ant-tag').first().innerText()).trim();
  const f = await shot(page, 'UI-KH08-04', 'sau-f5-van-realtime');
  await page.context().close();
  return { ok: changed, actual: `Trước "${before}" → sau "${after}"${changed ? '' : ' (không đổi trong 5 giây)'}`, evidence: f };
});
tc('UI-KH09-02', { kind: 'ui', screen: 'KH-09 Thông báo', us: 'US-40', role: 'Khách hàng', name: 'Số chưa đọc trên menu giảm khi khách bấm đọc một thông báo', steps: '1. Khách có 2 thông báo chưa đọc, mở trang Thông báo\n2. Bấm vào thông báo đầu', expect: 'Badge trên menu từ 2 giảm còn 1; thông báo đã đọc không còn in đậm/đánh dấu mới' }, async () => {
  const k = await newCustomer(); const o = await order(k); await receive(o); const o2 = await order(k); await receive(o2);
  const page = await ctxPage(); await custLogin(page, k.phone);
  await page.goto(`${CUST}/#/thong-bao`); await sleep(1500);
  const badge = async () => (await page.locator('.nav .ant-badge-count').first().innerText().catch(() => '0')).replace(/\s/g, '');
  const b = await badge();
  const f1 = await shot(page, 'UI-KH09-02', 'truoc-khi-doc');
  const item = page.locator('.ant-list-item, .notif-item, .card').filter({ hasText: o2.trackingCode }).first();
  await item.click(); await sleep(1200);
  const a = await badge();
  const f2 = await shot(page, 'UI-KH09-02', 'sau-khi-doc');
  await page.context().close();
  return { ok: Number(a) === Number(b) - 1, actual: `Badge ${b} → ${a}`, evidence: `${f1}, ${f2}` };
});
tc('UI-KH02-02', { kind: 'ui', screen: 'KH-02 Tra cứu đơn', us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu mã không tồn tại hiện thông báo dễ hiểu', steps: 'Mở /#/tra-cuu/HT000000000000', expect: 'Hiện thông báo không tìm thấy đơn bằng tiếng Việt; không trắng trang, không hiện lỗi kỹ thuật' }, async () => {
  const page = await ctxPage(); await page.goto(`${CUST}/#/tra-cuu/HT000000000000`); await sleep(2000);
  const t = await text(page);
  const f = await shot(page, 'UI-KH02-02', 'khong-tim-thay');
  await page.context().close();
  const msg = (t.match(/[^\n]*(không tìm thấy|Không tìm thấy|không tồn tại)[^\n]*/) ?? [''])[0];
  return { ok: !!msg && !/404|Request failed|NOT_FOUND/.test(t), actual: msg ? `Hiện "${msg.trim()}"` : `Không có thông báo rõ; nội dung: ${t.slice(0, 120).replace(/\n/g, ' ')}`, evidence: f };
});
tc('UI-KH02-03', { kind: 'ui', screen: 'KH-02 Tra cứu đơn', us: 'US-38', role: 'Không đăng nhập', name: 'Gõ mã vận đơn chữ thường, có khoảng trắng vẫn tìm được', steps: '1. Mở trang Tra cứu\n2. Gõ "  ht…  " (chữ thường, có khoảng trắng), Enter', expect: 'Mở đúng đơn, hiện trạng thái' }, async () => {
  const k = await newCustomer(); const o = await order(k); await receive(o);
  const page = await ctxPage(); await page.goto(`${CUST}/#/tra-cuu/`); await sleep(800);
  if (!(await page.locator('input').count())) await page.goto(`${CUST}/#/`);
  const inp = page.locator('input').first(); await inp.fill(`  ${o.trackingCode.toLowerCase()}  `); await inp.press('Enter');
  const ok = await page.getByText(o.trackingCode).first().waitFor({ timeout: 6000 }).then(() => true, () => false);
  const t = await text(page);
  const f = await shot(page, 'UI-KH02-03', 'ma-chu-thuong');
  await page.context().close();
  return { ok: ok && t.includes('tiếp nhận'), actual: ok ? `Mở đơn ${o.trackingCode}; ${t.includes('tiếp nhận') ? 'có trạng thái tiếp nhận' : 'không thấy trạng thái'}` : 'Không mở được đơn', evidence: f };
});
tc('UI-QT12-02', { kind: 'ui', screen: 'QT-10, QT-12 Phiếu kê', us: 'US-22', role: 'MANAGER', name: 'Kiểm thử lại BUG-UI-001: nút, tiêu đề phiếu kê ghi tiếng Việt', steps: '1. Đăng nhập quản lý, mở Chuyến xe\n2. Xem cột Thao tác, bấm "Phiếu kê"', expect: 'Nút ghi "Phiếu kê"; ngăn phiếu kê có tiêu đề "Phiếu kê (MAN-…)"; không còn chữ "Manifest" trên giao diện' }, async () => {
  const t = await trip(); const k = await newCustomer(); const o = await order(k); await receive(o); await addToManifest(t, o);
  const page = await ctxPage(); await adminLogin(page, 'manager@example.com');
  await page.locator('.ant-menu-item').filter({ hasText: 'Chuyến xe' }).first().click(); await sleep(1500);
  const btn = page.getByRole('button', { name: 'Phiếu kê' }).first();
  const hasBtn = await btn.isVisible().catch(() => false);
  if (hasBtn) { await btn.click(); await sleep(1500); }
  const body = await text(page);
  const f = await shot(page, 'UI-QT12-02', 'nhan-phieu-ke');
  await page.context().close();
  return { ok: hasBtn && !/Manifest/.test(body) && /Phiếu kê/.test(body), actual: `${hasBtn ? 'Có nút "Phiếu kê"' : 'Không thấy nút "Phiếu kê"'}; ${/Manifest/.test(body) ? 'còn chữ "Manifest"' : 'không còn chữ "Manifest"'}`, evidence: f };
});
tc('UI-QT01-01', { kind: 'ui', screen: 'QT-01 Đăng nhập', us: 'US-06', role: 'Khách hàng', name: 'Tài khoản khách hàng không vào được web quản trị (hồi quy)', steps: 'Đăng nhập web quản trị bằng tài khoản khách mẫu', expect: 'Báo trang dành cho nhân viên/quản lý; vẫn ở trang đăng nhập, không thấy menu quản trị' }, async () => {
  const page = await ctxPage(); await adminLogin(page, 'customer@example.com'); await sleep(2500);
  const inMenu = await page.locator('.ant-layout-sider, .ant-menu').first().isVisible().catch(() => false);
  const t = await text(page);
  const f = await shot(page, 'UI-QT01-01', 'khach-vao-quan-tri');
  await page.context().close();
  return { ok: !inMenu, actual: inMenu ? `Vào được giao diện quản trị; menu: ${(t.match(/Trang chủ[\s\S]{0,120}/) ?? [''])[0].replace(/\n/g, ', ')}` : 'Vẫn ở trang đăng nhập', evidence: f };
});

// =============== Điện thoại: web khách ở 3 khổ màn hình ===============
const VIEWPORTS = [
  { tag: '360', name: 'Android nhỏ 360 × 800', width: 360, height: 800 },
  { tag: '390', name: 'iPhone 12/13/14 390 × 844', width: 390, height: 844 },
  { tag: '412', name: 'Pixel 7 412 × 915', width: 412, height: 915 },
];
const MK = await newCustomer('Hoang Thi Dien Thoai');
const mOrder = await order(MK); await receive(mOrder);
const mT = await trip(); await addToManifest(mT, mOrder);
const SCREENS = [
  { code: 'KH01', label: 'KH-01 Trang chủ', url: '/#/', login: false, slug: 'trang-chu' },
  { code: 'KH02', label: 'KH-02 Tra cứu đơn', url: `/#/tra-cuu/${mOrder.trackingCode}`, login: false, slug: 'tra-cuu' },
  { code: 'KH03', label: 'KH-03 Đăng nhập', url: '/#/dang-nhap', login: false, slug: 'dang-nhap' },
  { code: 'KH04', label: 'KH-04 Đăng ký', url: '/#/dang-ky', login: false, slug: 'dang-ky' },
  { code: 'KH05', label: 'KH-05, KH-06 Gửi hàng', url: '/#/dat-hang', login: true, slug: 'gui-hang' },
  { code: 'KH07', label: 'KH-07 Đơn của tôi', url: '/#/don-hang', login: true, slug: 'don-cua-toi' },
  { code: 'KH08', label: 'KH-08 Chi tiết đơn', url: `/#/don-hang/${mOrder.id}`, login: true, slug: 'chi-tiet-don' },
  { code: 'KH09', label: 'KH-09 Thông báo', url: '/#/thong-bao', login: true, slug: 'thong-bao' },
];
// Đo trên trang: tràn ngang, phần tử vượt mép, chữ quá nhỏ, vùng bấm nhỏ, ô nhập < 16px (iOS tự phóng to), thanh menu dưới
const MEASURE = () => {
  const vw = window.innerWidth;
  const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const out = [...document.querySelectorAll('body *')].filter((el) => vis(el) && !el.closest('svg, .ant-select-dropdown, .ant-picker-dropdown, .ant-message, .ant-notification')).filter((el) => { const r = el.getBoundingClientRect(); return r.right > vw + 1 || r.left < -1; }).filter((el) => ![...el.children].some((c) => { const r = c.getBoundingClientRect(); return r.right > vw + 1; }));
  const small = [...document.querySelectorAll('body *')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(getComputedStyle(el).fontSize) < 12);
  const taps = [...document.querySelectorAll('main button, main a, .bottomnav a, header button')].filter(vis).filter((el) => { const r = el.getBoundingClientRect(); return r.height < 32 || r.width < 32; });
  const inputs = [...document.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea')].filter(vis).filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16);
  const codes = [...document.querySelectorAll('.code-badge')].filter(vis).filter((el) => { const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.6; return el.getBoundingClientRect().height > lh * 1.5; });
  const bn = document.querySelector('.bottomnav'); const topNav = document.querySelector('.nav');
  const desc = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : ''}${el.innerText ? ` "${el.innerText.trim().slice(0, 25)}"` : ''}`;
  return {
    overflowX: document.documentElement.scrollWidth - vw,
    outside: out.slice(0, 5).map(desc), outsideCount: out.length,
    smallText: small.length, smallTextEx: small.slice(0, 3).map((e) => `${desc(e)} ${getComputedStyle(e).fontSize}`),
    smallTaps: taps.length, smallTapsEx: taps.slice(0, 3).map((e) => { const r = e.getBoundingClientRect(); return `${desc(e)} ${Math.round(r.width)}×${Math.round(r.height)}`; }),
    smallInputs: inputs.length, inputFont: inputs[0] ? getComputedStyle(inputs[0]).fontSize : null,
    codeWrapped: codes.length,
    bottomNav: !!bn && vis(bn), topNavHidden: !topNav || !vis(topNav),
  };
};
const mobile = [];
let mbN = 1;
for (const sc of SCREENS) {
  const id = `UI-KH00-${String(++mbN).padStart(2, '0')}`;
  tc(id, { kind: 'mobile', screen: `${sc.label} trên điện thoại`, us: '—', role: sc.login ? 'Khách hàng' : 'Không đăng nhập', name: `${sc.label} hiển thị đúng trên 3 khổ điện thoại (360, 390, 412 px)`, steps: `Mở ${sc.url} ở khổ 360 × 800, 390 × 844, 412 × 915 (chế độ cảm ứng); đo bằng script, chụp ảnh từng khổ`, expect: 'Không cuộn ngang, không phần tử nào vượt mép; menu trên ẩn, thanh menu dưới hiện; chữ ≥ 12 px; ô nhập chữ ≥ 16 px (iOS không tự phóng to); vùng bấm ≥ 32 px; mã vận đơn nằm trên 1 dòng' }, async () => {
    const rows = []; const files = [];
    for (const vp of VIEWPORTS) {
      const page = await ctxPage({ width: vp.width, height: vp.height }, true);
      if (sc.login) await custLogin(page, MK.phone);
      await page.goto(CUST + sc.url); await sleep(1800);
      const m = await page.evaluate(MEASURE);
      files.push(await shot(page, id, `${sc.slug}-${vp.tag}px`, true));
      rows.push({ vp: vp.tag, ...m });
      mobile.push({ id, screen: sc.label, viewport: vp.name, ...m });
      await page.context().close();
    }
    const bad = rows.filter((r) => r.overflowX > 0 || r.outsideCount > 0 || !r.bottomNav || !r.topNavHidden || r.smallText > 0 || r.smallInputs > 0 || r.smallTaps > 0 || r.codeWrapped > 0);
    const summary = rows.map((r) => `${r.vp}px: tràn ${r.overflowX}px, vượt mép ${r.outsideCount}, chữ <12px ${r.smallText}, vùng bấm <32px ${r.smallTaps}, ô nhập <16px ${r.smallInputs}, mã vận đơn ngắt dòng ${r.codeWrapped}`).join('; ');
    return { ok: bad.length === 0, actual: summary, evidence: files.join(', ') };
  });
}

// =============== chạy ===============
const results = [];
for (const c of cases) {
  let r;
  try { r = await c.run(); } catch (e) { r = { ok: false, actual: `Lỗi khi chạy: ${e.message.split('\n')[0]}` }; }
  const { run, ...meta } = c;
  results.push({ ...meta, status: r.ok ? 'Pass' : 'Fail', actual: r.actual, evidence: r.evidence ?? '' });
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${c.id.padEnd(11)} ${r.actual}`);
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'trk-ui-results.json'), JSON.stringify(results, null, 2));
fs.writeFileSync(path.join(OUT, 'mobile-measure.json'), JSON.stringify(mobile, null, 2));
const pass = results.filter((r) => r.status === 'Pass').length;
console.log(`\n${pass}/${results.length} Pass`);
process.exit(0);
