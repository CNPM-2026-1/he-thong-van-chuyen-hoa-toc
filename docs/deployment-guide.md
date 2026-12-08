# Hướng dẫn triển khai – Increment cuối (chạy local)

Tài liệu này là kết quả cho **mục 11 – Increment cuối** của checklist. Mỗi phần dưới đây ứng với một dòng con của mục 11.

| Dòng checklist | Phần trong tài liệu |
|---|---|
| Traceability matrix | [6. Traceability matrix](#6-traceability-matrix) |
| Deployment Guide | [1. Deployment Guide](#1-deployment-guide) |
| Source code + Build | [2. Source code + Build](#2-source-code--build) |
| Môi trường Deploy | [3. Môi trường Deploy](#3-môi-trường-deploy) |
| DB + account | [4. DB + account](#4-db--account) |
| Link demo + account | [5. Link demo + account](#5-link-demo--account) |

> **Phạm vi triển khai:** sản phẩm được triển khai và demo **trên máy local** (một máy Windows, gồm backend, 2 web và PostgreSQL trong Docker). Nhóm **không** đưa lên server công khai. Mục PB-32 "Triển khai lên server có link demo công khai" có độ ưu tiên *Could* và được để lại cho phiên bản sau (xem [product-backlog.md](product/product-backlog.md)).

**Bản được kiểm tra:** nhánh `develop` tại commit [`9ee6169`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/commit/9ee6169), là bản merge của PR #6 (Sprint 3). Ngày kiểm tra: 08/12/2026.

---

## 1. Deployment Guide

Các bước dưới đây đã được làm lại từ đầu trên một database trống vào ngày 08/12/2026 (xem [phần 2](#2-source-code--build) và [phần 4](#4-db--account)). Lệnh viết cho **PowerShell trên Windows**; trên macOS/Linux thay `Copy-Item` bằng `cp`.

### 1.1. Cài sẵn trên máy

| Phần mềm | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | 20 trở lên (đã thử 22) | đi kèm npm |
| Docker Desktop | bản mới | dùng để chạy PostgreSQL; phải **mở Docker Desktop** trước khi chạy lệnh |
| Git | bất kỳ | để clone mã nguồn |
| Trình duyệt | Chrome / Edge | |

### 1.2. Lấy mã nguồn

```powershell
git clone https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc.git
cd he-thong-van-chuyen-hoa-toc
git checkout develop
```

### 1.3. Chạy backend (cửa sổ terminal 1)

```powershell
cd backend
docker compose up -d            # bật PostgreSQL 16 ở cổng 5433
npm install
Copy-Item .env.example .env     # dùng nguyên cấu hình mẫu, không cần sửa
npm run db:deploy               # tạo 22 bảng từ 8 migration
npm run db:seed                 # tạo 4 tài khoản và danh mục mẫu
npm run start:dev
```

Chạy đúng khi terminal in ra:

```
API:     http://localhost:3000/api/v1
Swagger: http://localhost:3000/api/docs
```

### 1.4. Chạy web quản trị (terminal 2)

```powershell
cd web-admin
npm install
Copy-Item .env.example .env
npm run dev                     # http://localhost:5173
```

### 1.5. Chạy web khách hàng (terminal 3)

```powershell
cd web-customer
npm install
Copy-Item .env.example .env
npm run dev                     # http://localhost:5174
```

> Mỗi lệnh `cd` ở trên đi từ **thư mục gốc của repo**. Mở terminal mới thì phải `cd` lại vào đúng thư mục.

### 1.6. Kiểm tra sau khi chạy

| # | Kiểm tra | Kết quả mong đợi |
|---|---|---|
| 1 | Mở http://localhost:3000/api/docs | Trang Swagger hiện danh sách API |
| 2 | Mở http://localhost:5173, đăng nhập `admin@example.com` / `Password123!` | Vào được trang quản trị |
| 3 | Mở http://localhost:5174, đăng nhập `customer@example.com` / `Password123!` | Vào được trang khách hàng, thấy 1 đơn mẫu |
| 4 | Gọi một API khi chưa đăng nhập, ví dụ `GET /api/v1/orders` | Trả về 401 |

### 1.7. Tắt và chạy lại

- Tắt: nhấn `Ctrl + C` ở từng terminal, rồi `docker compose stop` trong thư mục `backend`.
- Lần sau chỉ cần `docker compose up -d` và `npm run start:dev` (backend), `npm run dev` (mỗi web). Không phải cài lại.
- Muốn xoá sạch dữ liệu và làm lại từ đầu: `npm run db:reset` (xoá DB, chạy lại migration, rồi chạy seed).

### 1.8. Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `P1000` hoặc `Can't reach database server at localhost:5433` | Docker Desktop chưa mở, hoặc chưa chạy `docker compose up -d` | Mở Docker Desktop, chạy lại `docker compose up -d` trong `backend` |
| `npm error enoent Could not read package.json` | Chạy lệnh sai thư mục (đang ở thư mục gốc) | `cd backend`, `cd web-admin` hoặc `cd web-customer` rồi chạy lại |
| `'nest' is not recognized` / `'vite' is not recognized` | Chưa chạy `npm install` trong thư mục đó | Chạy `npm install` |
| `cp : ... cannot find` hoặc lệnh `cp` lỗi trong PowerShell | Lệnh của Linux | Dùng `Copy-Item .env.example .env` |
| `running scripts is disabled on this system` | PowerShell chặn script | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Cổng 5433 / 3000 / 5173 / 5174 đã bị dùng | Có chương trình khác hoặc lần chạy trước chưa tắt | Tắt chương trình đó, hoặc đổi `PORT` trong `backend/.env` |
| Tải ảnh lên lỗi | MinIO không bật (mặc định không bật) | Không ảnh hưởng demo; nếu cần: `docker compose --profile storage up -d` |
| Web báo lỗi mạng khi đăng nhập | Backend chưa chạy, hoặc `.env` của web chưa có | Kiểm tra terminal 1, chạy `Copy-Item .env.example .env` ở thư mục web |
| Dữ liệu demo bị rối sau nhiều lần thử | | `npm run db:reset` |

---

## 2. Source code + Build

### 2.1. Mã nguồn

| Mục | Giá trị |
|---|---|
| Repository | https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc |
| Nhánh tích hợp | `develop` |
| Commit dùng cho increment cuối | [`9ee6169`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/tree/9ee6169) – Merge pull request #6 (Sprint 3) |
| Cấu trúc | `backend/` (NestJS + Prisma), `web-admin/` (React, nhân viên/quản lý/quản trị), `web-customer/` (React, khách hàng), `docs/` (tài liệu) |
| Khoá phiên bản thư viện | Có `package-lock.json` trong cả 3 thư mục |

### 2.2. Kết quả build ngày 08/12/2026

Build chạy tại commit `9ee6169`, Node 22, npm 10. Log đầy đủ nằm trong [deployment/build-20261208/](deployment/build-20261208/).

| Thành phần | Lệnh | Kết quả | Đầu ra | Log |
|---|---|---|---|---|
| Backend | `npm run build` (nest build) | ✅ Thành công, ~10 giây | `backend/dist/` (1,4 MB) | [backend-build.txt](deployment/build-20261208/backend-build.txt) |
| Backend – unit test | `npm test` | ✅ 61/61 test, 9/9 bộ test | | [backend-test.txt](deployment/build-20261208/backend-test.txt) |
| Web quản trị | `npm run build` (vite build) | ✅ Thành công, 7,8 giây | `web-admin/dist/` (1,4 MB) | [web-admin-build.txt](deployment/build-20261208/web-admin-build.txt) |
| Web khách hàng | `npm run build` (vite build) | ✅ Thành công, 6,0 giây | `web-customer/dist/` (1,1 MB) | [web-customer-build.txt](deployment/build-20261208/web-customer-build.txt) |
| Backend chạy bản build | `npm run start:prod` (node dist/main) | ✅ Khởi động, Swagger trả 200, đăng nhập được 4 vai trò | | [start-prod.txt](deployment/build-20261208/start-prod.txt) |

Ghi chú: Vite cảnh báo file JS lớn hơn 500 kB (1,37 MB với web quản trị, 1,05 MB với web khách hàng). Đây là cảnh báo về hiệu năng tải trang, không phải lỗi build. Có thể cải thiện sau bằng cách chia nhỏ theo trang (`import()` động).

### 2.3. Build tự động (CI)

Repo có 2 workflow GitHub Actions, chạy khi mở PR có sửa `backend/` hoặc `docs/`:

| Workflow | Việc làm | Kết quả trên PR #6 |
|---|---|---|
| [backend-ci.yml](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/.github/workflows/backend-ci.yml) – `validate-and-build` | cài thư viện, kiểm tra Prisma schema, build, chạy unit test | ✅ [success](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/actions/runs/47849597545/job/146734462962) |
| [design-contract-ci.yml](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/.github/workflows/design-contract-ci.yml) – `validate-design-contract` | kiểm tra OpenAPI và Postman khớp với thiết kế | ✅ [success](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/actions/runs/47849597493/job/146734463258) |

### 2.4. Các lệnh có sẵn

| Thư mục | Lệnh | Dùng để |
|---|---|---|
| backend | `npm run start:dev` | chạy khi phát triển, tự khởi động lại khi sửa code |
| backend | `npm run build` → `npm run start:prod` | build rồi chạy bản build |
| backend | `npm test` | chạy unit test |
| backend | `npm run db:deploy` / `db:seed` / `db:reset` / `db:studio` | tạo bảng / dữ liệu mẫu / làm lại DB / xem DB trên trình duyệt |
| web-admin, web-customer | `npm run dev` | chạy khi phát triển |
| web-admin, web-customer | `npm run build` → `npm run preview` | build ra `dist/` rồi xem thử bản build |

---

## 3. Môi trường Deploy

Môi trường duy nhất là **local trên máy phát triển**, theo sơ đồ [deployment-local.puml](diagrams/deployment-local.puml):

![Sơ đồ triển khai local](diagrams/png/deployment-local.png)

### 3.1. Các thành phần

| Thành phần | Công nghệ | Chạy ở | Địa chỉ |
|---|---|---|---|
| Web quản trị | React 18, Vite 6, Ant Design 5 | Vite dev server | http://localhost:5173 |
| Web khách hàng | React 18, Vite 6, Ant Design 5 | Vite dev server | http://localhost:5174 |
| Backend | NestJS 10, REST + Socket.IO | tiến trình Node.js | http://localhost:3000/api/v1 |
| Tài liệu API | Swagger | cùng backend | http://localhost:3000/api/docs |
| Cơ sở dữ liệu | PostgreSQL 16, Prisma 5.22 | container Docker `hoatoc-postgres` | localhost:5433 (trong container là 5432) |
| Lưu ảnh (tuỳ chọn) | MinIO (tương thích S3) | container Docker, chỉ bật khi dùng `--profile storage` | localhost:9000, console :9001 |

PostgreSQL mở ra cổng **5433** để không trùng PostgreSQL có sẵn trên máy (thường dùng 5432). Cấu hình ở [backend/docker-compose.yml](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/docker-compose.yml).

### 3.2. Biến môi trường

File mẫu đã có sẵn, chỉ cần sao chép thành `.env`. Các giá trị dưới đây chỉ dùng cho máy local.

**backend/.env** (mẫu: [backend/.env.example](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/.env.example))

| Biến | Giá trị local | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | cổng backend |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5433/hoatoc?schema=public` | kết nối PostgreSQL |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | chuỗi mẫu | khoá ký token đăng nhập |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | `15m` / `7d` | thời hạn token |
| `CORS_ORIGINS` | `*` | cho phép 2 web gọi API |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | `http://localhost:9000`, `hoatoc-media`, `us-east-1`, `minioadmin` | MinIO, chỉ cần khi tải ảnh |

**web-admin/.env** (mẫu: [web-admin/.env.example](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/.env.example)): `VITE_API_BASE_URL=http://localhost:3000/api/v1`, `VITE_USE_MOCK=false`.

**web-customer/.env** (mẫu: [web-customer/.env.example](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-customer/.env.example)): `VITE_API_BASE_URL=http://localhost:3000/api/v1`.

### 3.3. Máy đã dùng để kiểm tra

| Máy | Hệ điều hành | Node | PostgreSQL | Dùng cho |
|---|---|---|---|---|
| Máy của nhóm | Windows, Docker Desktop | 20+ | 16 (Docker) | chạy demo |
| Máy chạy kiểm thử tự động | Linux | 22.23 | 16 | build, unit test, API/UI/E2E test (xem [test-execution-report.md](testing/test-execution-report.md)) |

### 3.4. Môi trường server (chưa triển khai)

Nhóm đã thiết kế sẵn sơ đồ triển khai lên server ([deployment-server.puml](diagrams/deployment-server.puml)) nhưng **chưa triển khai** trong increment này, vì PB-32 có độ ưu tiên *Could* và thời gian Sprint 3 dành cho chức năng và kiểm thử. Khi triển khai server cần đổi: `JWT_*_SECRET` thành chuỗi bí mật thật, `CORS_ORIGINS` thành tên miền của 2 web, `DATABASE_URL` sang DB của server, và build 2 web bằng `npm run build` với `VITE_API_BASE_URL` trỏ về server.

---

## 4. DB + account

### 4.1. Cơ sở dữ liệu

| Mục | Giá trị |
|---|---|
| Hệ quản trị | PostgreSQL 16 |
| Tên DB | `hoatoc` |
| Tài khoản DB (local) | `postgres` / `postgres`, cổng 5433 |
| Số bảng | 22 bảng (ứng với 22 model trong [schema.prisma](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/prisma/schema.prisma)) |
| Migration | 8 migration trong [backend/prisma/migrations](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/tree/9ee6169/backend/prisma/migrations), mới nhất là `20261208090000_remove_otp_and_driver_role` |
| Thiết kế | [docs/database-design](database-design/) |

Kiểm tra ngày 08/12/2026 trên một DB trống: `npm run db:deploy` chạy đủ 8 migration ([db-deploy.txt](deployment/build-20261208/db-deploy.txt)), `npm run db:seed` chạy thành công và **chạy lần 2 vẫn thành công** vì seed dùng upsert ([db-seed.txt](deployment/build-20261208/db-seed.txt)). Sau khi chạy: 22 bảng, 8 dòng trong `_prisma_migrations`.

### 4.2. Dữ liệu mẫu (seed)

File: [backend/prisma/seed.ts](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/prisma/seed.ts)

| Dữ liệu | Số lượng | Chi tiết |
|---|---|---|
| Tài khoản | 4 | mỗi vai trò 1 tài khoản (bảng dưới) |
| Bến / kho / văn phòng | 6 | HN-01 Bến xe Hà Nội (Mỹ Đình), HCM-01 Bến xe Miền Đông, HP-01 Bến xe Lạc Long, DN-01 Bến xe Trung tâm Đà Nẵng, HN-KHO, HN-VP |
| Tuyến | 4 | HN-HCM, HN-HP, HN-DN, DN-HCM |
| Bảng giá | 4 | mỗi tuyến 1 bảng giá, hiệu lực từ 01/11/2026 |
| Xe | 3 | 29H-12345 (tải), 29B-678.90 (khách), 30F-246.80 (van) |
| Tài xế | 2 | Lê Văn C, Hoàng Văn E (chỉ là danh mục, không có tài khoản đăng nhập) |
| Đơn hàng mẫu | 1 | 1 đơn và 1 kiện của khách `customer@example.com` |

### 4.3. Tài khoản

Mật khẩu chung: **`Password123!`**. Đăng nhập bằng email hoặc số điện thoại.

| Vai trò | Email | SĐT | Đăng nhập ở | Làm được gì |
|---|---|---|---|---|
| Khách hàng | `customer@example.com` | 0900000001 | Web khách hàng :5174 | tạo đơn, xem giá, theo dõi đơn, xem thông báo |
| Nhân viên bến | `staff@example.com` | 0900000002 | Web quản trị :5173 | nhận hàng tại quầy, xếp hàng lên chuyến, chuyển trạng thái chuyến, trả hàng cho người nhận |
| Quản lý | `manager@example.com` | 0900000004 | Web quản trị :5173 | các việc của nhân viên, lập chuyến và phiếu kê, xử lý sự cố, xử lý giao thất bại, đối soát COD, thống kê |
| Quản trị viên | `admin@example.com` | 0900000005 | Web quản trị :5173 | quản lý tài khoản và danh mục (bến, tuyến, xe, tài xế, bảng giá) |

Đã thử đăng nhập cả 4 tài khoản qua API trên DB vừa tạo: cả 4 đều trả token đúng vai trò. Khách hàng mới có thể tự đăng ký trên web khách hàng.

### 4.4. Làm mới dữ liệu demo

- Trả DB về trạng thái ban đầu: `npm run db:reset` trong `backend` (xoá dữ liệu, chạy lại migration và seed).
- Xem và sửa dữ liệu trực tiếp: `npm run db:studio` (mở Prisma Studio trên trình duyệt).
- Tạo nhiều đơn ở nhiều trạng thái để demo: chạy kịch bản trong [testing/scripts/](testing/scripts/), ví dụ bộ E2E tạo đơn và đi hết vòng đời giao hàng (xem [e2e-scenarios.md](testing/e2e-scenarios.md)).

---

## 5. Link demo + account

Sản phẩm **chỉ chạy local**, nên không có link công khai. Sau khi làm theo [phần 1](#1-deployment-guide), dùng các link sau trên chính máy đó:

| Trang | Link | Tài khoản |
|---|---|---|
| Web khách hàng | http://localhost:5174 | `customer@example.com` / `Password123!` |
| Web quản trị – nhân viên | http://localhost:5173 | `staff@example.com` / `Password123!` |
| Web quản trị – quản lý | http://localhost:5173 | `manager@example.com` / `Password123!` |
| Web quản trị – quản trị viên | http://localhost:5173 | `admin@example.com` / `Password123!` |
| Tài liệu API (Swagger) | http://localhost:3000/api/docs | bấm **Authorize**, dán token lấy từ `POST /auth/login` |

Mẹo khi demo: mở web quản trị bằng các cửa sổ ẩn danh khác nhau cho nhân viên và quản lý để đăng nhập cùng lúc, như cách bộ E2E chạy.

Minh chứng sản phẩm chạy được (thay cho link công khai):

- Ảnh chụp từng bước của 4 kịch bản E2E: [testing/evidence.md](testing/evidence.md) và [testing/artifacts/RUN-20261207-02/](testing/artifacts/RUN-20261207-02/).
- Kết quả kiểm thử: [testing/test-execution-report.md](testing/test-execution-report.md) (API 105/105, E2E 4/4).

---

## 6. Traceability matrix

Ma trận truy vết nằm ở [testing/traceability-matrix.md](testing/traceability-matrix.md). Ma trận nối mỗi user story với mục backlog, API, màn hình, test case và kết quả của lần chạy RUN-20261207-02:

- 41/41 user story trong phạm vi có test case.
- 40/41 user story có toàn bộ test case Pass. Story còn lại (US-22) có 5/6 case Pass; case UI-QT12-02 Fail do lỗi hiển thị chữ "Manifest" tiếng Anh BUG-UI-001 (xem [bug-log.md](testing/bug-log.md)).

Tài liệu đi kèm: [e2e-scenarios.md](testing/e2e-scenarios.md), [regression-checklist.md](testing/regression-checklist.md).
