# Hệ thống vận chuyển hỏa tốc

Phần mềm quản lý đơn hàng gửi hỏa tốc giữa các bến xe theo mô hình **bến → bến**: khách tạo đơn trên web và mang hàng ra bến gửi, nhân viên quầy tiếp nhận và xếp hàng lên chuyến, người nhận ra quầy bến nhận lấy hàng, nhân viên quầy xác nhận đã trả hàng và thu COD. Đồ án môn Công nghệ phần mềm (không dùng app mobile, không theo dõi GPS).

| Thư mục | Nội dung | Công nghệ | Cổng |
|---|---|---|---|
| `backend/` | REST API + Socket.IO realtime | NestJS 10, Prisma 5, PostgreSQL 16, MinIO | 3000 |
| `web-customer/` | Web cho khách: tra cứu công khai, tính cước, đặt đơn, theo dõi | React 18, Vite, Ant Design 5 | 5174 |
| `web-admin/` | Web quản trị: nhân viên bến (tiếp nhận, xếp/dỡ kiện, trả hàng), quản lý, quản trị | React 18, Vite, Ant Design 5 | 5173 |
| `docs/` | OpenAPI, Postman, sơ đồ PlantUML, ERD, sự kiện realtime | | |

## Chạy nhanh

Yêu cầu: Node.js 20+, Docker Desktop (PostgreSQL + MinIO). Không có Docker thì cài PostgreSQL 16, tạo database `hoatoc` và sửa `DATABASE_URL` trong `backend/.env`.

```bash
cd backend && docker compose up -d && npm install && cp .env.example .env && npm run db:deploy && npm run db:seed && npm run start:dev
```

```bash
cd web-customer && npm install && cp .env.example .env && npm run dev
```

```bash
cd web-admin && npm install && cp .env.example .env && npm run dev
```

| Địa chỉ | Dùng để | Tài khoản mẫu (mật khẩu `Password123!`) |
|---|---|---|
| http://localhost:5174 | Web khách hàng | `customer@example.com` hoặc tự đăng ký |
| http://localhost:5173 | Web quản trị | `staff@example.com` (nhân viên bến), `manager@example.com`, `admin@example.com` |
| http://localhost:3000/api/docs | Swagger | |

Tài xế không có tài khoản: quản lý thêm tài xế ở Danh mục → Tài xế rồi chọn khi tạo chuyến.

Chạy unit test backend: `cd backend && npm test` (61 test).

### Lỗi thường gặp khi cài

| Lỗi | Cách xử lý |
|---|---|
| `P1000: Authentication failed` khi `db:deploy` | Máy có PostgreSQL khác. Project dùng cổng **5433**; kiểm tra `DATABASE_URL` trong `backend/.env` là `localhost:5433`. Nếu vẫn lỗi: `docker compose down -v` rồi `docker compose up -d` |
| Không tải được image `minio/...` | MinIO là tùy chọn; `docker compose up -d` mặc định chỉ chạy PostgreSQL |
| `Can't reach database server` | Mở Docker Desktop, chờ container `hoatoc-postgres` lên (`docker ps`) rồi chạy lại |
| PowerShell không cho chạy `npm` | Dùng CMD, hoặc `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Muốn xóa sạch dữ liệu | `npm run db:reset` trong `backend/` |

## Vòng đời đơn hàng

| Trạng thái | Ai làm | Ở đâu |
|---|---|---|
| `PENDING_RECEIPT` | Khách tạo đơn | web-customer |
| `RECEIVED` | Nhân viên quầy bến gửi cân lại, chốt cước | web-admin → Đơn hàng → Tiếp nhận |
| `WAITING_FOR_DISPATCH` | Quản lý xếp đơn lên phiếu kê của chuyến | web-admin → Chuyến xe → Manifest |
| `IN_TRANSIT` | Quản lý cho xe xuất bến (kiện đã được nhân viên xếp) | web-admin → Chuyến xe |
| `AT_DESTINATION` | Chuyến đến bến, nhân viên dỡ đủ kiện | web-admin → Manifest → Dỡ xuống |
| `OUT_FOR_DELIVERY` → `DELIVERED` | Nhân viên quầy bến nhận xác nhận đã trả hàng, nhập tiền COD đã thu | web-admin → Đơn hàng → Trả hàng |

Nhánh phụ: `DELIVERY_FAILED` (người nhận không đến/từ chối) → quản lý cho trả lại hoặc hoàn hàng (`RETURNING` → `RETURNED`); `INCIDENT_HOLD` khi kiện thất lạc/hư hỏng; `CANCELLED` khi hủy trước khi xếp chuyến.

Khách và người nhận theo dõi mọi bước ở web-customer; người nhận tra cứu bằng mã vận đơn không cần đăng nhập.

Chi tiết: `backend/README.md`, `web-customer/README.md`, `web-admin/README.md`, `docs/README.md`, ERD ở `docs/database-design/erd.md`.
