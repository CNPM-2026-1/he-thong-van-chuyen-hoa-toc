# Test case CAT – Danh mục: bến, tuyến, xe, tài xế, bảng giá

Phạm vi: US-07 – 11. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Thành. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **15/15 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="cat-07-01"></a>CAT-07-01 | US-07 | Không đăng nhập | Xem danh sách bến không cần đăng nhập | Có 6 bến mẫu | GET /stations | — | HTTP 200; có các bến mẫu | HTTP 200; 6 bến | **Pass** |
| <a id="cat-07-02"></a>CAT-07-02 | US-07 | MANAGER | Quản lý thêm bến mới | Mã bến chưa có | POST /stations | Mã KT-xxxx, loại BUS_STATION | HTTP 201; isActive = true | HTTP 201 / KT-757535; isActive true | **Pass** |
| <a id="cat-07-03"></a>CAT-07-03 | US-07 | MANAGER | Thêm bến trùng mã | Bến HN-01 đã có | POST /stations | code HN-01 | HTTP 409 | HTTP 409 / DUPLICATE | **Pass** |
| <a id="cat-07-04"></a>CAT-07-04 | US-07 | STAFF | Nhân viên không thêm được bến | Đăng nhập STAFF | POST /stations | Bến hợp lệ | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="cat-07-05"></a>CAT-07-05 | US-07 | MANAGER | Xóa bến là xóa mềm | Một bến mới tạo | 1. DELETE /stations/:id<br>2. GET /stations/:id | — | 1. HTTP 200/204<br>2. HTTP 404 (không còn hiển thị) | 1. HTTP 200; 2. HTTP 404 / NOT_FOUND | **Pass** |
| <a id="cat-08-01"></a>CAT-08-01 | US-08 | MANAGER | Tạo tuyến có bến đi trùng bến đến | — | POST /routes | origin = destination = HN-01 | HTTP 400 hoặc 422; không tạo tuyến | HTTP 400 / VALIDATION_ERROR | **Pass** |
| <a id="cat-08-02"></a>CAT-08-02 | US-08 | MANAGER | Tạo tuyến hợp lệ giữa hai bến | — | POST /routes | Hải Phòng → Đà Nẵng, 640 km | HTTP 201 | HTTP 201 / KT-757539 | **Pass** |
| <a id="cat-09-01"></a>CAT-09-01 | US-09 | MANAGER | Thêm xe trùng biển số | Xe 29H-12345 đã có | POST /vehicles | plateNumber 29H-12345 | HTTP 409 | HTTP 409 / DUPLICATE | **Pass** |
| <a id="cat-09-02"></a>CAT-09-02 | US-09 | MANAGER | Không gán xe đang bảo dưỡng vào chuyến | Một xe trạng thái MAINTENANCE | POST /trips với xe đó | vehicleId của xe bảo dưỡng | Bị từ chối (409/422); không tạo chuyến | HTTP 409 / VEHICLE_UNAVAILABLE | **Pass** |
| <a id="cat-10-01"></a>CAT-10-01 | US-10 | MANAGER | Thêm tài xế vào danh mục, không cần tài khoản (PB-35) | — | POST /drivers | Họ tên, SĐT, số GPLX, hạng C | HTTP 201; có fullName, phone; không có userId | HTTP 201; không có userId | **Pass** |
| <a id="cat-10-02"></a>CAT-10-02 | US-10 | MANAGER | Thêm tài xế trùng số điện thoại | Tài xế mẫu SĐT 0900000003 | POST /drivers | phone 0900000003 | HTTP 409 / DUPLICATE | HTTP 409 / DUPLICATE | **Pass** |
| <a id="cat-10-03"></a>CAT-10-03 | US-10 | MANAGER | Thêm tài xế trùng số GPLX | Tài xế mẫu GPLX B2-123456 | POST /drivers | licenseNumber B2-123456 | HTTP 409 | HTTP 409 / DUPLICATE | **Pass** |
| <a id="cat-10-04"></a>CAT-10-04 | US-10 | MANAGER | Không gán tài xế ngừng hoạt động vào chuyến | Tài xế isActive = false | POST /trips với tài xế đó | driverId ngừng hoạt động | Bị từ chối (HTTP 4xx) với thông báo tài xế không còn hoạt động; không tạo chuyến | HTTP 400 / VALIDATION_ERROR; "Tài xế không tồn tại hoặc không còn hoạt động" | **Pass** |
| <a id="cat-11-01"></a>CAT-11-01 | US-11 | MANAGER | Thêm bảng giá cho tuyến có thời gian hiệu lực | Một tuyến mới chưa có bảng giá | POST /price-rules | Phí cơ bản 20.000, 6.000 đ/kg, hệ số 1,4, phí COD 5.000 | HTTP 201 | HTTP 201 | **Pass** |
| <a id="cat-11-02"></a>CAT-11-02 | US-11 | MANAGER | Bảng giá có ngày kết thúc trước ngày bắt đầu | — | POST /price-rules | effectiveFrom 01/12, effectiveTo 01/11 | HTTP 400/422; không lưu | HTTP 400 / VALIDATION_ERROR | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
