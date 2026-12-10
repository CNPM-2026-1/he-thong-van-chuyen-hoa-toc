// 4 kịch bản E2E luồng bến → bến trên hai web (PB-40). Mỗi vai trò một cửa sổ trình duyệt; mỗi bước chụp 1 ảnh.
// Cần: backend :3000, web-admin :5173, web-customer :5174 trên DB đã seed.
// Chạy: node e2e-cases.mjs <thư-mục-kết-quả>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const API = 'http://localhost:3000/api/v1';
const ADMIN = 'http://localhost:5173';
const CUST = 'http://localhost:5174';
const OUT = process.argv[2] ?? '.';
const DATE = '20261207';
const EVD = path.join(OUT, 'evidence');
fs.mkdirSync(EVD, { recursive: true });
const PW = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444' };
const ROUTE = '33333333-3333-4333-8333-333333333333';

// ---------- API: chỉ dùng để chuẩn bị điều kiện trước và đối chiếu trạng thái ----------
let n = Date.now() % 1e5;
const uniq = () => String(++n).padStart(5, '0');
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
const login = async (id) => (await call('POST', '/auth/login', null, { identifier: id, password: PW })).data;
const tk = { S: (await login('staff@example.com')).accessToken, M: (await login('manager@example.com')).accessToken };
const getOrder = async (id) => (await call('GET', `/orders/${id}`, tk.M)).data;
const getTrip = async (id) => (await call('GET', `/trips/${id}`, tk.M)).data;
const findTrip = async (code) => (await call('GET', `/trips?pageSize=100`, tk.M)).data.items?.find((t) => t.code === code);
async function vehicleDriver() {
  const a = uniq();
  const v = (await call('POST', '/vehicles', tk.M, { plateNumber: `51C-${a.slice(0, 3)}.${a.slice(3)}`, vehicleType: 'TRUCK', capacityKg: 3000 })).data;
  const d = (await call('POST', '/drivers', tk.M, { fullName: `Pham Van Lai ${a}`, phone: phone(), licenseNumber: `FC-${uniq()}`, licenseClass: 'FC' })).data;
  return { v, d };
}
async function apiTrip() {
  const { v, d } = await vehicleDriver();
  const dep = new Date(Date.now() + 2 * 3600e3), arr = new Date(Date.now() + 32 * 3600e3);
  return (await call('POST', '/trips', tk.M, { code: `E2E-HN-HCM-${uniq()}`, routeId: ROUTE, vehicleId: v.id, driverId: d.id, plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString() })).data;
}
async function apiOrder(token, custPhone, extra = {}) {
  return (await call('POST', '/orders', token, { senderName: 'Le Thi Khach', senderPhone: custPhone, recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Linh kien dien tu', packageCount: 1, weightGrams: 2000, serviceLevel: 'EXPRESS', codAmountVnd: 0, ...extra })).data;
}
const items = async (t) => (await call('GET', `/trips/${t.id}/manifest`, tk.S)).data.items;
async function apiToStage(orders, t, stage) {
  for (const o of orders) {
    await call('POST', `/orders/${o.id}/receipt`, tk.S, { actualWeightGrams: o.weightGrams, receivedAtStationId: ST.HN });
    await call('POST', `/trips/${t.id}/manifest/items`, tk.M, { orderId: o.id });
  }
  await call('PATCH', `/trips/${t.id}/status`, tk.M, { status: 'BOARDING' });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'LOADED' });
  for (const s of ['DISPATCHED', 'IN_TRANSIT']) await call('PATCH', `/trips/${t.id}/status`, tk.M, { status: s });
  if (stage === 'IN_TRANSIT') return;
  await call('PATCH', `/trips/${t.id}/status`, tk.M, { status: 'ARRIVED' });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'UNLOADED' });
  if (stage === 'AT_DESTINATION') return;
  for (const o of orders) {
    await call('POST', `/orders/${o.id}/delivery/start`, tk.S);
    await call('POST', `/orders/${o.id}/delivery/confirm`, tk.S, { codCollectedVnd: o.codAmountVnd, recipientName: 'Tran Van Nhan' });
  }
}

// ---------- giao diện ----------
const browser = await chromium.launch();
async function win(viewport = { width: 1366, height: 820 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: 'vi-VN' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  return p;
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
  await page.locator('.ant-layout-sider, .ant-menu').first().waitFor({ timeout: 8000 });
  await page.locator('.ant-message-notice').first().waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
}
const menu = (page, label) => page.locator('.ant-menu-item').filter({ hasText: label }).first().click();
const text = (loc) => loc.innerText();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pick(page, scope, labelText, typed, optionText = typed) {
  await scope.locator('.ant-form-item').filter({ has: page.locator(`label:text-is("${labelText}")`) }).locator('.ant-select-selector').first().click();
  if (typed) await page.keyboard.type(typed);
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: optionText }).first().click({ timeout: 8000 });
}
async function orderRow(page, code) {
  await menu(page, 'Quản lý đơn hàng');
  const box = page.getByPlaceholder('Mã vận đơn, tên/SĐT người nhận');
  await box.fill('');
  await box.fill(code);
  await sleep(400);
  await page.getByRole('button', { name: 'Tải lại' }).first().click();
  const row = page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: code });
  await row.first().waitFor({ timeout: 8000 });
  await sleep(500);
  return row.first();
}
async function tripRow(page, code) {
  await menu(page, 'Chuyến xe');
  await page.getByRole('button', { name: 'Tải lại' }).first().click();
  const row = page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: code });
  await row.first().waitFor({ timeout: 8000 });
  return row.first();
}
async function tripNext(page, code, label) {
  const row = await tripRow(page, code);
  await row.getByRole('button', { name: label }).click();
  await page.locator('.ant-popover:visible').getByRole('button', { name: 'Đồng ý' }).click();
  await page.getByText(new RegExp(`${code}:`)).first().waitFor({ timeout: 8000 });
  await sleep(500);
}
async function openManifest(page, code) {
  const row = await tripRow(page, code);
  await row.getByRole('button', { name: /Phiếu kê|Manifest/ }).click();
  const drw = page.locator('.ant-drawer:visible');
  await drw.locator('.ant-table').waitFor();
  await sleep(800);
  return drw;
}
async function closeDrawer(page) {
  const x = page.locator('.ant-drawer:visible .ant-drawer-close');
  if (await x.count()) { await x.first().click(); await page.locator('.ant-drawer:visible').waitFor({ state: 'hidden' }).catch(() => {}); }
}
async function custStatus(page, order, label) {
  await page.goto(`${CUST}/#/don-hang/${order.id}`);
  await page.reload();
  await page.getByText(label).first().waitFor({ timeout: 8000 });
  await sleep(400);
  return label;
}
async function waitStatus(id, status, ms = 6000) {
  const t0 = Date.now();
  let o;
  while (Date.now() - t0 < ms) { o = await getOrder(id); if (o.status === status) return o; await sleep(300); }
  return o;
}

// ---------- khung chạy kịch bản ----------
const scenarios = [];
let cur;
function scenario(id, meta, body) { scenarios.push({ id, ...meta, body }); }
async function step(actor, web, action, expect, run) {
  const sid = `${cur.id}.S${String(cur.steps.length + 1).padStart(2, '0')}`;
  const rec = { id: sid, actor, web, action, expect };
  cur.steps.push(rec);
  if (cur.blocked) { rec.status = 'Blocked'; rec.actual = `Không chạy vì ${cur.blocked} Fail`; console.log(`  BLOCK ${sid}`); return; }
  try {
    const r = await run();
    rec.status = r.ok ? 'Pass' : 'Fail';
    rec.actual = r.actual;
    if (r.page) {
      await sleep(300);
      const f = `${sid}_${DATE}_${r.slug}.png`;
      await r.page.screenshot({ path: path.join(EVD, f) });
      rec.evidence = f;
    }
  } catch (e) {
    rec.status = 'Fail';
    rec.actual = 'Lỗi khi chạy: ' + e.message.split('\n')[0].slice(0, 220);
  }
  if (rec.status === 'Fail') {
    cur.blocked = sid;
    for (const p of cur.pages ?? []) { try { await p.screenshot({ path: path.join(OUT, `FAIL_${sid}_${cur.pages.indexOf(p)}.png`) }); } catch {} }
  }
  console.log(`  ${rec.status === 'Pass' ? 'PASS ' : 'FAIL '} ${sid} ${action.split('\n')[0]}${rec.status === 'Pass' ? '' : '\n         -> ' + rec.actual}`);
}

// ======================================================================
scenario('E2E-01', {
  name: 'Luồng chuẩn bến → bến có thu hộ, đối soát khớp',
  goal: 'Một đơn đi trọn từ lúc khách đăng ký, đặt đơn trên web đến khi người nhận lấy hàng tại bến nhận, tiền thu hộ được đối soát khớp.',
  stories: 'US-01, 13, 14, 15, 19, 21, 22, 23, 24, 25, 27, 29, 33, 34, 38, 39, 40',
  pre: 'CSDL đã seed (bến HN-01, HCM-01, tuyến HN-HCM, bảng giá). Có một xe sẵn sàng và một tài xế đang hoạt động, thêm qua Danh mục.',
}, async (S) => {
  const { v, d } = await vehicleDriver();
  const kh = await win(), nv = await win(), ql = await win();
  cur.pages = [kh, nv, ql];
  const kPhone = phone();
  const tripCode = `E2E-HN-HCM-${uniq()}`;
  let order, trip;
  cur.data = { vehicle: v.plateNumber, driver: d.fullName, tripCode };

  await step('Khách hàng', 'web-customer', 'Mở #/dang-ky, nhập họ tên, SĐT mới, mật khẩu, nhập lại mật khẩu; bấm Đăng ký', 'Tạo tài khoản và tự đăng nhập; menu hiện tên khách', async () => {
    await kh.goto(`${CUST}/#/dang-ky`);
    await kh.getByLabel('Họ tên').fill('Nguyen Thi Gui');
    await kh.getByLabel(/Số điện thoại/).fill(kPhone);
    await kh.getByLabel('Mật khẩu', { exact: true }).fill(PW);
    await kh.getByLabel('Nhập lại mật khẩu').fill(PW);
    await kh.getByRole('button', { name: 'Đăng ký' }).last().click();
    await kh.waitForFunction(() => !location.hash.startsWith('#/dang-ky'), null, { timeout: 8000 });
    await kh.getByText('Nguyen Thi Gui').first().waitFor({ timeout: 6000 });
    return { ok: true, actual: `Đăng ký xong, chuyển sang ${await kh.evaluate(() => location.hash || '#/')}, hiện tên "Nguyen Thi Gui"`, page: kh, slug: 'dang-ky' };
  });
  await step('Khách hàng', 'web-customer', 'Mở Gửi hàng: bến gửi Bến xe Hà Nội → bến nhận Miền Đông; người nhận Tran Van Nhan; 1 kiện 2 kg; COD 250.000; Hỏa tốc; bấm Tạo đơn', 'Khung cước hiện 81.000 đ (30.000 + 12.000 × 2 = 54.000; × 1,5 = 81.000) + phí COD 10.000 = 91.000 đ; tạo xong hiện mã vận đơn HT…', async () => {
    await kh.goto(`${CUST}/#/dat-hang`);
    await pick(kh, kh, 'Bến gửi', null, 'Ben xe Ha Noi');
    await pick(kh, kh, 'Bến nhận', null, 'Mien Dong');
    await kh.locator('.ant-form-item').filter({ has: kh.locator('label:text-is("Họ tên")') }).nth(1).locator('input').fill('Tran Van Nhan');
    await kh.locator('.ant-form-item').filter({ has: kh.locator('label:text-is("Số điện thoại")') }).nth(1).locator('input').fill('0912345678');
    await kh.getByLabel('Mô tả hàng').fill('Linh kien dien tu');
    await kh.locator('.ant-form-item').filter({ hasText: 'Tổng cân nặng' }).locator('input').fill('2');
    await kh.locator('.ant-form-item').filter({ hasText: 'Thu hộ COD' }).locator('input').fill('250000');
    await sleep(1500);
    const quote = await text(kh.locator('body'));
    await kh.getByRole('button', { name: 'Tạo đơn' }).last().click();
    await kh.getByText(/HT\d{14}/).first().waitFor({ timeout: 8000 });
    const code = (await text(kh.locator('body'))).match(/HT\d{14}/)[0];
    order = (await call('GET', `/orders?search=${code}`, tk.M)).data.items[0];
    cur.data.trackingCode = code;
    return { ok: /91\.000/.test(quote) && order?.status === 'PENDING_RECEIPT', actual: `Khung cước ${/91\.000/.test(quote) ? 'hiện 91.000 đ' : 'không hiện 91.000 đ'}; tạo đơn ${code}, trạng thái ${order?.status}, cước ${order?.shippingFeeVnd}`, page: kh, slug: 'tao-don' };
  });
  await step('Khách hàng', 'web-customer', 'Bấm Xem đơn', 'Chi tiết đơn: "Chờ mang hàng ra bến", thanh hành trình ở chặng Tạo đơn', async () => {
    await kh.getByRole('button', { name: 'Xem đơn' }).click();
    await kh.getByText('Chờ mang hàng ra bến').first().waitFor();
    return { ok: true, actual: 'Hiện "Chờ mang hàng ra bến"', page: kh, slug: 'cho-mang-ra-ben' };
  });
  await step('Nhân viên quầy (bến HN)', 'web-admin', 'Khách mang hàng ra quầy. Quản lý đơn hàng → tìm mã vận đơn → Tiếp nhận; nhập khối lượng thực tế 2,5 kg; Xác nhận tiếp nhận', 'Thông báo cước chính thức; đơn "Đã tiếp nhận" (RECEIVED); cước tính lại theo 2,5 kg', async () => {
    await adminLogin(nv, 'staff@example.com');
    const row = await orderRow(nv, order.trackingCode);
    await row.getByRole('button', { name: 'Tiếp nhận' }).click();
    const dlg = nv.locator('.ant-modal:visible');
    await dlg.locator('input').first().fill('2.5');
    await dlg.getByRole('button', { name: 'Xác nhận tiếp nhận' }).click();
    const msg = await text(nv.locator('.ant-message-notice').first());
    const o = await waitStatus(order.id, 'RECEIVED');
    return { ok: o.status === 'RECEIVED' && o.weightGrams === 2500, actual: `"${msg.trim()}"; đơn ${o.status}, ${o.weightGrams} g, cước ${order.shippingFeeVnd} → ${o.shippingFeeVnd}`, page: nv, slug: 'tiep-nhan' };
  });
  await step('Khách hàng', 'web-customer', 'Tải lại chi tiết đơn', '"Bến gửi đã nhận hàng"; có thông báo mới trên menu', async () => {
    await custStatus(kh, order, 'Bến gửi đã nhận hàng');
    return { ok: true, actual: 'Hiện "Bến gửi đã nhận hàng"', page: kh, slug: 'ben-gui-da-nhan' };
  });
  await step('Quản lý', 'web-admin', `Chuyến xe → Tạo chuyến: tuyến HN-HCM, mã ${tripCode}, xe ${v.plateNumber}, tài xế ${d.fullName}, giờ khởi hành/đến dự kiến; bấm Tạo`, 'Chuyến mới "Đã lên kế hoạch" (PLANNED) trong danh sách, đúng tuyến, xe, tài xế', async () => {
    await adminLogin(ql, 'manager@example.com');
    await menu(ql, 'Chuyến xe');
    await ql.getByRole('button', { name: 'Tạo chuyến' }).click();
    const dlg = ql.locator('.ant-modal:visible');
    await pick(ql, dlg, 'Tuyến', 'HN-HCM', 'HN-HCM:');
    await dlg.getByLabel('Mã chuyến').fill(tripCode);
    await pick(ql, dlg, 'Xe', v.plateNumber.slice(0, 6), v.plateNumber);
    await pick(ql, dlg, 'Tài xế', d.fullName, d.fullName);
    const fmt = (dt) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
    for (const [label, h] of [['Khởi hành dự kiến', 2], ['Đến dự kiến', 32]]) {
      const inp = dlg.getByLabel(label);
      await inp.click();
      await inp.fill(fmt(new Date(Date.now() + h * 3600e3)));
      await inp.press('Enter');
      await sleep(300);
    }
    await dlg.getByRole('button', { name: 'Tạo' }).click();
    await dlg.waitFor({ state: 'hidden', timeout: 8000 });
    trip = await findTrip(tripCode);
    const row = await tripRow(ql, tripCode);
    return { ok: trip?.status === 'PLANNED' && trip.vehicleId === v.id && trip.driverId === d.id && (await text(row)).includes('Đã lên kế hoạch'), actual: `Chuyến ${tripCode} ${trip?.status}, xe ${v.plateNumber}, tài xế ${d.fullName}`, page: ql, slug: 'tao-chuyen' };
  });
  await step('Quản lý', 'web-admin', 'Mở phiếu kê của chuyến → chọn đơn vừa tiếp nhận trong ô "Chọn đơn đã tiếp nhận, cùng tuyến" → Thêm', 'Phiếu kê có 1 kiện "Chờ xếp"; đơn chuyển WAITING_FOR_DISPATCH', async () => {
    const drw = await openManifest(ql, tripCode);
    await drw.locator('.ant-select-selector').first().click();
    await ql.keyboard.type(order.trackingCode);
    await ql.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: order.trackingCode }).first().click();
    await drw.getByRole('button', { name: /Thêm vào/ }).click();
    await drw.getByText('Chờ xếp').first().waitFor();
    const o = await waitStatus(order.id, 'WAITING_FOR_DISPATCH');
    return { ok: o.status === 'WAITING_FOR_DISPATCH', actual: `Phiếu kê có kiện "Chờ xếp"; đơn ${o.status}`, page: ql, slug: 'gan-don-phieu-ke' };
  });
  await step('Khách hàng', 'web-customer', 'Tải lại chi tiết đơn', '"Chờ xuất bến"', async () => {
    await custStatus(kh, order, 'Chờ xuất bến');
    return { ok: true, actual: 'Hiện "Chờ xuất bến"', page: kh, slug: 'cho-xuat-ben' };
  });
  await step('Quản lý', 'web-admin', 'Đóng phiếu kê; ở dòng chuyến bấm "Bắt đầu xếp hàng" → Đồng ý', 'Chuyến "Đang xếp hàng" (BOARDING); nút kế tiếp là "Xuất bến"', async () => {
    await closeDrawer(ql);
    await tripNext(ql, tripCode, 'Bắt đầu xếp hàng');
    const t = await getTrip(trip.id);
    return { ok: t.status === 'BOARDING', actual: `Chuyến ${t.status}`, page: ql, slug: 'bat-dau-xep-hang' };
  });
  await step('Quản lý', 'web-admin', 'Thử bấm "Xuất bến" khi chưa xếp kiện nào', 'Bị từ chối: phiếu kê chưa xếp đủ (MANIFEST_NOT_READY); chuyến vẫn BOARDING', async () => {
    const row = await tripRow(ql, tripCode);
    await ql.locator('.ant-message-notice').first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await row.getByRole('button', { name: 'Xuất bến' }).click();
    await ql.locator('.ant-popover:visible').getByRole('button', { name: 'Đồng ý' }).click();
    const em = ql.locator('.ant-message-error').last();
    await em.waitFor({ state: 'visible' });
    const err = await text(em);
    await sleep(400);
    const t = await getTrip(trip.id);
    return { ok: t.status === 'BOARDING', actual: `Thông báo "${err.trim()}"; chuyến ${t.status}`, page: ql, slug: 'xuat-ben-khi-chua-xep' };
  });
  await step('Nhân viên quầy (bến HN)', 'web-admin', 'Chuyến xe → mở phiếu kê → bấm "Xếp lên xe" ở kiện', 'Kiện "Đã xếp", tiến độ Đã xếp 1/1', async () => {
    const drw = await openManifest(nv, tripCode);
    await drw.getByRole('button', { name: 'Xếp lên xe' }).first().click();
    await drw.getByText('Đã xếp', { exact: true }).first().waitFor();
    await sleep(500);
    const t = await text(drw);
    return { ok: /(?<![\/\d])1\/1(?![\/\d])/.test(t), actual: `Tiến độ ${(t.match(/(?<![\/\d])\d+\/\d+(?![\/\d])/) ?? ['?'])[0]}, kiện "Đã xếp"`, page: nv, slug: 'xep-kien' };
  });
  await step('Quản lý', 'web-admin', 'Bấm "Xuất bến" → Đồng ý', 'Chuyến "Đã xuất bến" (DISPATCHED); theo US-24 đơn chỉ sang "Đang vận chuyển" khi xe bắt đầu chạy, nên đơn vẫn WAITING_FOR_DISPATCH', async () => {
    await tripNext(ql, tripCode, 'Xuất bến');
    const t = await getTrip(trip.id);
    const o = await getOrder(order.id);
    return { ok: t.status === 'DISPATCHED' && o.status === 'WAITING_FOR_DISPATCH', actual: `Chuyến ${t.status}; đơn ${o.status}`, page: ql, slug: 'xuat-ben' };
  });
  await step('Quản lý', 'web-admin', 'Xe lăn bánh: bấm "Bắt đầu chạy" → Đồng ý', 'Chuyến "Đang chạy" (IN_TRANSIT), ghi giờ xuất bến thực tế; đơn IN_TRANSIT', async () => {
    await tripNext(ql, tripCode, 'Bắt đầu chạy');
    const o = await waitStatus(order.id, 'IN_TRANSIT');
    const t = await getTrip(trip.id);
    return { ok: o.status === 'IN_TRANSIT' && !!t.actualDepartureAt, actual: `Chuyến ${t.status}, xuất bến thực tế ${t.actualDepartureAt}; đơn ${o.status}`, page: ql, slug: 'bat-dau-chay' };
  });
  await step('Khách hàng', 'web-customer', 'Tải lại chi tiết đơn', '"Đang vận chuyển"; hành trình ở chặng Vận chuyển', async () => {
    await custStatus(kh, order, 'Đang vận chuyển');
    return { ok: true, actual: 'Hiện "Đang vận chuyển"', page: kh, slug: 'dang-van-chuyen' };
  });
  await step('Quản lý', 'web-admin', 'Xe tới bến HCM: bấm "Xác nhận đến bến" → Đồng ý', 'Chuyến "Đã đến bến" (ARRIVED)', async () => {
    await tripNext(ql, tripCode, 'Xác nhận đến bến');
    const t = await getTrip(trip.id);
    return { ok: t.status === 'ARRIVED', actual: `Chuyến ${t.status}`, page: ql, slug: 'den-ben' };
  });
  await step('Nhân viên quầy (bến HCM)', 'web-admin', 'Mở phiếu kê → bấm "Dỡ xuống" ở kiện', 'Kiện "Đã dỡ"; đơn AT_DESTINATION', async () => {
    await closeDrawer(nv);
    const drw = await openManifest(nv, tripCode);
    await drw.getByRole('button', { name: 'Dỡ xuống' }).first().click();
    await drw.getByText('Đã dỡ', { exact: true }).first().waitFor();
    const o = await waitStatus(order.id, 'AT_DESTINATION');
    return { ok: o.status === 'AT_DESTINATION', actual: `Kiện "Đã dỡ"; đơn ${o.status}`, page: nv, slug: 'do-kien' };
  });
  await step('Khách hàng', 'web-customer', 'Tải lại chi tiết đơn', '"Đã đến bến nhận"', async () => {
    await custStatus(kh, order, 'Đã đến bến nhận');
    return { ok: true, actual: 'Hiện "Đã đến bến nhận"', page: kh, slug: 'da-den-ben-nhan' };
  });
  await step('Nhân viên quầy (bến HCM)', 'web-admin', 'Người nhận tới quầy. Quản lý đơn hàng → tìm đơn → Trả hàng → Bắt đầu trả hàng; nhập tên người nhận, COD 250.000 → Xác nhận đã trả hàng', 'Hộp thoại 2 bước, không có OTP; đơn DELIVERED; sinh giao dịch COD 250.000 "Chờ đối soát"', async () => {
    await closeDrawer(nv);
    const row = await orderRow(nv, order.trackingCode);
    await row.getByRole('button', { name: 'Trả hàng' }).click();
    const dlg = nv.locator('.ant-modal:visible');
    await dlg.getByRole('button', { name: 'Bắt đầu trả hàng' }).click();
    await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).waitFor();
    await dlg.locator('input').nth(0).fill('Tran Van Nhan');
    await dlg.locator('input').nth(1).fill('250000');
    const dt = await text(dlg);
    await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).click();
    const o = await waitStatus(order.id, 'DELIVERED');
    const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, tk.M)).data.items ?? [];
    return { ok: o.status === 'DELIVERED' && !/OTP/i.test(dt) && tx.length === 1 && tx[0].amountVnd === 250000, actual: `Đơn ${o.status}; ${/OTP/i.test(dt) ? 'có' : 'không có'} chữ OTP; giao dịch COD ${tx.map((x) => `${x.amountVnd} ${x.status}`).join(', ')}`, page: nv, slug: 'tra-hang' };
  });
  await step('Khách hàng', 'web-customer', 'Tải lại chi tiết đơn; mở Thông báo', '"Người nhận đã lấy hàng", hành trình đủ 5 chặng; có thông báo về đơn', async () => {
    await custStatus(kh, order, 'Người nhận đã lấy hàng');
    await kh.goto(`${CUST}/#/thong-bao`);
    await kh.getByText(order.trackingCode).first().waitFor();
    const t = await text(kh.locator('body'));
    const cnt = t.split(order.trackingCode).length - 1;
    await custStatus(kh, order, 'Người nhận đã lấy hàng');
    return { ok: cnt >= 2, actual: `Hiện "Người nhận đã lấy hàng"; trang Thông báo có ${cnt} thông báo nhắc mã ${order.trackingCode}`, page: kh, slug: 'nguoi-nhan-da-lay' };
  });
  await step('Quản lý', 'web-admin', 'Tiền thu hộ (COD) → Đối soát theo chuyến → chọn chuyến; nhập số tiền đếm được 250.000 → Đối soát', '"Đối soát khớp"; giao dịch chuyển "Đã đối soát"', async () => {
    await menu(ql, 'Tiền thu hộ');
    await ql.getByRole('tab', { name: 'Đối soát theo chuyến' }).click();
    await ql.locator('.ant-tabs-tabpane-active .ant-select-selector').first().click();
    await ql.keyboard.type(tripCode);
    await ql.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: tripCode }).first().click();
    await ql.getByText(order.trackingCode).first().waitFor();
    await ql.getByLabel('Số tiền đếm được (đ)').fill('250000');
    await ql.getByRole('button', { name: 'Đối soát' }).click();
    await ql.getByText(/Khớp: các giao dịch/).first().waitFor();
    const rec = (await call('GET', `/cod/reconciliations?tripId=${trip.id}`, tk.M)).data.items?.[0];
    return { ok: rec?.status === 'MATCHED', actual: `Phiếu đối soát ${rec?.status}, chênh lệch ${rec?.differenceVnd}`, page: ql, slug: 'doi-soat-khop' };
  });
  await step('Quản lý', 'web-admin', 'Chuyến xe → bấm "Hoàn thành chuyến" → Đồng ý', 'Chuyến "Hoàn thành" (COMPLETED); xe trở lại "Sẵn sàng"', async () => {
    await tripNext(ql, tripCode, 'Hoàn thành chuyến');
    const t = await getTrip(trip.id);
    const veh = (await call('GET', `/vehicles/${v.id}`, tk.M)).data;
    return { ok: t.status === 'COMPLETED' && veh.status === 'AVAILABLE', actual: `Chuyến ${t.status}; xe ${veh.status}`, page: ql, slug: 'hoan-thanh-chuyen' };
  });
  await step('Người bất kỳ (không đăng nhập)', 'web-customer', 'Trang chủ → nhập mã vận đơn → Tra cứu', '"Người nhận đã lấy hàng"; tên người nhận bị che; không lộ SĐT', async () => {
    const pub = await win();
    await pub.goto(CUST);
    await pub.locator('input').first().fill(order.trackingCode);
    await pub.locator('input').first().press('Enter');
    await pub.getByText('Người nhận đã lấy hàng').first().waitFor();
    const t = await text(pub.locator('body'));
    return { ok: !t.includes('Tran Van Nhan') && !t.includes('0912345678'), actual: `Hiện "Người nhận đã lấy hàng"; tên người nhận ${t.includes('Tran Van Nhan') ? 'không che' : 'đã che'}; ${t.includes('0912345678') ? 'lộ' : 'không lộ'} SĐT`, page: pub, slug: 'tra-cuu-cong-khai' };
  });
});

// ======================================================================
scenario('E2E-02', {
  name: 'Người nhận không đến lấy → cho trả lại → hoàn hàng về bến gửi',
  goal: 'Trả hàng không thành công hai lần; quản lý cho trả lại lần đầu, lần sau quyết định hoàn hàng; đơn kết thúc ở "Đã hoàn", không phát sinh tiền thu hộ.',
  stories: 'US-29, 30, 31, 32, 39',
  pre: 'Đơn COD 300.000 đã đến bến nhận (AT_DESTINATION), đi qua các bước như E2E-01 S04–S15 (script tạo sẵn).',
}, async () => {
  const kPhone = phone();
  await call('POST', '/auth/register', null, { fullName: 'Le Thi Khach', phone: kPhone, password: PW });
  const K = (await login(kPhone)).accessToken;
  const order = await apiOrder(K, kPhone, { codAmountVnd: 300000 });
  const trip = await apiTrip();
  await apiToStage([order], trip, 'AT_DESTINATION');
  cur.data = { trackingCode: order.trackingCode, tripCode: trip.code };
  const kh = await win(), nv = await win(), ql = await win();
  cur.pages = [kh, nv, ql];
  await custLogin(kh, kPhone);

  await step('Nhân viên quầy (bến HCM)', 'web-admin', 'Tìm đơn → Trả hàng → Bắt đầu trả hàng → bấm "Người nhận không nhận được hàng?" → chọn "Người nhận không đến lấy / không liên lạc được" → Ghi nhận không trả được', 'Đơn "Trả hàng thất bại" (DELIVERY_FAILED); nhân viên không thấy nút Cho trả lại / Hoàn hàng', async () => {
    await adminLogin(nv, 'staff@example.com');
    const row = await orderRow(nv, order.trackingCode);
    await row.getByRole('button', { name: 'Trả hàng' }).click();
    const dlg = nv.locator('.ant-modal:visible');
    await dlg.getByRole('button', { name: 'Bắt đầu trả hàng' }).click();
    await dlg.getByRole('button', { name: 'Người nhận không nhận được hàng?' }).click();
    await dlg.getByText('Người nhận không đến lấy').click();
    await dlg.getByRole('button', { name: 'Ghi nhận không trả được' }).click();
    const o = await waitStatus(order.id, 'DELIVERY_FAILED');
    const row2 = await orderRow(nv, order.trackingCode);
    await sleep(500);
    const t = await text(row2);
    return { ok: o.status === 'DELIVERY_FAILED' && !/Cho trả lại|Hoàn hàng/.test(t), actual: `Đơn ${o.status}; dòng đơn của nhân viên ${/Cho trả lại|Hoàn hàng/.test(t) ? 'có' : 'không có'} nút Cho trả lại/Hoàn hàng`, page: nv, slug: 'tra-hang-that-bai' };
  });
  await step('Khách hàng', 'web-customer', 'Mở chi tiết đơn', '"Chưa trả được hàng"', async () => {
    await custStatus(kh, order, 'Chưa trả được hàng');
    return { ok: true, actual: 'Hiện "Chưa trả được hàng"', page: kh, slug: 'chua-tra-duoc' };
  });
  await step('Quản lý', 'web-admin', 'Tìm đơn → bấm "Cho trả lại" → ghi chú "Da goi lai nguoi nhan, hen chieu nay" → Cho trả lại', 'Đơn về "Đang trả tại quầy" (OUT_FOR_DELIVERY)', async () => {
    await adminLogin(ql, 'manager@example.com');
    const row = await orderRow(ql, order.trackingCode);
    await row.getByRole('button', { name: 'Cho trả lại' }).click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.locator('input, textarea').first().fill('Da goi lai nguoi nhan, hen chieu nay');
    await dlg.getByRole('button', { name: 'Cho trả lại' }).click();
    const o = await waitStatus(order.id, 'OUT_FOR_DELIVERY');
    return { ok: o.status === 'OUT_FOR_DELIVERY', actual: `Đơn ${o.status}`, page: ql, slug: 'cho-tra-lai' };
  });
  await step('Nhân viên quầy (bến HCM)', 'web-admin', 'Hết giờ hẹn người nhận vẫn không đến. Trả hàng → "Người nhận không nhận được hàng?" → "Người nhận từ chối nhận hàng" → Ghi nhận không trả được', 'Đơn lại DELIVERY_FAILED', async () => {
    const row = await orderRow(nv, order.trackingCode);
    await row.getByRole('button', { name: 'Trả hàng' }).click();
    const dlg = nv.locator('.ant-modal:visible');
    await dlg.getByRole('button', { name: 'Người nhận không nhận được hàng?' }).click();
    await dlg.getByText('Người nhận từ chối nhận hàng').click();
    await dlg.getByRole('button', { name: 'Ghi nhận không trả được' }).click();
    const o = await waitStatus(order.id, 'DELIVERY_FAILED');
    return { ok: o.status === 'DELIVERY_FAILED', actual: `Đơn ${o.status}`, page: nv, slug: 'that-bai-lan-2' };
  });
  await step('Quản lý', 'web-admin', 'Tìm đơn → "Hoàn hàng" → lý do "Nguoi nhan tu choi" → Hoàn hàng', 'Đơn "Đang hoàn" (RETURNING)', async () => {
    const row = await orderRow(ql, order.trackingCode);
    await row.getByRole('button', { name: 'Hoàn hàng' }).click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.locator('input, textarea').first().fill('Nguoi nhan tu choi nhan hang');
    await dlg.getByRole('button', { name: 'Hoàn hàng' }).click();
    const o = await waitStatus(order.id, 'RETURNING');
    return { ok: o.status === 'RETURNING', actual: `Đơn ${o.status}`, page: ql, slug: 'hoan-hang' };
  });
  await step('Khách hàng', 'web-customer', 'Mở chi tiết đơn', '"Đang hoàn về bến gửi"', async () => {
    await custStatus(kh, order, 'Đang hoàn về bến gửi');
    return { ok: true, actual: 'Hiện "Đang hoàn về bến gửi"', page: kh, slug: 'dang-hoan' };
  });
  await step('Quản lý', 'web-admin', 'Hàng về bến gửi, người gửi nhận lại. Tìm đơn → "Đã hoàn về" → ghi chú xác nhận → Xác nhận', 'Đơn "Đã hoàn" (RETURNED); không có giao dịch COD nào của đơn', async () => {
    const row = await orderRow(ql, order.trackingCode);
    await row.getByRole('button', { name: 'Đã hoàn về' }).click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.locator('input, textarea').first().fill('Nguoi gui da nhan lai hang tai ben HN-01');
    await dlg.getByRole('button', { name: 'Xác nhận' }).click();
    const o = await waitStatus(order.id, 'RETURNED');
    const tx = ((await call('GET', `/cod/transactions?tripId=${trip.id}`, tk.M)).data.items ?? []).filter((x) => x.orderId === order.id);
    return { ok: o.status === 'RETURNED' && tx.length === 0, actual: `Đơn ${o.status}; ${tx.length} giao dịch COD`, page: ql, slug: 'da-hoan-ve' };
  });
  await step('Khách hàng', 'web-customer', 'Mở chi tiết đơn', '"Đã hoàn về bến gửi"; dòng thời gian có 2 lần không trả được, cho trả lại, hoàn hàng', async () => {
    await custStatus(kh, order, 'Đã hoàn về bến gửi');
    const ev = (await call('GET', `/orders/${order.id}/tracking`, K)).data.events ?? [];
    return { ok: ev.length >= 8, actual: `Hiện "Đã hoàn về bến gửi"; ${ev.length} mốc trong lịch sử đơn`, page: kh, slug: 'da-hoan' };
  });
});

// ======================================================================
scenario('E2E-03', {
  name: 'Sự cố hàng hư hỏng khi đang chạy → xử lý → tiếp tục giao',
  goal: 'Quản lý báo sự cố cho một đơn trên chuyến đang chạy; đơn bị tạm giữ, khách thấy trạng thái; xử lý xong đơn tiếp tục và người nhận lấy được hàng.',
  stories: 'US-35, 36, 37, 25, 27, 29, 39',
  pre: 'Chuyến có 2 đơn đang chạy (IN_TRANSIT), không thu hộ (script tạo sẵn như E2E-01 S04–S13).',
}, async () => {
  const kPhone = phone();
  await call('POST', '/auth/register', null, { fullName: 'Le Thi Khach', phone: kPhone, password: PW });
  const K = (await login(kPhone)).accessToken;
  const o1 = await apiOrder(K, kPhone), o2 = await apiOrder(K, kPhone);
  const trip = await apiTrip();
  await apiToStage([o1, o2], trip, 'IN_TRANSIT');
  cur.data = { trackingCode: `${o1.trackingCode} (sự cố), ${o2.trackingCode}`, tripCode: trip.code };
  const kh = await win(), nv = await win(), ql = await win();
  cur.pages = [kh, nv, ql];
  await custLogin(kh, kPhone);
  let inc;

  await step('Quản lý', 'web-admin', `Sự cố → Báo sự cố: loại "Hàng hư hỏng", mức độ mặc định, chuyến ${trip.code}, đơn ${o1.trackingCode}, mô tả "Thung hang bi bep do xe phanh gap" → Báo sự cố`, 'Thông báo đơn chuyển "Tạm giữ do sự cố"; sự cố "Mới báo" đầu bảng; đơn INCIDENT_HOLD, đơn kia vẫn IN_TRANSIT', async () => {
    await adminLogin(ql, 'manager@example.com');
    await menu(ql, 'Sự cố');
    await ql.getByRole('button', { name: 'Báo sự cố' }).click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.locator('.ant-form-item').filter({ has: ql.locator('label:text-is("Loại sự cố")') }).locator('.ant-select-selector').click();
    await ql.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: 'Hàng hư hỏng' }).click();
    await pick(ql, dlg, 'Chuyến xe', trip.code);
    await pick(ql, dlg, 'Đơn liên quan', o1.trackingCode);
    await dlg.locator('textarea').fill('Thung hang bi bep do xe phanh gap');
    await dlg.getByRole('button', { name: 'Báo sự cố' }).click();
    const msg = await text(ql.locator('.ant-message-notice').first());
    const a = await waitStatus(o1.id, 'INCIDENT_HOLD'), b = await getOrder(o2.id);
    inc = (await call('GET', `/incidents?pageSize=50`, tk.M)).data.items?.find((x) => x.orderId === o1.id);
    await ql.locator('.ant-table-tbody tr.ant-table-row').first().waitFor();
    await sleep(600);
    return { ok: a.status === 'INCIDENT_HOLD' && b.status === 'IN_TRANSIT' && inc?.status === 'OPEN', actual: `"${msg.trim()}"; đơn sự cố ${a.status}, đơn còn lại ${b.status}; sự cố ${inc?.status}`, page: ql, slug: 'bao-su-co' };
  });
  await step('Hệ thống', 'API', 'Kiểm tra thông báo của quản lý (GET /notifications; web quản trị chưa có màn hình thông báo)', 'Có thông báo "Có sự cố vận hành mới" gắn với sự cố vừa báo', async () => {
    const list = (await call('GET', '/notifications?pageSize=20', tk.M)).data.items ?? [];
    const hit = list.find((x) => x.resourceId === inc?.id);
    return { ok: !!hit && hit.title === 'Có sự cố vận hành mới', actual: hit ? `Thông báo "${hit.title}", nội dung "${hit.body}", gắn với sự cố vừa báo` : 'Không có thông báo' };
  });
  await step('Khách hàng', 'web-customer', `Mở chi tiết đơn ${o1.trackingCode}`, '"Tạm giữ để kiểm tra"', async () => {
    await custStatus(kh, o1, 'Tạm giữ để kiểm tra');
    return { ok: true, actual: 'Hiện "Tạm giữ để kiểm tra"', page: kh, slug: 'tam-giu' };
  });
  await step('Quản lý', 'web-admin', 'Bấm vào sự cố → Trạng thái mới "Đang xử lý" → Lưu', 'Sự cố "Đang xử lý"; đơn vẫn tạm giữ', async () => {
    const row = ql.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: trip.code }).first();
    await row.locator('button.ant-btn-link').first().click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.getByText('Đang xử lý', { exact: true }).click();
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await dlg.waitFor({ state: 'hidden' });
    const i = (await call('GET', `/incidents/${inc.id}`, tk.M)).data;
    await sleep(600);
    return { ok: i.status === 'IN_PROGRESS' && (await getOrder(o1.id)).status === 'INCIDENT_HOLD', actual: `Sự cố ${i.status}`, page: ql, slug: 'dang-xu-ly' };
  });
  await step('Quản lý', 'web-admin', 'Thử lưu "Đã xử lý" mà không ghi cách xử lý', 'Báo "Ghi cách đã xử lý"; sự cố không đổi', async () => {
    const row = ql.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: trip.code }).first();
    await row.locator('button.ant-btn-link').first().click();
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.getByText('Đã xử lý', { exact: true }).click();
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await sleep(600);
    const err = (await dlg.locator('.ant-form-item-explain-error').allInnerTexts()).join('; ');
    const i = (await call('GET', `/incidents/${inc.id}`, tk.M)).data;
    return { ok: /xử lý/i.test(err) && i.status === 'IN_PROGRESS', actual: `Lỗi "${err}"; sự cố ${i.status}`, page: ql, slug: 'thieu-cach-xu-ly' };
  });
  await step('Quản lý', 'web-admin', 'Nhập cách xử lý "Dong goi lai, hang con dung duoc", chọn "Tiếp tục vận chuyển" → Lưu', 'Sự cố "Đã xử lý"; đơn trở lại IN_TRANSIT (trạng thái trước sự cố)', async () => {
    const dlg = ql.locator('.ant-modal:visible');
    await dlg.locator('textarea').fill('Dong goi lai, hang con dung duoc');
    await dlg.getByText('Tiếp tục vận chuyển').click();
    await dlg.getByRole('button', { name: 'Lưu' }).click();
    await dlg.waitFor({ state: 'hidden' });
    const i = (await call('GET', `/incidents/${inc.id}`, tk.M)).data;
    const o = await waitStatus(o1.id, 'IN_TRANSIT');
    await sleep(600);
    return { ok: i.status === 'RESOLVED' && o.status === 'IN_TRANSIT', actual: `Sự cố ${i.status}; đơn ${o.status}`, page: ql, slug: 'da-xu-ly' };
  });
  await step('Quản lý', 'web-admin', 'Chuyến xe → "Xác nhận đến bến" → Đồng ý', 'Chuyến ARRIVED', async () => {
    await tripNext(ql, trip.code, 'Xác nhận đến bến');
    const t = await getTrip(trip.id);
    return { ok: t.status === 'ARRIVED', actual: `Chuyến ${t.status}`, page: ql, slug: 'den-ben' };
  });
  await step('Nhân viên quầy (bến HCM)', 'web-admin', 'Mở phiếu kê → "Dỡ xuống" cả 2 kiện', 'Đã dỡ 2/2; cả 2 đơn AT_DESTINATION', async () => {
    await adminLogin(nv, 'staff@example.com');
    const drw = await openManifest(nv, trip.code);
    for (let i = 0; i < 2; i++) { await drw.getByRole('button', { name: 'Dỡ xuống' }).first().click(); await sleep(1200); }
    const t = await text(drw);
    const a = await waitStatus(o1.id, 'AT_DESTINATION'), b = await waitStatus(o2.id, 'AT_DESTINATION');
    return { ok: a.status === 'AT_DESTINATION' && b.status === 'AT_DESTINATION', actual: `Tiến độ dỡ ${(t.match(/(?<![\/\d])\d+\/\d+(?![\/\d])/g) ?? []).join(', ')}; đơn ${a.status}, ${b.status}`, page: nv, slug: 'do-2-kien' };
  });
  await step('Nhân viên quầy (bến HCM)', 'web-admin', `Trả hàng đơn ${o1.trackingCode}: Bắt đầu trả hàng → tên người nhận → Xác nhận đã trả hàng`, 'Đơn DELIVERED', async () => {
    await closeDrawer(nv);
    const row = await orderRow(nv, o1.trackingCode);
    await row.getByRole('button', { name: 'Trả hàng' }).click();
    const dlg = nv.locator('.ant-modal:visible');
    await dlg.getByRole('button', { name: 'Bắt đầu trả hàng' }).click();
    await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).waitFor();
    await dlg.locator('input').nth(0).fill('Tran Van Nhan');
    await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).click();
    const o = await waitStatus(o1.id, 'DELIVERED');
    return { ok: o.status === 'DELIVERED', actual: `Đơn ${o.status}`, page: nv, slug: 'tra-hang' };
  });
  await step('Khách hàng', 'web-customer', `Mở chi tiết đơn ${o1.trackingCode}`, '"Người nhận đã lấy hàng"; dòng thời gian có mốc tạm giữ và tiếp tục', async () => {
    await custStatus(kh, o1, 'Người nhận đã lấy hàng');
    const ev = (await call('GET', `/orders/${o1.id}/tracking`, K)).data.events ?? [];
    const has = ev.some((e) => e.toStatus === 'INCIDENT_HOLD' || e.status === 'INCIDENT_HOLD');
    return { ok: has, actual: `Hiện "Người nhận đã lấy hàng"; lịch sử ${has ? 'có' : 'không có'} mốc INCIDENT_HOLD (${ev.length} mốc)`, page: kh, slug: 'da-lay-hang' };
  });
});

// ======================================================================
scenario('E2E-04', {
  name: 'Đối soát tiền thu hộ bị lệch và phân quyền theo vai trò',
  goal: 'Chuyến có 2 đơn thu hộ đã giao; quản lý đếm tiền thiếu, hệ thống bắt ghi lý do và lập phiếu lệch chờ xem xét. Nhân viên quầy không xem được tiền thu hộ, khách không vào được web quản trị.',
  stories: 'US-33, 34, 06, 04',
  pre: 'Chuyến đã đến bến với 2 đơn đã giao: COD 300.000 và 200.000 (script tạo sẵn như E2E-01 S04–S17).',
}, async () => {
  const kPhone = phone();
  await call('POST', '/auth/register', null, { fullName: 'Le Thi Khach', phone: kPhone, password: PW });
  const K = (await login(kPhone)).accessToken;
  const o1 = await apiOrder(K, kPhone, { codAmountVnd: 300000 }), o2 = await apiOrder(K, kPhone, { codAmountVnd: 200000 });
  const trip = await apiTrip();
  await apiToStage([o1, o2], trip, 'DELIVERED');
  cur.data = { trackingCode: `${o1.trackingCode}, ${o2.trackingCode}`, tripCode: trip.code };
  const kh = await win(), nv = await win(), ql = await win();
  cur.pages = [kh, nv, ql];

  await step('Quản lý', 'web-admin', 'Tiền thu hộ (COD) → tab Giao dịch, lọc theo chuyến', '2 giao dịch 300.000 và 200.000, trạng thái "Chờ đối soát"', async () => {
    await adminLogin(ql, 'manager@example.com');
    await menu(ql, 'Tiền thu hộ');
    await ql.getByText(o1.trackingCode).first().waitFor({ timeout: 8000 });
    await sleep(500);
    const t = await text(ql.locator('.ant-layout-content'));
    const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, tk.M)).data.items ?? [];
    return { ok: t.includes(o2.trackingCode) && tx.length === 2 && tx.every((x) => x.status === 'PENDING_REMITTANCE'), actual: `Bảng có ${o1.trackingCode}, ${o2.trackingCode}; ${tx.map((x) => `${x.amountVnd} ${x.status}`).join(', ')}`, page: ql, slug: 'giao-dich-cod' };
  });
  await step('Quản lý', 'web-admin', 'Tab Đối soát theo chuyến → chọn chuyến → nhập số tiền đếm được 480.000, để trống ghi chú → Đối soát', 'Tổng dự kiến 500.000 đ; báo phải ghi lý do khi lệch; chưa có phiếu', async () => {
    await ql.getByRole('tab', { name: 'Đối soát theo chuyến' }).click();
    await ql.locator('.ant-tabs-tabpane-active .ant-select-selector').first().click();
    await ql.keyboard.type(trip.code);
    await ql.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: trip.code }).first().click();
    await ql.getByText(o2.trackingCode).first().waitFor();
    await ql.getByLabel('Số tiền đếm được (đ)').fill('480000');
    await ql.getByRole('button', { name: 'Đối soát' }).click();
    await sleep(800);
    const err = (await ql.locator('.ant-form-item-explain-error').allInnerTexts()).join('; ');
    const t = await text(ql.locator('.ant-tabs-tabpane-active'));
    const recs = (await call('GET', `/cod/reconciliations?tripId=${trip.id}`, tk.M)).data.total;
    return { ok: /500\.000/.test(t) && /lệch/i.test(err) && recs === 0, actual: `Tổng dự kiến ${/500\.000/.test(t) ? '500.000 đ' : '?'}; lỗi "${err}"; ${recs} phiếu`, page: ql, slug: 'lech-chua-ghi-ly-do' };
  });
  await step('Quản lý', 'web-admin', 'Ghi chú "Thieu 20.000, tai xe tra lai tien thoi cho khach" → Đối soát', 'Cảnh báo "Lệch: phiếu chờ quản lý xem xét"; phiếu MISMATCH_PENDING_REVIEW, chênh lệch −20.000; giao dịch vẫn "Chờ đối soát"', async () => {
    await ql.getByLabel('Ghi chú').fill('Thieu 20.000, tai xe tra lai tien thoi cho khach');
    await ql.getByRole('button', { name: 'Đối soát' }).click();
    await ql.getByText(/Lệch: phiếu chờ/).first().waitFor();
    const rec = (await call('GET', `/cod/reconciliations?tripId=${trip.id}`, tk.M)).data.items?.[0];
    const tx = (await call('GET', `/cod/transactions?tripId=${trip.id}`, tk.M)).data.items ?? [];
    return { ok: rec?.status === 'MISMATCH_PENDING_REVIEW' && rec.differenceVnd === -20000 && tx.every((x) => x.status === 'PENDING_REMITTANCE'), actual: `Phiếu ${rec?.status}, chênh lệch ${rec?.differenceVnd}; giao dịch ${[...new Set(tx.map((x) => x.status))].join(', ')}`, page: ql, slug: 'phieu-lech' };
  });
  await step('Quản lý', 'web-admin', 'Kéo xuống bảng "Lịch sử đối soát của chuyến" ngay dưới form', 'Có phiếu của chuyến, nhãn "Lệch – chờ xem xét", ghi chú vừa nhập', async () => {
    const h = ql.getByText(/Lịch sử đối soát/).first();
    await h.scrollIntoViewIfNeeded();
    await ql.locator('.ant-tabs-tabpane-active').getByText('Lệch – chờ xem xét').first().waitFor();
    await sleep(500);
    const t = await text(ql.locator('.ant-tabs-tabpane-active'));
    return { ok: t.includes(trip.code) || t.includes('Thieu 20.000'), actual: `Lịch sử có phiếu "Lệch – chờ xem xét"${t.includes('Thieu 20.000') ? ', kèm ghi chú' : ''}`, page: ql, slug: 'lich-su-doi-soat' };
  });
  await step('Nhân viên quầy', 'web-admin', 'Đăng nhập nhân viên, xem menu; gọi thử GET /cod/transactions bằng token nhân viên', 'Menu không có Tiền thu hộ (COD), Sự cố; API trả 403', async () => {
    await adminLogin(nv, 'staff@example.com');
    const m = await text(nv.locator('.ant-menu').first());
    const r = await call('GET', `/cod/transactions?tripId=${trip.id}`, tk.S);
    return { ok: !/COD|Sự cố/.test(m) && r.status === 403, actual: `Menu: ${m.replace(/\n+/g, ', ')}; API ${r.status} ${r.data?.code ?? ''}`, page: nv, slug: 'nhan-vien-khong-co-cod' };
  });
  await step('Khách hàng', 'web-admin', 'Đăng nhập web quản trị bằng tài khoản khách', 'Bị từ chối, vẫn ở trang đăng nhập', async () => {
    await kh.goto(ADMIN);
    await kh.getByLabel('Email hoặc số điện thoại').fill(kPhone);
    await kh.getByLabel('Mật khẩu').fill(PW);
    await kh.getByRole('button', { name: /Đăng nhập/ }).click();
    await sleep(1500);
    const inside = await kh.locator('.ant-layout-sider').count();
    const msg = (await kh.locator('.ant-message-notice, .ant-alert').allInnerTexts()).join(' ').trim();
    return { ok: inside === 0, actual: `${inside ? 'Vào được' : 'Không vào được'}; thông báo "${msg}"`, page: kh, slug: 'khach-vao-quan-tri' };
  });
});

// ---------- chạy ----------
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const out = [];
for (const s of scenarios) {
  if (only && !only.test(s.id)) continue;
  cur = { id: s.id, steps: [], data: {} };
  console.log(`${s.id} ${s.name}`);
  const t0 = new Date();
  try { await s.body(); } catch (e) { cur.steps.push({ id: `${s.id}.SETUP`, actor: '—', web: '—', action: 'Chuẩn bị dữ liệu', expect: '—', status: 'Fail', actual: e.message.slice(0, 200) }); console.log('  SETUP FAIL', e.message); }
  const { body, ...meta } = s;
  const status = cur.steps.every((x) => x.status === 'Pass') ? 'Pass' : 'Fail';
  out.push({ ...meta, status, startedAt: t0.toISOString(), finishedAt: new Date().toISOString(), data: cur.data, steps: cur.steps });
  console.log(`  => ${status} (${cur.steps.filter((x) => x.status === 'Pass').length}/${cur.steps.length} bước)\n`);
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'e2e-results.json'), JSON.stringify({ finishedAt: new Date().toISOString(), pass: out.filter((x) => x.status === 'Pass').length, total: out.length, scenarios: out }, null, 2));
