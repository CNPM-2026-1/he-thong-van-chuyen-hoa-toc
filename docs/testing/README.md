# Integration test workspace – Linh

Phần kiểm thử của Linh:
- **TRP US-21–26:** Trip, Manifest, xếp/dỡ kiện, MISSING/DAMAGED.
- **API Integration:** assertion cho 70 request Postman gốc, chạy Newman và xuất báo cáo.
- **US-26 supplement:** collection riêng xác minh Incident tự tạo, Order INCIDENT_HOLD và Manager notification.

## Files

- `linh-test-plan.md`: test plan bám Product Backlog E5/PB-09/PB-10, test case US-21–26.
- `linh-regression-checklist.md`: regression checklist sau khi sửa bug.
- `../postman/express-delivery-api.postman_collection.json`: collection API gốc, giữ nguyên 70 request.
- `../postman/linh-trp-us26.postman_collection.json`: 16 request bổ sung cho US-26, không gộp vào con số 70.
- `../postman/local-backend-integration.postman_environment.json`: environment backend local.
- `package.json`, `run-newman.ps1`: Newman runner.
- `artifacts/`: report sinh khi chạy; file raw bị gitignore để tránh commit header/body nhạy cảm.

## Điều kiện và cách chạy

1. Mở Docker Desktop.
2. Trong `backend/`, khởi động PostgreSQL và MinIO bằng profile storage:

```powershell
docker compose --profile storage up -d
```

3. Chạy `npm install`; copy `.env.example` thành `.env`. Giữ cấu hình S3 local trong file mẫu:
   - `S3_ENDPOINT=http://localhost:9000`
   - `S3_BUCKET=hoatoc-media`
   - `S3_ACCESS_KEY_ID=minioadmin`
   - `S3_SECRET_ACCESS_KEY=minioadmin`

   Profile storage khởi động cả MinIO và service khởi tạo bucket. MinIO Console ở `http://localhost:9001`.

4. Chạy `npm run db:deploy` và `npm run db:seed`.
5. Chạy `npm run start:dev`; kiểm tra Swagger `http://localhost:3000/api/docs`.
6. Từ thư mục gốc repository:

```powershell
cd docs/testing
npm install
npm run test:local
```

Runner đăng nhập CUSTOMER/STAFF/MANAGER/ADMIN từ seed và truyền access token vào Newman ở runtime; không ghi token vào file JSON. Runner chạy tuần tự collection 70 request trước, sau đó collection US-26.

**MinIO là điều kiện để toàn bộ 70 request chạy thành công:** request Media cấp presigned upload sẽ trả `503 OBJECT_STORAGE_NOT_CONFIGURED` nếu thiếu S3_ENDPOINT/bucket/credentials.

## Lưu ý về test

- Không chạy API integration trên Prism mock. Prism chỉ xác thực schema/contract, không thực thi transaction hay trạng thái nghiệp vụ.
- Không chạy hai suite song song trên cùng DB.
- US-26 supplementary suite hủy Trip test ở bước cuối để giải phóng xe/tài xế, nhưng giữ Order/Incident test data để truy vết.
- OTP không được trả trong response API. Local backend log OTP; trường hợp OTP đúng cần kiểm tra có giám sát, không hardcode OTP vào collection.
- Không đưa access token, refresh token, mật khẩu, OTP hoặc PII không cần thiết vào evidence/report đã commit.
- Mọi case khởi tạo ở Not Run; chỉ cập nhật Pass sau khi có Newman result hoặc evidence thực tế.
