# Test case ORD – Tính cước, đặt đơn, hủy đơn

Phạm vi: US-12 – 17. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Mạnh. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **15/15 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="ord-12-01"></a>ORD-12-01 | US-12 | Không đăng nhập | Tính thử cước Tiêu chuẩn không cần đăng nhập | Bảng giá HN–HCM: 30.000 + 12.000 đ/kg | POST /pricing/quotes | 2 kg, STANDARD, không COD | HTTP 200; tổng 54.000 đ (30.000 + 2 × 12.000) | HTTP 200; tổng 54000 | **Pass** |
| <a id="ord-12-02"></a>ORD-12-02 | US-12 | Không đăng nhập | Tính cước Hỏa tốc có thu hộ | Hệ số hỏa tốc 1,5; phí COD 10.000 | POST /pricing/quotes | 2 kg, EXPRESS, COD 500.000 | HTTP 200; tổng 91.000 đ ((30.000 + 24.000) × 1,5 + 10.000) | HTTP 200; tổng 91000 | **Pass** |
| <a id="ord-12-03"></a>ORD-12-03 | US-12 | Không đăng nhập | Tính cước tuyến chưa có bảng giá | Tuyến mới chưa có bảng giá hiệu lực | POST /pricing/quotes | routeId tuyến mới | Báo lỗi rõ ràng (404/422), không trả giá | HTTP 422 / PRICE_RULE_NOT_FOUND; "Tuyến đường chưa có bảng giá đang có hiệu lực" | **Pass** |
| <a id="ord-13-01"></a>ORD-13-01 | US-13 | CUSTOMER | Khách tạo đơn hợp lệ | Tuyến HN–HCM có bảng giá | POST /orders | 2 kiện, 2 kg, EXPRESS, COD 300.000 | HTTP 201; trạng thái PENDING_RECEIPT; có trackingCode, cước 81.000 + phí COD 10.000 = 91.000; packageCount 2 | HTTP 201; PENDING_RECEIPT; HT20261207115409; cước 91000; packageCount 2 | **Pass** |
| <a id="ord-13-02"></a>ORD-13-02 | US-13 | CUSTOMER | Tạo đơn giữa hai bến không có tuyến | Không có tuyến HCM → HN | POST /orders | Bến gửi HCM-01, bến nhận HN-01 | HTTP 422 kèm thông báo không có tuyến | HTTP 422 / ROUTE_NOT_AVAILABLE; "Chưa có tuyến vận chuyển đang hoạt động giữa bến gửi và bến nhận" | **Pass** |
| <a id="ord-13-03"></a>ORD-13-03 | US-13 | CUSTOMER | Tạo đơn với cân nặng 0 và số kiện 0 | — | POST /orders | weightGrams 0, packageCount 0 | HTTP 400 / VALIDATION_ERROR | HTTP 400 / VALIDATION_ERROR | **Pass** |
| <a id="ord-13-04"></a>ORD-13-04 | US-13 | STAFF | Nhân viên không tạo đơn thay khách qua API khách | Đăng nhập STAFF | POST /orders | Đơn hợp lệ | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="ord-15-01"></a>ORD-15-01 | US-15 | CUSTOMER | Mã vận đơn duy nhất, mỗi kiện có mã kiện và mã QR riêng | — | 1. Tạo 2 đơn (đơn 1 có 3 kiện)<br>2. Tiếp nhận, gán đơn 1 vào phiếu kê, đọc phiếu kê | Đơn 1: 3 kiện | Hai mã vận đơn khác nhau; phiếu kê có 3 kiện mã PK-<mã vận đơn>-01..03; bảng packages có 3 mã QR khác nhau | HT20261207574970 ≠ HT20261207199059; mã kiện PK-HT20261207574970-01, PK-HT20261207574970-02, PK-HT20261207574970-03; 3 mã QR | **Pass** |
| <a id="ord-16-01"></a>ORD-16-01 | US-16 | CUSTOMER | Khách chỉ thấy đơn của mình | Khách mới đăng ký, chưa có đơn; khách mẫu đã có đơn | 1. Khách mới tạo 1 đơn<br>2. GET /orders | — | Danh sách chỉ có 1 đơn của khách mới | HTTP 200; total 1 | **Pass** |
| <a id="ord-16-02"></a>ORD-16-02 | US-16 | CUSTOMER | Khách xem đơn của người khác | Đơn thuộc khách mẫu | Khách khác GET /orders/:id | orderId của khách mẫu | HTTP 403 hoặc 404; không trả dữ liệu đơn | HTTP 404 / NOT_FOUND | **Pass** |
| <a id="ord-16-03"></a>ORD-16-03 | US-16 | CUSTOMER | Lọc danh sách đơn theo trạng thái | Khách có đơn ở nhiều trạng thái | GET /orders?status=CANCELLED | status CANCELLED | Mọi đơn trả về đều CANCELLED | HTTP 200; 1 đơn, đều CANCELLED | **Pass** |
| <a id="ord-17-01"></a>ORD-17-01 | US-17 | CUSTOMER | Khách hủy đơn chưa mang ra bến | Đơn PENDING_RECEIPT | POST /orders/:id/cancel | Lý do "Đổi ý" | HTTP 200; đơn CANCELLED | HTTP 200; CANCELLED | **Pass** |
| <a id="ord-17-02"></a>ORD-17-02 | US-17 | CUSTOMER | Khách hủy đơn đã được bến tiếp nhận | Đơn RECEIVED | POST /orders/:id/cancel | — | HTTP 409; đơn vẫn RECEIVED | HTTP 409 / ORDER_NOT_CANCELLABLE; đơn RECEIVED | **Pass** |
| <a id="ord-17-03"></a>ORD-17-03 | US-17 | MANAGER | Quản lý hủy đơn đã tiếp nhận nhưng chưa lên phiếu kê | Đơn RECEIVED, chưa vào phiếu kê | POST /orders/:id/cancel | Lý do | HTTP 200; đơn CANCELLED | HTTP 200; CANCELLED | **Pass** |
| <a id="ord-17-04"></a>ORD-17-04 | US-17 | MANAGER | Quản lý hủy đơn đã lên phiếu kê | Đơn WAITING_FOR_DISPATCH | POST /orders/:id/cancel | — | HTTP 409 | HTTP 409 / ORDER_NOT_CANCELLABLE | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
