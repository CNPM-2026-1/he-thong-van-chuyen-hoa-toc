# Integration test workspace

Phần test của Linh:
- TRP: chuyến xe, phiếu kê, xếp/dỡ kiện – US-21–26.
- API Integration: kiểm tra kết quả cho đủ 70 request trong Postman collection, chạy Newman và xuất báo cáo.

Files:
- `linh-test-plan.md`: test plan + test case chi tiết US-21–26.
- `linh-regression-checklist.md`: checklist regression sau khi sửa bug.
- `package.json`, `run-newman.ps1`: runner Newman local.
- `artifacts/`: báo cáo sinh khi chạy, bị gitignore để không commit raw headers/body.

## Điều kiện trước khi chạy

1. Mở Docker Desktop.
2. Trong `backend/`: `docker compose up -d`.
3. Cài dependencies backend: `npm install`.
4. Copy `.env.example` thành `.env`, giữ `DATABASE_URL` local ở cổng 5433.
5. Chạy `npm run db:deploy`, `npm run db:seed`.
6. Chạy `npm run start:dev`; kiểm tra Swagger ở `http://localhost:3000/api/docs`.
7. Từ `docs/testing/`, chạy `npm install`, sau đó `npm run test:local`.

Runner thực hiện login role seed CUSTOMER/STAFF/MANAGER/ADMIN; access token chỉ được truyền qua command arguments ở runtime, không ghi vào JSON environment.

## Chú ý

- Không chạy collection tích hợp nghiệp vụ trên Prism mock. Prism chỉ kiểm tra cấu trúc contract.
- Chạy theo thứ tự tuần tự trên một DB sạch/seed; các thao tác ghi sẽ thay đổi trạng thái và một số request có chủ ý tạo negative result.
- API không trả OTP. Local backend ghi mã OTP ở log; kiểm thử OTP đúng phải nhập mã đang hiệu lực bằng thao tác supervised, không hardcode OTP vào collection.
- Không đưa access token, refresh token, mật khẩu, OTP hoặc dữ liệu cá nhân vào evidence/report đã commit.
- Không đánh dấu bất kỳ test nào Pass trước khi có kết quả Newman hoặc evidence kiểm thử thực tế.
