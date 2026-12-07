# Test case INC – Sự cố

Phạm vi: US-35 – 37. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Vinh. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **9/9 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="inc-35-01"></a>INC-35-01 | US-35 | MANAGER | Quản lý báo sự cố cho chuyến | Chuyến đang chạy | POST /incidents | type DELAY, severity MEDIUM, tripId | HTTP 201; trạng thái OPEN; phản hồi có tripCode | HTTP 201; OPEN; tripCode KT-757659 | **Pass** |
| <a id="inc-35-02"></a>INC-35-02 | US-35 | MANAGER | Báo sự cố gắn với đơn thì đơn bị tạm giữ | Đơn IN_TRANSIT trên chuyến | 1. POST /incidents có orderId<br>2. GET đơn | type DAMAGED_PACKAGE, orderId, tripId | HTTP 201; đơn INCIDENT_HOLD; phản hồi có trackingCode | HTTP 201; đơn INCIDENT_HOLD | **Pass** |
| <a id="inc-35-03"></a>INC-35-03 | US-35 | STAFF | Nhân viên không báo sự cố qua trang Sự cố | Đăng nhập STAFF | POST /incidents | Sự cố hợp lệ | HTTP 403 (nhân viên báo thiếu/hỏng qua phiếu kê, TRP-26-01) | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="inc-35-04"></a>INC-35-04 | US-35 | MANAGER | Báo sự cố không chọn chuyến hay đơn | — | POST /incidents | Không có tripId, orderId | HTTP 400/422 | HTTP 400 / VALIDATION_ERROR | **Pass** |
| <a id="inc-35-05"></a>INC-35-05 | US-35 | MANAGER | Báo sự cố cho đơn không thuộc chuyến đã chọn | Đơn trên chuyến A; chọn chuyến B | POST /incidents | orderId của chuyến A, tripId chuyến B | HTTP 409/422 | HTTP 409 / ORDER_NOT_IN_TRIP_MANIFEST | **Pass** |
| <a id="inc-36-01"></a>INC-36-01 | US-36 | MANAGER | Xử lý xong sự cố, cho đơn tiếp tục vận chuyển | Đơn AT_DESTINATION bị tạm giữ do sự cố | PATCH /incidents/:id status RESOLVED, orderResolution RESUME | Cách xử lý | HTTP 200; sự cố RESOLVED; đơn trở về AT_DESTINATION | HTTP 200; sự cố RESOLVED; đơn AT_DESTINATION | **Pass** |
| <a id="inc-36-02"></a>INC-36-02 | US-36 | MANAGER | Không sửa sự cố đã xử lý xong | Sự cố RESOLVED | PATCH /incidents/:id status IN_PROGRESS | — | HTTP 409 | HTTP 409 / INCIDENT_ALREADY_CLOSED | **Pass** |
| <a id="inc-36-03"></a>INC-36-03 | US-36 | MANAGER | Xử lý xong sự cố, hoàn hàng về bến gửi | Đơn bị tạm giữ do sự cố | PATCH status RESOLVED, orderResolution RETURN | Cách xử lý | HTTP 200; đơn RETURNING | HTTP 200; đơn RETURNING | **Pass** |
| <a id="inc-37-01"></a>INC-37-01 | US-37 | MANAGER | Quản lý nhận thông báo khi có sự cố | — | 1. Báo sự cố<br>2. Quản lý GET /notifications | — | Có thông báo mới về sự cố vừa báo | HTTP 200; "Có sự cố vận hành mới" | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
