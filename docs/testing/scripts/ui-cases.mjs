// Test case giao diện (web-customer KH-xx, web-admin QT-xx) bằng Playwright, mỗi case chụp 1 ảnh minh chứng.
// Cần: backend :3000, web-admin :5173, web-customer :5174 trên DB đã seed.
// Chạy: node ui-cases.mjs <thư-mục-kết-quả>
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
const ROUTE_HN_HCM = '33333333-3333-4333-8333-333333333333';

// ---------- chuẩn bị dữ liệu qua API ----------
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
const tk = { C: (await login('customer@example.com')).accessToken, S: (await login('staff@example.com')).accessToken, M: (await login('manager@example.com')).accessToken };
// Khách riêng cho phần web khách để danh sách gọn
const kPhone = phone();
await call('POST', '/auth/register', null, { fullName: 'Le Thi Khach', phone: kPhone, password: PW });
const K = (await login(kPhone)).accessToken;

async function order(token = K, extra = {}) {
  const r = await call('POST', '/orders', token, { senderName: 'Le Thi Khach', senderPhone: kPhone, recipientName: 'Tran Van Nhan', recipientPhone: '0912345678', originStationId: ST.HN, destinationStationId: ST.HCM, description: 'Linh kien dien tu', packageCount: 2, weightGrams: 3000, serviceLevel: 'EXPRESS', codAmountVnd: 400000, ...extra });
  return r.data;
}
const receive = (o) => call('POST', `/orders/${o.id}/receipt`, tk.S, { actualWeightGrams: o.weightGrams, receivedAtStationId: ST.HN });
async function trip() {
  const n1 = uniq();
  const v = (await call('POST', '/vehicles', tk.M, { plateNumber: `51C-${n1.slice(0, 3)}.${n1.slice(3)}`, vehicleType: 'TRUCK', capacityKg: 3000 })).data;
  const d = (await call('POST', '/drivers', tk.M, { fullName: 'Pham Van Lai', phone: phone(), licenseNumber: `FC-${uniq()}`, licenseClass: 'FC' })).data;
  const dep = new Date(Date.now() + 2 * 3600e3), arr = new Date(Date.now() + 32 * 3600e3);
  return (await call('POST', '/trips', tk.M, { code: `HN-HCM-${uniq()}`, routeId: ROUTE_HN_HCM, vehicleId: v.id, driverId: d.id, plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString() })).data;
}
const items = async (t) => (await call('GET', `/trips/${t.id}/manifest`, tk.S)).data.items;
async function toStage(o, t, stage) {
  await receive(o);
  await call('POST', `/trips/${t.id}/manifest/items`, tk.M, { orderId: o.id });
  if (stage === 'WAITING') return;
  await call('PATCH', `/trips/${t.id}/status`, tk.M, { status: 'BOARDING' });
  if (stage === 'BOARDING') return;
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'LOADED' });
  for (const s of ['DISPATCHED', 'IN_TRANSIT', 'ARRIVED']) await call('PATCH', `/trips/${t.id}/status`, tk.M, { status: s });
  for (const it of await items(t)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'UNLOADED' });
}

// Dữ liệu cho các case
const oPending = await order();                       // KH-08 hủy đơn, QT-05 tiếp nhận
const oPending2 = await order();                      // QT-05 tiếp nhận qua giao diện
const tWait = await trip(); const oWait = await order(); await toStage(oWait, tWait, 'WAITING'); // KH-08 "Chờ xuất bến", QT-03
const tBoard = await trip(); const oBoard = await order(); await toStage(oBoard, tBoard, 'BOARDING'); // QT-12 xếp kiện
const tArr = await trip(); const oArr = await order(); await toStage(oArr, tArr, 'ARRIVED');       // QT-06 trả hàng
const oArr2 = await order(); await receive(oArr2);
const tArr2 = await trip(); await toStage(oArr2, tArr2, 'ARRIVED');                                // QT-06 COD sai
// Một chuyến đã có tiền COD để đối soát (QT-14)
const tCod = await trip(); const oCod = await order(); await toStage(oCod, tCod, 'ARRIVED');
await call('POST', `/orders/${oCod.id}/delivery/start`, tk.S);
await call('POST', `/orders/${oCod.id}/delivery/confirm`, tk.S, { codCollectedVnd: 400000, recipientName: 'Tran Van Nhan' });
const oCancel = await order(); await call('POST', `/orders/${oCancel.id}/cancel`, K, { reason: 'Doi y' });

// ---------- Playwright ----------
const browser = await chromium.launch();
const results = [];
const cases = [];
const tc = (id, meta, run) => cases.push({ id, ...meta, run });
const shot = async (page, id, slug) => {
  const f = `${id}_${DATE}_${slug}.png`;
  await page.screenshot({ path: path.join(EVD, f), fullPage: false });
  return f;
};
let lastPage;
async function ctxPage(viewport = { width: 1366, height: 820 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: 'vi-VN' });
  lastPage = await ctx.newPage();
  lastPage.setDefaultTimeout(10000);
  return lastPage;
}
async function custLogin(page, id = kPhone) {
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
}
const menu = (page, label) => page.locator('.ant-menu-item').filter({ hasText: label }).first().click();
async function pick(page, labelText, optionText) {
  await page.locator('.ant-form-item').filter({ has: page.locator(`label:text-is("${labelText}")`) }).locator('.ant-select-selector').first().click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: optionText }).first().click();
}
const text = (page) => page.locator('body').innerText();

// ===== web khách hàng =====
tc('UI-KH01-01', { screen: 'KH-01 Trang chủ', us: 'US-12', role: 'Không đăng nhập', name: 'Tính cước trên trang chủ', steps: '1. Mở trang chủ\n2. Chọn bến gửi Hà Nội, bến nhận Miền Đông\n3. Cân nặng 2 kg, COD 500.000, Hỏa tốc', expect: 'Hiện cước 91.000 đ và từng khoản (cơ bản, cân nặng, phụ phí hỏa tốc, phí COD)' }, async () => {
  const page = await ctxPage();
  await page.goto(CUST);
  const card = page.locator('.card').filter({ hasText: 'Tính cước' });
  await card.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Bến gửi")') }).locator('.ant-select-selector').click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: 'Ben xe Ha Noi' }).click();
  await card.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Bến nhận")') }).locator('.ant-select-selector').click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: 'Mien Dong' }).click();
  await card.locator('.ant-form-item').filter({ hasText: 'Cân nặng' }).locator('input').fill('2');
  await card.locator('.ant-form-item').filter({ hasText: 'Thu hộ COD' }).locator('input').fill('500000');
  await page.waitForTimeout(1200);
  await card.scrollIntoViewIfNeeded();
  const t = await card.innerText();
  const f = await shot(page, 'UI-KH01-01', 'tinh-cuoc');
  return { ok: /91\.000/.test(t), actual: `Khung cước hiện "${(t.match(/Cước dự kiến[^\n]*\n?[^\n]*/) ?? [''])[0].replace(/\n/g, ' ')}"`, evidence: f };
});
tc('UI-KH02-01', { screen: 'KH-02 Tra cứu đơn', us: 'US-38', role: 'Không đăng nhập', name: 'Tra cứu đơn đang chờ xuất bến', steps: 'Mở trang tra cứu với mã vận đơn của đơn đã xếp chuyến', expect: 'Hiện trạng thái "Chờ xuất bến", hành trình; tên người nhận bị che; không có SĐT người nhận' }, async () => {
  const page = await ctxPage();
  await page.goto(`${CUST}/#/tra-cuu/${oWait.trackingCode}`);
  await page.getByText('Chờ xuất bến').first().waitFor({ timeout: 8000 });
  const t = await text(page);
  const f = await shot(page, 'UI-KH02-01', 'tra-cuu-cho-xuat-ben');
  return { ok: t.includes('Chờ xuất bến') && !t.includes('0912345678') && !t.includes('Tran Van Nhan'), actual: `Hiện "Chờ xuất bến"; ${t.includes('0912345678') ? 'lộ' : 'không hiện'} SĐT; tên người nhận ${t.includes('Tran Van Nhan') ? 'không che' : 'đã che'}`, evidence: f };
});
tc('UI-KH03-01', { screen: 'KH-03 Đăng nhập', us: 'US-02', role: 'Khách hàng', name: 'Đăng nhập sai mật khẩu', steps: 'Nhập SĐT đúng, mật khẩu sai, bấm Đăng nhập', expect: 'Hiện thông báo "Sai tài khoản hoặc mật khẩu"; vẫn ở trang đăng nhập' }, async () => {
  const page = await ctxPage();
  await page.goto(`${CUST}/#/dang-nhap`);
  await page.getByLabel('Số điện thoại hoặc email').fill(kPhone);
  await page.getByLabel('Mật khẩu').fill('SaiMatKhau9');
  await page.getByRole('button', { name: 'Đăng nhập' }).last().click();
  await page.getByText(/Sai tài khoản hoặc mật khẩu/).first().waitFor({ timeout: 6000 });
  const f = await shot(page, 'UI-KH03-01', 'sai-mat-khau');
  return { ok: page.url().includes('dang-nhap'), actual: 'Hiện "Sai tài khoản hoặc mật khẩu", vẫn ở trang đăng nhập', evidence: f };
});
tc('UI-KH04-01', { screen: 'KH-04 Đăng ký', us: 'US-01', role: 'Khách hàng', name: 'Đăng ký với mật khẩu nhập lại không khớp', steps: 'Điền họ tên, SĐT, mật khẩu, nhập lại khác, bấm Đăng ký', expect: 'Báo lỗi ở ô Nhập lại mật khẩu; không gửi yêu cầu đăng ký' }, async () => {
  const page = await ctxPage();
  let posted = false;
  page.on('request', (r) => { if (r.url().includes('/auth/register')) posted = true; });
  await page.goto(`${CUST}/#/dang-ky`);
  await page.getByLabel('Họ tên').fill('Nguyen Thu');
  await page.getByLabel(/Số điện thoại/).fill(phone());
  await page.getByLabel('Mật khẩu', { exact: true }).fill(PW);
  await page.getByLabel('Nhập lại mật khẩu').fill('Khac12345');
  await page.getByRole('button', { name: 'Đăng ký' }).last().click();
  await page.waitForTimeout(800);
  const err = await page.locator('.ant-form-item-explain-error').allInnerTexts();
  const f = await shot(page, 'UI-KH04-01', 'nhap-lai-mat-khau-sai');
  return { ok: err.length > 0 && !posted, actual: `Lỗi: "${err.join('; ')}"; ${posted ? 'có' : 'không'} gọi API đăng ký`, evidence: f };
});
tc('UI-KH05-01', { screen: 'KH-05, KH-06 Gửi hàng', us: 'US-13, 14, 15', role: 'Khách hàng', name: 'Khách tạo đơn trên web và nhận mã vận đơn', steps: '1. Đăng nhập, mở Gửi hàng\n2. Chọn bến, nhập người nhận, hàng 1 kiện 2 kg, Hỏa tốc\n3. Bấm Tạo đơn', expect: 'Khung cước cập nhật; tạo xong hiện mã vận đơn HT… và nút Xem đơn' }, async () => {
  const page = await ctxPage();
  await custLogin(page);
  await page.goto(`${CUST}/#/dat-hang`);
  await pick(page, 'Bến gửi', 'Ben xe Ha Noi');
  await pick(page, 'Bến nhận', 'Mien Dong');
  const rec = page.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Họ tên")') }).nth(1);
  await rec.locator('input').fill('Do Thi Nhan');
  await page.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Số điện thoại")') }).nth(1).locator('input').fill('0987654321');
  await page.getByLabel('Mô tả hàng').fill('Ao so mi');
  await page.locator('.ant-form-item').filter({ hasText: 'Tổng cân nặng' }).locator('input').fill('2');
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Tạo đơn' }).last().click();
  await page.getByText(/HT\d{14}/).first().waitFor({ timeout: 8000 });
  const t = await text(page);
  const f = await shot(page, 'UI-KH05-01', 'tao-don-thanh-cong');
  return { ok: /HT\d{14}/.test(t) && t.includes('Xem đơn'), actual: `Hiện mã ${(t.match(/HT\d{14}/) ?? [])[0]} và nút Xem đơn`, evidence: f };
});
tc('UI-KH07-01', { screen: 'KH-07 Đơn của tôi', us: 'US-16', role: 'Khách hàng', name: 'Lọc đơn đã hủy', steps: '1. Mở Đơn của tôi\n2. Bấm bộ lọc "Đã hủy"', expect: 'Chỉ còn đơn đã hủy, nhãn "Đã hủy"' }, async () => {
  const page = await ctxPage();
  await custLogin(page);
  await page.goto(`${CUST}/#/don-hang`);
  await page.getByText(oPending.trackingCode).first().waitFor({ timeout: 8000 });
  await page.locator('.ant-segmented-item').filter({ hasText: 'Đã hủy' }).click();
  await page.waitForTimeout(1000);
  const t = await text(page);
  const f = await shot(page, 'UI-KH07-01', 'loc-da-huy');
  return { ok: t.includes(oCancel.trackingCode) && !t.includes(oPending.trackingCode), actual: `Còn ${oCancel.trackingCode}; ${t.includes(oPending.trackingCode) ? 'vẫn hiện' : 'không hiện'} đơn chưa hủy`, evidence: f };
});
tc('UI-KH08-01', { screen: 'KH-08 Chi tiết đơn', us: 'US-39', role: 'Khách hàng', name: 'Chi tiết đơn đã xếp chuyến dùng nhãn mới, không còn chữ OTP', steps: 'Mở chi tiết đơn WAITING_FOR_DISPATCH', expect: 'Trạng thái "Chờ xuất bến"; dòng thời gian có các mốc; trang không có chữ "OTP"' }, async () => {
  const page = await ctxPage();
  await custLogin(page);
  await page.goto(`${CUST}/#/don-hang/${oWait.id}`);
  await page.getByText('Chờ xuất bến').first().waitFor({ timeout: 8000 });
  const t = await text(page);
  const f = await shot(page, 'UI-KH08-01', 'chi-tiet-cho-xuat-ben');
  return { ok: t.includes('Chờ xuất bến') && !/OTP/i.test(t), actual: `Hiện "Chờ xuất bến"; ${/OTP/i.test(t) ? 'còn' : 'không có'} chữ OTP`, evidence: f };
});
tc('UI-KH08-02', { screen: 'KH-08 Chi tiết đơn', us: 'US-17', role: 'Khách hàng', name: 'Khách hủy đơn chưa mang ra bến', steps: '1. Mở chi tiết đơn Chờ mang hàng ra bến\n2. Bấm Hủy đơn, nhập lý do, xác nhận', expect: 'Đơn chuyển "Đã hủy"; nút Hủy đơn biến mất' }, async () => {
  const page = await ctxPage();
  await custLogin(page);
  await page.goto(`${CUST}/#/don-hang/${oPending.id}`);
  await page.getByRole('button', { name: 'Hủy đơn' }).click();
  const dlg = page.locator('.ant-modal:visible');
  const inp = dlg.locator('textarea, input').first();
  if (await inp.count()) await inp.fill('Gui nham dia chi');
  await dlg.locator('.ant-btn-primary, .ant-btn-dangerous').last().click();
  await page.getByText('Đã hủy').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(500);
  const f = await shot(page, 'UI-KH08-02', 'huy-don');
  const still = await page.getByRole('button', { name: 'Hủy đơn' }).count();
  return { ok: still === 0, actual: `Hiện "Đã hủy"; nút Hủy đơn ${still ? 'vẫn còn' : 'đã ẩn'}`, evidence: f };
});
tc('UI-KH09-01', { screen: 'KH-09 Thông báo', us: 'US-40', role: 'Khách hàng', name: 'Danh sách thông báo theo mốc đơn', steps: 'Mở trang Thông báo sau khi đơn được tiếp nhận, xếp chuyến, giao', expect: 'Có thông báo "Bến gửi đã tiếp nhận hàng" kèm mã vận đơn; số chưa đọc hiện trên menu' }, async () => {
  const page = await ctxPage();
  await custLogin(page);
  await page.goto(`${CUST}/#/thong-bao`);
  await page.getByText(/tiếp nhận/i).first().waitFor({ timeout: 8000 });
  const t = await text(page);
  const f = await shot(page, 'UI-KH09-01', 'thong-bao');
  return { ok: /tiếp nhận/i.test(t) && t.includes(oWait.trackingCode), actual: `Có thông báo tiếp nhận của ${oWait.trackingCode}${/Đã giao|đã nhận hàng/i.test(t) ? ', có thông báo đã giao' : ''}`, evidence: f };
});
tc('UI-KH00-01', { screen: 'KH-01 trên điện thoại', us: '—', role: 'Không đăng nhập', name: 'Trang chủ hiển thị gọn trên màn hình 390 px', steps: 'Mở trang chủ ở khổ iPhone 12 (390 × 844)', expect: 'Không có thanh cuộn ngang; menu chuyển xuống thanh dưới' }, async () => {
  const page = await ctxPage({ width: 390, height: 844 });
  await page.goto(CUST);
  await page.waitForTimeout(1200);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const f = await shot(page, 'UI-KH00-01', 'trang-chu-390px');
  return { ok: over <= 0, actual: `Chiều rộng tràn ${over}px`, evidence: f };
});

// ===== web quản trị =====
tc('UI-QT01-01', { screen: 'QT-01 Đăng nhập', us: 'US-06', role: 'Khách hàng', name: 'Tài khoản khách hàng không vào được web quản trị', steps: 'Đăng nhập web quản trị bằng tài khoản khách', expect: 'Báo không có quyền; vẫn ở trang đăng nhập' }, async () => {
  const page = await ctxPage();
  await page.goto(ADMIN);
  await page.getByLabel('Email hoặc số điện thoại').fill('customer@example.com');
  await page.getByLabel('Mật khẩu').fill(PW);
  await page.getByRole('button', { name: /Đăng nhập/ }).click();
  await page.waitForTimeout(1500);
  const t = await text(page);
  const f = await shot(page, 'UI-QT01-01', 'khach-bi-tu-choi');
  const inside = await page.locator('.ant-layout-sider').count();
  return { ok: inside === 0, actual: `${inside ? 'Vào được trang quản trị' : 'Vẫn ở trang đăng nhập'}; thông báo "${(t.match(/[^\n]*(quyền|không được|Không được)[^\n]*/) ?? [''])[0]}"`, evidence: f };
});
tc('UI-QT02-01', { screen: 'QT-02 Trang chủ nhân viên', us: 'US-06', role: 'STAFF', name: 'Nhân viên thấy hướng dẫn quầy, menu không có Sự cố, COD, Danh mục, Tài khoản', steps: 'Đăng nhập staff@example.com', expect: '4 thẻ hướng dẫn; menu chỉ có Trang chủ, Quản lý đơn hàng, Chuyến xe' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await page.waitForTimeout(800);
  const m = await page.locator('.ant-menu').first().innerText();
  const f = await shot(page, 'UI-QT02-01', 'trang-chu-nhan-vien');
  const bad = ['Sự cố', 'COD', 'Tài xế', 'tài khoản'].filter((x) => m.includes(x));
  return { ok: bad.length === 0 && m.includes('Chuyến xe'), actual: `Menu: ${m.replace(/\n+/g, ', ')}`, evidence: f };
});
tc('UI-QT02-02', { screen: 'QT-02 Dashboard', us: 'US-42', role: 'MANAGER', name: 'Quản lý xem dashboard số liệu', steps: 'Đăng nhập manager@example.com', expect: 'Các thẻ số liệu (tổng đơn, đang vận chuyển, đã giao, hoàn, sự cố mở, COD) có số; menu có Sự cố và Tiền thu hộ (COD)' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await page.locator('.ant-statistic').first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  const stats = await page.locator('.ant-statistic').count();
  const m = await page.locator('.ant-menu').first().innerText();
  const f = await shot(page, 'UI-QT02-02', 'dashboard-quan-ly');
  return { ok: stats >= 6 && m.includes('Sự cố') && m.includes('COD'), actual: `${stats} thẻ số liệu; menu có Sự cố, COD`, evidence: f };
});
tc('UI-QT03-01', { screen: 'QT-03 Quản lý đơn hàng', us: 'US-18', role: 'STAFF', name: 'Tìm đơn theo mã vận đơn, nhãn trạng thái tiếng Việt', steps: 'Gõ mã vận đơn của đơn đã xếp chuyến vào ô tìm', expect: 'Bảng còn đúng đơn đó, cột trạng thái "Chờ xuất bến"' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Quản lý đơn hàng');
  await page.getByPlaceholder('Mã vận đơn, tên/SĐT người nhận').fill(oWait.trackingCode);
  await page.waitForTimeout(1500);
  const rows = page.locator('.ant-table-tbody tr.ant-table-row');
  const cnt = await rows.count(); const t = cnt ? await rows.first().innerText() : '';
  const f = await shot(page, 'UI-QT03-01', 'tim-don');
  return { ok: cnt === 1 && t.includes('Chờ xuất bến'), actual: `${cnt} dòng; trạng thái ${t.includes('Chờ xuất bến') ? '"Chờ xuất bến"' : t.slice(0, 80)}`, evidence: f };
});
tc('UI-QT05-01', { screen: 'QT-05 Tiếp nhận tại quầy', us: 'US-19', role: 'STAFF', name: 'Nhân viên tiếp nhận đơn, nhập cân thực tế', steps: '1. Tìm đơn Chờ mang hàng ra bến\n2. Bấm Tiếp nhận, nhập 3,5 kg\n3. Xác nhận', expect: 'Đơn chuyển "Đã tiếp nhận"; cước tính lại theo 3,5 kg' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Quản lý đơn hàng');
  await page.getByPlaceholder('Mã vận đơn, tên/SĐT người nhận').fill(oPending2.trackingCode);
  await page.waitForTimeout(1500);
  await page.locator('.ant-table-tbody tr.ant-table-row').first().getByRole('button', { name: 'Tiếp nhận' }).click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.locator('input').first().fill('3.5');
  await page.waitForTimeout(300);
  await shot(page, 'UI-QT05-01', 'hop-thoai-tiep-nhan');
  await dlg.locator('.ant-btn-primary').last().click();
  await page.waitForTimeout(1500);
  const t = await page.locator('.ant-table-tbody tr.ant-table-row').first().innerText();
  const f = await shot(page, 'UI-QT05-01', 'da-tiep-nhan');
  const o = (await call('GET', `/orders/${oPending2.id}`, tk.M)).data;
  return { ok: o.status === 'RECEIVED' && o.weightGrams === 3500 && t.includes('Đã tiếp nhận'), actual: `Dòng hiện "${t.includes('Đã tiếp nhận') ? 'Đã tiếp nhận' : t.slice(0, 60)}"; cước ${oPending2.shippingFeeVnd} → ${o.shippingFeeVnd} (3,5 kg)`, evidence: f };
});
tc('UI-QT06-01', { screen: 'QT-06 Trả hàng tại quầy', us: 'US-27, 29', role: 'STAFF', name: 'Trả hàng 2 bước, không có bước OTP', steps: '1. Tìm đơn Đã đến bến nhận, bấm Trả hàng\n2. Bắt đầu trả hàng\n3. Nhập tên người nhận, COD 400.000, Xác nhận đã trả hàng', expect: 'Hộp thoại chỉ có 2 bước, không có ô OTP; đơn chuyển "Đã giao"' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Quản lý đơn hàng');
  await page.getByPlaceholder('Mã vận đơn, tên/SĐT người nhận').fill(oArr.trackingCode);
  await page.waitForTimeout(1500);
  await page.locator('.ant-table-tbody tr.ant-table-row').first().getByRole('button', { name: 'Trả hàng' }).click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.getByRole('button', { name: 'Bắt đầu trả hàng' }).click();
  await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).waitFor({ timeout: 6000 });
  const inputs = dlg.locator('input');
  await inputs.nth(0).fill('Tran Van Nhan');
  await inputs.nth(1).fill('400000');
  const steps = await dlg.locator('.ant-steps-item').count();
  const dt = await dlg.innerText();
  await shot(page, 'UI-QT06-01', 'hop-thoai-tra-hang');
  await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).click();
  await page.waitForTimeout(1500);
  const f = await shot(page, 'UI-QT06-01', 'da-giao');
  const o = (await call('GET', `/orders/${oArr.id}`, tk.M)).data;
  return { ok: steps === 2 && !/OTP/i.test(dt) && o.status === 'DELIVERED', actual: `${steps} bước; ${/OTP/i.test(dt) ? 'có' : 'không có'} chữ OTP; đơn ${o.status}`, evidence: f };
});
tc('UI-QT06-02', { screen: 'QT-06 Trả hàng tại quầy', us: 'US-29', role: 'STAFF', name: 'Nhập sai số tiền COD khi trả hàng', steps: 'Bắt đầu trả hàng, nhập COD 350.000 (đơn COD 400.000), xác nhận', expect: 'Không cho xác nhận: báo số tiền COD phải bằng 400.000 đ; đơn vẫn OUT_FOR_DELIVERY (Đang trả hàng)' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Quản lý đơn hàng');
  await page.getByPlaceholder('Mã vận đơn, tên/SĐT người nhận').fill(oArr2.trackingCode);
  await page.waitForTimeout(1500);
  await page.locator('.ant-table-tbody tr.ant-table-row').first().getByRole('button', { name: 'Trả hàng' }).click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.getByRole('button', { name: 'Bắt đầu trả hàng' }).click();
  await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).waitFor({ timeout: 6000 });
  await dlg.locator('input').nth(0).fill('Tran Van Nhan');
  await dlg.locator('input').nth(1).fill('350000');
  await dlg.getByRole('button', { name: 'Xác nhận đã trả hàng' }).click();
  await page.waitForTimeout(1000);
  const msg = (await page.locator('.ant-message, .ant-form-item-explain-error, .ant-alert').allInnerTexts()).join(' ');
  const f = await shot(page, 'UI-QT06-02', 'cod-sai');
  const o = (await call('GET', `/orders/${oArr2.id}`, tk.M)).data;
  return { ok: o.status === 'OUT_FOR_DELIVERY' && /400\.000/.test(msg), actual: `Thông báo "${msg.trim().slice(0, 120)}"; đơn ${o.status}`, evidence: f };
});
tc('UI-QT10-01', { screen: 'QT-10 Chuyến xe', us: 'US-24', role: 'STAFF', name: 'Nhân viên không thấy nút tạo chuyến, đổi trạng thái chuyến', steps: 'Đăng nhập nhân viên, mở Chuyến xe', expect: 'Không có nút Tạo chuyến, Bắt đầu xếp hàng, Xuất bến, Hủy; chỉ có nút mở phiếu kê' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Chuyến xe');
  await page.locator('.ant-table-tbody tr.ant-table-row').first().waitFor({ timeout: 8000 });
  const t = await page.locator('.ant-layout-content').innerText();
  const f = await shot(page, 'UI-QT10-01', 'chuyen-xe-nhan-vien');
  const bad = ['Tạo chuyến', 'Xuất bến', 'Bắt đầu xếp hàng', 'Hủy chuyến'].filter((x) => t.includes(x));
  return { ok: bad.length === 0 && /Phiếu kê|Manifest/i.test(t), actual: bad.length ? `Còn nút: ${bad.join(', ')}` : 'Chỉ có nút mở phiếu kê (nhãn "Manifest")', evidence: f };
});
tc('UI-QT11-01', { screen: 'QT-10, QT-11 Chuyến xe', us: 'US-21, 24', role: 'MANAGER', name: 'Quản lý thấy nút trạng thái kế tiếp theo chuyến', steps: 'Đăng nhập quản lý, mở Chuyến xe', expect: 'Có nút Tạo chuyến; chuyến Đã lên kế hoạch có "Bắt đầu xếp hàng", chuyến Đang xếp hàng có "Xuất bến"' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await menu(page, 'Chuyến xe');
  await page.locator('.ant-table-tbody tr.ant-table-row').first().waitFor({ timeout: 8000 });
  const t = await page.locator('.ant-layout-content').innerText();
  const f = await shot(page, 'UI-QT11-01', 'chuyen-xe-quan-ly');
  return { ok: t.includes('Tạo chuyến') && t.includes('Bắt đầu xếp hàng') && t.includes('Xuất bến'), actual: `${['Tạo chuyến', 'Bắt đầu xếp hàng', 'Xuất bến'].filter((x) => t.includes(x)).join(', ')} hiển thị`, evidence: f };
});
tc('UI-QT12-01', { screen: 'QT-12 Phiếu kê', us: 'US-23', role: 'STAFF', name: 'Nhân viên xếp kiện trong phiếu kê, tiến độ cập nhật', steps: '1. Mở phiếu kê của chuyến Đang xếp hàng\n2. Bấm Xếp lên xe ở kiện đầu', expect: 'Kiện chuyển "Đã xếp"; tiến độ 1/2' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Chuyến xe');
  const row = page.locator('.ant-table-tbody tr.ant-table-row').filter({ hasText: tBoard.code });
  await row.waitFor({ timeout: 8000 });
  await row.getByRole('button', { name: /Phiếu kê|Manifest/ }).click();
  const drw = page.locator('.ant-drawer:visible');
  await drw.getByRole('button', { name: 'Xếp lên xe' }).first().click();
  await page.waitForTimeout(1500);
  const t = await drw.innerText();
  const f = await shot(page, 'UI-QT12-01', 'xep-kien');
  return { ok: /1\s*\/\s*2/.test(t) && t.includes('Đã xếp'), actual: `Tiến độ ${(t.match(/\d+\s*\/\s*\d+/) ?? ['?'])[0]}; có kiện "Đã xếp"`, evidence: f };
});
tc('UI-QT12-02', { screen: 'QT-10, QT-12 Phiếu kê', us: 'US-22', role: 'STAFF', name: 'Nút và tiêu đề phiếu kê ghi tiếng Việt như wireframe', steps: 'Mở Chuyến xe, xem cột Thao tác', expect: 'Nút ghi "Phiếu kê" (wireframe QT-10, QT-12)' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'staff@example.com');
  await menu(page, 'Chuyến xe');
  const row = page.locator('.ant-table-tbody tr.ant-table-row').first();
  await row.waitFor({ timeout: 8000 });
  const t = await row.innerText();
  const f = await shot(page, 'UI-QT12-02', 'nhan-manifest');
  return { ok: t.includes('Phiếu kê'), actual: t.includes('Phiếu kê') ? 'Nút ghi "Phiếu kê"' : 'Nút ghi "Manifest" (tiếng Anh), khác wireframe', evidence: f, bug: t.includes('Phiếu kê') ? undefined : 'BUG-UI-001' };
});
tc('UI-QT13-01', { screen: 'QT-13 Sự cố', us: 'US-35', role: 'MANAGER', name: 'Quản lý báo sự cố cho chuyến trên trang Sự cố', steps: '1. Mở Sự cố, bấm Báo sự cố\n2. Chọn loại Trễ chuyến, chọn chuyến, nhập mô tả\n3. Bấm Báo sự cố', expect: 'Sự cố mới ở đầu bảng, trạng thái "Mới", có mã chuyến' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await menu(page, 'Sự cố');
  await page.getByRole('button', { name: 'Báo sự cố' }).click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.locator('.ant-form-item').filter({ hasText: 'Chuyến xe' }).locator('.ant-select-selector').click();
  await page.keyboard.type(tArr.code);
  await page.waitForTimeout(800);
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: tArr.code }).first().click();
  await dlg.locator('textarea').fill('Xe den muon 2 gio do tac duong');
  await shot(page, 'UI-QT13-01', 'hop-thoai-bao-su-co');
  await dlg.getByRole('button', { name: 'Báo sự cố' }).click();
  await page.waitForTimeout(1500);
  const first = await page.locator('.ant-table-tbody tr.ant-table-row').first().innerText();
  const f = await shot(page, 'UI-QT13-01', 'su-co-moi');
  return { ok: first.includes(tArr.code), actual: `Dòng đầu: ${first.replace(/\s+/g, ' ').slice(0, 120)}`, evidence: f };
});
tc('UI-QT14-01', { screen: 'QT-14 Tiền thu hộ COD', us: 'US-34', role: 'MANAGER', name: 'Đối soát lệch bắt buộc ghi lý do', steps: '1. Tab Đối soát theo chuyến, chọn chuyến có COD 400.000\n2. Nhập số tiền đếm được 380.000, để trống ghi chú, bấm Đối soát', expect: 'Báo "Số tiền lệch: ghi lý do"; chưa tạo phiếu đối soát' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await menu(page, 'Tiền thu hộ');
  await page.getByRole('tab', { name: 'Đối soát theo chuyến' }).click();
  await page.locator('.ant-tabs-tabpane-active .ant-select-selector').first().click();
  await page.keyboard.type(tCod.code);
  await page.waitForTimeout(800);
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: tCod.code }).first().click();
  await page.getByText(oCod.trackingCode).first().waitFor({ timeout: 6000 });
  await page.getByLabel('Số tiền đếm được (đ)').fill('380000');
  await page.getByRole('button', { name: 'Đối soát' }).click();
  await page.waitForTimeout(800);
  const err = (await page.locator('.ant-form-item-explain-error').allInnerTexts()).join('; ');
  const f = await shot(page, 'UI-QT14-01', 'doi-soat-lech-thieu-ly-do');
  const recs = (await call('GET', `/cod/reconciliations?tripId=${tCod.id}`, tk.M)).data.total;
  return { ok: /lệch/i.test(err) && recs === 0, actual: `Lỗi "${err}"; ${recs} phiếu đối soát`, evidence: f };
});
tc('UI-QT15-01', { screen: 'QT-15 Danh mục – Tài xế', us: 'US-10', role: 'MANAGER', name: 'Form thêm tài xế không có ô chọn tài khoản', steps: 'Mở Danh mục > Tài xế, bấm Thêm', expect: 'Form có Họ tên, SĐT, số GPLX, hạng, xe mặc định; không có ô tài khoản' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await menu(page, 'Tài xế');
  await page.getByRole('button', { name: /Thêm/ }).first().click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.waitFor();
  const labels = (await dlg.locator('.ant-form-item-label').allInnerTexts()).map((s) => s.trim());
  const f = await shot(page, 'UI-QT15-01', 'form-tai-xe');
  return { ok: !labels.some((l) => /tài khoản/i.test(l)) && labels.some((l) => /Họ tên/.test(l)), actual: `Các ô: ${labels.join(', ')}`, evidence: f };
});
tc('UI-QT16-01', { screen: 'QT-16 Tài khoản', us: 'US-04', role: 'MANAGER', name: 'Quản lý chỉ chọn được vai trò Nhân viên khi tạo tài khoản', steps: 'Mở Quản lý tài khoản, bấm Tạo tài khoản, mở ô Vai trò', expect: 'Chỉ "Nhân viên quầy" chọn được; Quản lý, Admin bị mờ; không có Tài xế' }, async () => {
  const page = await ctxPage();
  await adminLogin(page, 'manager@example.com');
  await menu(page, 'Quản lý tài khoản');
  await page.getByRole('button', { name: /Tạo tài khoản|Thêm/ }).first().click();
  const dlg = page.locator('.ant-modal:visible');
  await dlg.locator('.ant-form-item').filter({ hasText: 'Vai trò' }).locator('.ant-select-selector').click();
  await page.waitForTimeout(500);
  const opts = page.locator('.ant-select-dropdown:visible .ant-select-item-option');
  const all = await opts.allInnerTexts();
  const enabled = await page.locator('.ant-select-dropdown:visible .ant-select-item-option:not(.ant-select-item-option-disabled)').allInnerTexts();
  const f = await shot(page, 'UI-QT16-01', 'vai-tro-tao-tai-khoan');
  return { ok: enabled.length === 1 && !all.some((x) => /Tài xế/i.test(x)), actual: `Lựa chọn: ${all.join(', ')}; chọn được: ${enabled.join(', ')}`, evidence: f };
});

// ---------- chạy ----------
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
for (const c of cases) {
  if (only && !only.test(c.id)) continue;
  let res;
  try { res = await c.run(); } catch (e) { res = { ok: false, actual: 'Lỗi khi chạy: ' + e.message.split('\n')[0].slice(0, 250) }; try { await lastPage.screenshot({ path: path.join(OUT, `FAIL_${c.id}.png`) }); } catch {} }
  const { run, ...meta } = c;
  results.push({ ...meta, status: res.ok ? 'Pass' : 'Fail', actual: res.actual, evidence: res.evidence, bug: res.bug });
  console.log(`${res.ok ? 'PASS' : 'FAIL'} ${c.id} ${c.name}${res.ok ? '' : '\n      -> ' + res.actual}`);
}
await browser.close();
const pass = results.filter((r) => r.status === 'Pass').length;
console.log(`\n${pass}/${results.length} pass`);
fs.writeFileSync(path.join(OUT, 'ui-results.json'), JSON.stringify({ finishedAt: new Date().toISOString(), pass, total: results.length, data: { trips: { tWait: tWait.code, tBoard: tBoard.code, tArr: tArr.code, tCod: tCod.code }, orders: { oWait: oWait.trackingCode, oArr: oArr.trackingCode, oCod: oCod.trackingCode } }, results }, null, 2));
