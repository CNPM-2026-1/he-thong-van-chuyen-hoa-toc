# Postman & Newman

## Collection

- Collection: `express-delivery-api.postman_collection.json` — giữ đủ **70 request**.
- `Local - Prism Mock`: chỉ kiểm tra OpenAPI/schema; Prism trả dữ liệu giả, không thực thi nghiệp vụ, không ghi DB.
- `Local - Backend Integration`: dùng backend NestJS và PostgreSQL đã migrate + seed, base URL `http://localhost:3000/api/v1`.
- `Server - Staging`: chỉ dùng khi nhóm có URL staging thật và tài khoản test riêng.

## Kiểm tra 70 request

Mỗi request có kiểm tra kết quả (HTTP status mong đợi, response time, JSON và error envelope khi là lỗi). Các request chính còn có assertion nghiệp vụ và lưu các ID trả về để dùng cho các request kế tiếp.

Để chạy test thật trên backend local, dùng PowerShell từ thư mục gốc repository:

```powershell
cd docs/testing
npm install
npm run test:local
```

Script `run-newman.ps1` sẽ:
1. Kiểm tra backend `/api/v1` đã chạy.
2. Đăng nhập 4 tài khoản seed CUSTOMER/STAFF/MANAGER/ADMIN để lấy access token; token chỉ truyền vào tiến trình Newman, không ghi vào file environment hay commit.
3. Chạy collection với `Local - Backend Integration`.
4. Xuất CLI, JSON, JUnit XML và HTML report vào `docs/testing/artifacts/`.

Tài khoản seed lấy từ `backend/prisma/seed.ts`; mật khẩu local mặc định `Password123!`. Không dùng tài khoản/mật khẩu mẫu cho server thật.

## Lưu ý về luồng OTP

API **không trả OTP trong response**. Local development log OTP ở cửa sổ backend theo cấu hình `SmsService`. Newman tự kiểm tra trường hợp OTP sai; để kiểm thử giao hàng thành công bằng OTP đúng, nhân viên test phải đọc OTP từ log backend rồi chạy test case thủ công (xem `linh-test-plan.md`). Không ghi mã OTP thật vào report hoặc evidence đã chia sẻ.

## Kiểm tra lỗi và retry

- Không sửa status mong đợi chỉ để biến Fail thành Pass. Ghi bug ID, request/case ID, actual response và evidence.
- Khi dev sửa bug, reset/seed DB theo hướng dẫn nhóm, chạy lại các case Fail, sau đó chạy regression suite.
- Không dùng chung một Newman run song song trên cùng database vì các request thay đổi trạng thái phụ thuộc nhau.
- Newman hỗ trợ các reporter CLI/JSON/JUnit; HTML report dùng plugin `newman-reporter-htmlextra`.