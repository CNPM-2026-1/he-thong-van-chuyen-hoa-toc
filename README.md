# Hệ thống vận chuyển hỏa tốc

Phần mềm quản lý đơn hàng vận chuyển hỏa tốc qua mạng lưới bến xe: khách tạo đơn và theo dõi hành trình, nhân viên tiếp nhận hàng tại quầy, quản lý điều phối chuyến xe, tài xế quét kiện – gửi GPS – giao hàng bằng OTP và thu COD.

| Thư mục | Nội dung | Công nghệ |
|---|---|---|
| `backend/` | REST API + Socket.IO realtime | NestJS 10, Prisma 5, PostgreSQL 16, MinIO |
| `web-admin/` | Giao diện quản trị cho MANAGER/ADMIN | React 18, Vite, Ant Design 5 |
| `mobile/` | Bản mẫu giao diện app khách hàng / tài xế (HTML tĩnh, chưa nối API) | HTML, CSS, JS |
| `docs/` | Hợp đồng API (OpenAPI, Postman), sơ đồ PlantUML, sự kiện realtime | |

## Chạy nhanh

```bash
cd backend && docker compose up -d && npm install && cp .env.example .env
npm run db:deploy && npm run db:seed && npm run start:dev
```

```bash
cd web-admin && npm install && cp .env.example .env && npm run dev
```

- API: http://localhost:3000/api/v1 – Swagger: http://localhost:3000/api/docs
- Web admin: http://localhost:5173 (đăng nhập `manager@example.com` / `Password123!`)
- Bản mẫu mobile: mở trực tiếp `mobile/index.html` bằng trình duyệt.
- CSDL: tài liệu ERD, từ điển dữ liệu và script SQL Server tham khảo ở `docs/database-design/` (backend dùng PostgreSQL qua Prisma, **không** chạy script SQL Server này).

Yêu cầu: Node.js 20 trở lên, Docker Desktop (cho PostgreSQL + MinIO). Không có Docker thì cài PostgreSQL 16, tạo database `hoatoc` và sửa `DATABASE_URL` trong `backend/.env`.

## Vòng đời đơn hàng

`PENDING_RECEIPT` (khách tạo) → `RECEIVED` (quầy tiếp nhận, cân lại, chốt cước) → `WAITING_FOR_DISPATCH` (xếp lên manifest) → `IN_TRANSIT` (xe xuất bến) → `AT_DESTINATION` (dỡ đủ kiện) → `OUT_FOR_DELIVERY` → `DELIVERED` (OTP hợp lệ).
Nhánh phụ: `DELIVERY_FAILED` → giao lại / `RETURNING` → `RETURNED`; `INCIDENT_HOLD` khi có sự cố; `CANCELLED` khi hủy trước khi xếp chuyến.

Chi tiết: `backend/README.md`, `web-admin/README.md`, `docs/README.md`.
