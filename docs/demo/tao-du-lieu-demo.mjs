// Tạo sẵn dữ liệu cho buổi demo 10 phút (xem docs/demo-script.md).
// Cách chạy (backend đang chạy ở http://localhost:3000, đã db:seed):
//   node docs/demo/tao-du-lieu-demo.mjs
// Chỉ gọi API, không sửa tay CSDL. Chạy lại nhiều lần được: mỗi lần tạo chuyến mới với mã khác.
// Cần Node 20 trở lên (có sẵn fetch).

const API = process.env.API_URL ?? 'http://localhost:3000/api/v1';
const PW = 'Password123!';
const ST = { HN: '22222222-2222-4222-8222-222222222222', HCM: '44444444-4444-4444-8444-444444444444' };
const ROUTE_HN_HCM = '33333333-3333-4333-8333-333333333333';
const CUSTOMER_PHONE = '0900000001'; // customer@example.com

const now = new Date();
const tag = `${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
let seq = Math.floor(Math.random() * 900) + 100;
const next = () => String(++seq);
const digits = (k) => Array.from({ length: k }, () => Math.floor(Math.random() * 10)).join('');

async function call(method, path, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (method === 'POST') headers['Idempotency-Key'] = crypto.randomUUID();
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) {
    console.error(`\nLỗi ${res.status} khi gọi ${method} ${path}:`, data);
    process.exit(1);
  }
  return data;
}

async function login(identifier) {
  return (await call('POST', '/auth/login', null, { identifier, password: PW })).accessToken;
}

let tk;
try {
  tk = { C: await login('customer@example.com'), S: await login('staff@example.com'), M: await login('manager@example.com') };
} catch (e) {
  console.error(`Không gọi được ${API}. Backend đã chạy chưa? (npm run start:dev trong thư mục backend)`);
  process.exit(1);
}

async function newTrip(name) {
  const n = next();
  const vehicle = await call('POST', '/vehicles', tk.M, { plateNumber: `51D-${digits(3)}.${digits(2)}`, vehicleType: 'TRUCK', capacityKg: 3000 });
  const driver = await call('POST', '/drivers', tk.M, {
    fullName: `Tai xe demo ${n}`, phone: `09${digits(8)}`, licenseNumber: `DEMO-${tag}-${n}`, licenseClass: 'FC',
  });
  const dep = new Date(Date.now() + 2 * 3600e3);
  const arr = new Date(Date.now() + 32 * 3600e3);
  return call('POST', '/trips', tk.M, {
    code: `DEMO-${name}-${tag}`, routeId: ROUTE_HN_HCM, vehicleId: vehicle.id, driverId: driver.id,
    plannedDepartureAt: dep.toISOString(), plannedArrivalAt: arr.toISOString(),
  });
}

async function newOrder(recipientName, codAmountVnd = 0, description = 'Linh kien dien tu') {
  return call('POST', '/orders', tk.C, {
    senderName: 'Nguyen Van A', senderPhone: CUSTOMER_PHONE, recipientName, recipientPhone: '0912345678',
    originStationId: ST.HN, destinationStationId: ST.HCM, description, packageCount: 1, weightGrams: 2000,
    serviceLevel: 'EXPRESS', codAmountVnd,
  });
}

const manifestItems = async (trip) => (await call('GET', `/trips/${trip.id}/manifest`, tk.S)).items;

// Đưa các đơn đi cùng chuyến tới giai đoạn mong muốn, đúng thứ tự nghiệp vụ.
async function toStage(orders, trip, stage) {
  for (const o of orders) {
    await call('POST', `/orders/${o.id}/receipt`, tk.S, { actualWeightGrams: o.weightGrams, receivedAtStationId: ST.HN });
    await call('POST', `/trips/${trip.id}/manifest/items`, tk.M, { orderId: o.id });
  }
  await call('PATCH', `/trips/${trip.id}/status`, tk.M, { status: 'BOARDING' });
  for (const it of await manifestItems(trip)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'LOADED' });
  await call('PATCH', `/trips/${trip.id}/status`, tk.M, { status: 'DISPATCHED' });
  await call('PATCH', `/trips/${trip.id}/status`, tk.M, { status: 'IN_TRANSIT' });
  if (stage === 'IN_TRANSIT') return;
  await call('PATCH', `/trips/${trip.id}/status`, tk.M, { status: 'ARRIVED' });
  for (const it of await manifestItems(trip)) await call('PATCH', `/manifest/items/${it.id}`, tk.S, { status: 'UNLOADED' });
  if (stage === 'AT_DESTINATION') return;
  for (const o of orders) {
    await call('POST', `/orders/${o.id}/delivery/start`, tk.S);
    await call('POST', `/orders/${o.id}/delivery/confirm`, tk.S, { codCollectedVnd: o.codAmountVnd, recipientName: o.recipientName });
  }
}

console.log('Đang tạo dữ liệu demo...');

// Phần 2: chuyến trống, quản lý sẽ thêm đơn khách vừa tạo trong buổi demo.
const tripMain = await newTrip('CHINH');

// Phần 3: chuyến đang chạy có 2 đơn, dùng để báo sự cố.
const tripIncident = await newTrip('SUCO');
const incA = await newOrder('Le Van Su Co', 0, 'May anh');
const incB = await newOrder('Do Thi Binh Thuong', 0, 'Quan ao');
await toStage([incA, incB], tripIncident, 'IN_TRANSIT');

// Phần 4: chuyến đã đến bến, 2 đơn đã trả có thu hộ, chờ đối soát.
const tripCod = await newTrip('COD');
const codA = await newOrder('Pham Thu Ho Mot', 300000);
const codB = await newOrder('Vu Thu Ho Hai', 200000);
await toStage([codA, codB], tripCod, 'DELIVERED');

// Dự phòng: 1 đơn có COD đã đến bến nhận, dùng nếu luồng chính bị trục trặc.
const tripBackup = await newTrip('DUPHONG');
const backup = await newOrder('Tran Van Nhan', 250000);
await toStage([backup], tripBackup, 'AT_DESTINATION');

console.log('\nXong. Ghi lại các mã dưới đây để dùng khi demo:\n');
console.table([
  { 'Phần': '2. Luồng chính', 'Chuyến': tripMain.code, 'Đơn': '(khách tạo trong buổi demo)', 'Trạng thái': 'Chuyến đã lên kế hoạch, chưa có đơn' },
  { 'Phần': '3. Sự cố', 'Chuyến': tripIncident.code, 'Đơn': `${incA.trackingCode} (báo sự cố), ${incB.trackingCode}`, 'Trạng thái': 'Chuyến đang chạy' },
  { 'Phần': '4. Đối soát COD', 'Chuyến': tripCod.code, 'Đơn': `${codA.trackingCode} (300.000), ${codB.trackingCode} (200.000)`, 'Trạng thái': 'Đã trả hàng, COD chờ đối soát, tổng 500.000' },
  { 'Phần': 'Dự phòng', 'Chuyến': tripBackup.code, 'Đơn': `${backup.trackingCode} (COD 250.000)`, 'Trạng thái': 'Đã đến bến nhận, chờ trả hàng' },
]);
console.log('Tất cả đơn thuộc tài khoản khách customer@example.com, mật khẩu Password123!');
