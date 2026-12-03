# Postman & Newman

## Collections

- `express-delivery-api.postman_collection.json`: bộ API gốc **70 request**, giữ nguyên số lượng.
- `linh-trp-us26.postman_collection.json`: **16 request bổ sung** cho US-26, kiểm tra MISSING/DAMAGED, Incident tự tạo, Order INCIDENT_HOLD và thông báo quản lý.
- `Local - Backend Integration`: dùng backend NestJS + PostgreSQL đã migrate/seed, base URL `http://localhost:3000/api/v1`.
- `Local - Prism Mock`: chỉ kiểm tra schema; Prism không thực thi nghiệp vụ hay ghi dữ liệu.
- `Server - Staging`: chỉ dùng khi nhóm có URL staging thật và tài khoản test riêng.

## Chuẩn bị môi trường local

Để request Media trong bộ 70 request hoạt động, hãy bật cả PostgreSQL và MinIO từ `backend/`:

```powershell
docker compose --profile storage up -d
```

Đảm bảo `.env` có các cấu hình S3 local theo `.env.example`: `S3_ENDPOINT=http://localhost:9000`, `S3_BUCKET=hoatoc-media`, `S3_ACCESS_KEY_ID=minioadmin`, `S3_SECRET_ACCESS_KEY=minioadmin`. Profile storage khởi tạo bucket tự động. Nếu không có MinIO/config này, endpoint presigned upload sẽ trả `503 OBJECT_STORAGE_NOT_CONFIGURED`.

## Chạy Newman

Từ repository root:

```powershell
cd docs/testing
npm install
npm run test:local
```

Runner tự đăng nhập CUSTOMER/STAFF/MANAGER/ADMIN seed, truyền token vào Newman mà không ghi token vào environment JSON, rồi lần lượt chạy:
1. Collection 70 request API gốc.
2. Collection US-26 bổ sung.

Report CLI/JSON/JUnit/HTML được ghi riêng cho từng suite trong `docs/testing/artifacts/`.

## Assertion và dữ liệu test

- Mỗi request kiểm tra expected HTTP status, response time, JSON; response lỗi kiểm tra envelope `{ code, message }`.
- Collection gốc có assertion cho US-22 (Order WAITING_FOR_DISPATCH), US-23 (Manifest loadedItems/totalItems), US-24 (state transition), US-25 (AT_DESTINATION).
- Collection US-26 tạo hai Order/Package và một Trip test, đánh dấu một kiện MISSING và một kiện DAMAGED sau khi LOADED; kiểm tra Incident, INCIDENT_HOLD và manager notifications; Trip test được hủy ở bước cuối để cho phép chạy lại.
- Tài khoản seed và mật khẩu local nằm trong `backend/prisma/seed.ts`/README backend; không dùng credential mẫu cho server thật.
- POST tạo/cập nhật cần Idempotency-Key UUID. Retry cùng key/payload trả kết quả cũ; reuse key với payload khác trả 409 IDEMPOTENCY_KEY_REUSED.

## OTP

API không trả OTP trong response. Local development ghi OTP vào log backend; Newman chỉ kiểm tra nhánh OTP sai. Kiểm tra OTP đúng phải đọc mã còn hiệu lực từ log và chạy supervised manual case; không lưu OTP vào report/evidence.

## Lưu report

Không commit raw Newman report mặc định vì response/header có thể chứa dữ liệu nhạy cảm. Khi cần chia sẻ evidence, che token/OTP/PII và dùng tên file theo Case ID. Không sửa expected status chỉ để biến Fail thành Pass.
