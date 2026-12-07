# Web Admin – Hệ thống vận chuyển hỏa tốc

## 1. Giới thiệu

Web Admin là giao diện quản trị của hệ thống vận chuyển hỏa tốc, được xây dựng nhằm hỗ trợ quản trị viên quản lý và theo dõi các dữ liệu trong hệ thống.

Người dùng: **nhân viên bến (STAFF)**, quản lý (MANAGER), quản trị (ADMIN). Khách hàng dùng `web-customer`.

STAFF thấy: trang chủ hướng dẫn việc tại quầy, Đơn hàng (tiếp nhận, **trả hàng tại quầy, nhập COD đã thu**, ghi nhận không trả được), Chuyến xe (xem, xếp/dỡ kiện).

Các chức năng của quản lý: đăng nhập (tự refresh token), Dashboard thống kê tháng, **quản lý đơn hàng** (tìm kiếm, lọc trạng thái, xem chi tiết + hành trình, tiếp nhận tại quầy, hủy đơn), **chuyến xe + manifest** (tạo chuyến, chuyển trạng thái, xếp đơn lên chuyến, xếp/dỡ kiện, báo thất lạc/hư hỏng), xử lý trả hàng thất bại (cho trả lại, hoàn hàng, xác nhận đã hoàn), **sự cố** (báo sự cố cho chuyến/đơn, cập nhật xử lý, chọn tiếp tục vận chuyển hoặc hoàn hàng), **tiền thu hộ COD** (xem giao dịch, đối soát theo chuyến, lịch sử đối soát), **quản lý tài khoản** (tạo nhân viên/quản lý, khóa/mở khóa) và quản lý danh mục bến, tuyến, xe, tài xế (dữ liệu danh mục, không có tài khoản), bảng giá.

### Chạy

```bash
npm install
cp .env.example .env   # VITE_USE_MOCK=false để gọi backend thật ở http://localhost:3000/api/v1
npm run dev            # http://localhost:5173
npm run build          # build production vào dist/
```

Tài khoản mẫu (lấy từ `backend/prisma/seed.ts`, mật khẩu `Password123!`): `staff@example.com`, `manager@example.com`, `admin@example.com`.
Đặt `VITE_USE_MOCK=true` để chạy giao diện không cần backend (dữ liệu giả cho danh mục; trang đơn hàng cần backend).

## 2. Công nghệ sử dụng

- React 18: Xây dựng giao diện người dùng.
- Vite: Công cụ khởi tạo và chạy project.
- Ant Design: Thư viện giao diện.
- Axios: Gửi và xử lý các yêu cầu HTTP.
- JavaScript (JSX): Ngôn ngữ lập trình chính.

## 3. Cấu trúc thư mục

```text
web-admin/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── Dashboard.jsx
    ├── Login.jsx
    ├── api.js
    ├── style.css
    ├── components/
    │   └── crud/
    │       ├── CrudFormModal.jsx
    │       ├── CrudPage.jsx
    │       ├── CrudTable.jsx
    │       ├── RemoteSelect.jsx
    │       ├── helpers.jsx
    │       ├── index.js
    │       └── useCrud.js
    ├── mock/
    │   ├── mockApi.js
    │   └── seed.js
    ├── pages/
    │   ├── DashboardHome.jsx      # thống kê /statistics/overview
    │   ├── orders/                # OrdersPage, OrderDetailDrawer, DeliverModal, FollowUpModal, orderStatus
    │   ├── trips/                 # TripsPage, ManifestDrawer, tripStatus
    │   ├── accounts/              # AccountsPage
    │   └── catalog/
    │       ├── DriversPage.jsx
    │       ├── PriceRulesPage.jsx
    │       ├── RoutesPage.jsx
    │       ├── StationsPage.jsx
    │       ├── VehiclesPage.jsx
    │       └── index.jsx
    └── services/
        ├── crudApi.js
        ├── ordersApi.js
        └── tripsApi.js
