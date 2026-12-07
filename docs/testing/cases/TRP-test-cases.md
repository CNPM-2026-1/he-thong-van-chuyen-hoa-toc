# Test case TRP – Chuyến xe, phiếu kê, xếp/dỡ kiện

Phạm vi: US-21 – 26. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Linh. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **15/15 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="trp-21-01"></a>TRP-21-01 | US-21 | MANAGER | Quản lý lập chuyến với tài xế từ danh mục | Xe và tài xế rảnh | POST /trips | Tuyến HN–HCM, xe, tài xế, giờ đi/đến | HTTP 201; trạng thái PLANNED | HTTP 201 / KT-757558; PLANNED | **Pass** |
| <a id="trp-21-02"></a>TRP-21-02 | US-21 | MANAGER | Xe đã có chuyến trùng giờ | Xe đã được gán một chuyến PLANNED cùng khung giờ | POST /trips lần hai với cùng xe | Cùng vehicleId, tài xế khác | HTTP 409 | HTTP 409 / TRIP_ASSIGNMENT_CONFLICT; "Xe hoặc tài xế đang được phân công vào một chuyến có lịch trùng" | **Pass** |
| <a id="trp-21-03"></a>TRP-21-03 | US-21 | STAFF | Nhân viên không lập được chuyến | Đăng nhập STAFF | POST /trips | Chuyến hợp lệ | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="trp-22-01"></a>TRP-22-01 | US-22 | MANAGER | Gán đơn đã tiếp nhận vào phiếu kê | Đơn RECEIVED 2 kiện; chuyến PLANNED cùng tuyến | 1. POST /trips/:id/manifest/items<br>2. GET phiếu kê, GET đơn | orderId | 2 dòng phiếu kê PENDING_LOAD; đơn WAITING_FOR_DISPATCH ("Chờ xuất bến") | HTTP 201; 2 dòng PENDING_LOAD; đơn WAITING_FOR_DISPATCH | **Pass** |
| <a id="trp-22-02"></a>TRP-22-02 | US-22 | MANAGER | Gán đơn chưa được tiếp nhận vào phiếu kê | Đơn PENDING_RECEIPT | POST /trips/:id/manifest/items | orderId | HTTP 409/422; phiếu kê không đổi | HTTP 409 / ORDER_NOT_READY_FOR_DISPATCH | **Pass** |
| <a id="trp-22-03"></a>TRP-22-03 | US-22 | MANAGER | Gán đơn khác tuyến vào phiếu kê | Đơn HN → HP đã tiếp nhận; chuyến tuyến HN–HCM | POST /trips/:id/manifest/items | orderId đơn HN → HP | HTTP 409/422 | HTTP 409 / ROUTE_MISMATCH | **Pass** |
| <a id="trp-22-04"></a>TRP-22-04 | US-22 | STAFF | Nhân viên không gán đơn vào phiếu kê | Đơn RECEIVED, chuyến PLANNED | POST /trips/:id/manifest/items bằng STAFF | orderId | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="trp-23-01"></a>TRP-23-01 | US-23 | STAFF | Nhân viên xếp từng kiện lên xe | Chuyến BOARDING, 2 kiện PENDING_LOAD | PATCH /manifest/items/:id status LOADED cho từng kiện | — | HTTP 200; cả 2 kiện LOADED | HTTP 200, HTTP 200; 2/2 LOADED | **Pass** |
| <a id="trp-24-01"></a>TRP-24-01 | US-24 | MANAGER | Xuất bến khi còn kiện chưa xếp | Chuyến BOARDING, 1/2 kiện LOADED | PATCH /trips/:id/status DISPATCHED | — | HTTP 409 / MANIFEST_NOT_READY; chuyến vẫn BOARDING | HTTP 409 / MANIFEST_NOT_READY | **Pass** |
| <a id="trp-24-02"></a>TRP-24-02 | US-24 | STAFF | Nhân viên không đổi được trạng thái chuyến | Chuyến PLANNED | PATCH /trips/:id/status BOARDING bằng STAFF | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="trp-24-03"></a>TRP-24-03 | US-24 | MANAGER | Chuyển trạng thái chuyến nhảy bước | Chuyến PLANNED | PATCH status DISPATCHED (bỏ qua BOARDING) | — | HTTP 409; chuyến vẫn PLANNED | HTTP 409 / INVALID_TRIP_STATUS_TRANSITION | **Pass** |
| <a id="trp-24-04"></a>TRP-24-04 | US-24 | MANAGER | Xe bắt đầu chạy thì mọi đơn trên xe sang Đang vận chuyển | Chuyến DISPATCHED, đủ kiện LOADED | PATCH status IN_TRANSIT | — | HTTP 200; đơn IN_TRANSIT | đơn IN_TRANSIT | **Pass** |
| <a id="trp-25-01"></a>TRP-25-01 | US-25 | STAFF | Dỡ kiện khi chuyến chưa đến bến | Chuyến IN_TRANSIT | PATCH /manifest/items/:id UNLOADED | — | HTTP 409 | HTTP 409 / TRIP_NOT_ARRIVED | **Pass** |
| <a id="trp-25-02"></a>TRP-25-02 | US-25 | STAFF | Dỡ đủ kiện thì đơn sang Đã đến bến nhận | Chuyến ARRIVED, đơn 2 kiện | Dỡ lần lượt 2 kiện | — | Sau kiện 1 đơn vẫn IN_TRANSIT; sau kiện 2 đơn AT_DESTINATION | sau kiện 1: IN_TRANSIT; sau kiện 2: AT_DESTINATION | **Pass** |
| <a id="trp-26-01"></a>TRP-26-01 | US-26 | STAFF | Kiện thất lạc khi dỡ tự tạo sự cố và tạm giữ đơn | Chuyến ARRIVED | 1. PATCH kiện MISSING<br>2. GET đơn, GET /incidents | Ghi chú "Không thấy kiện" | Đơn INCIDENT_HOLD; có sự cố LOST_PACKAGE gắn đơn | HTTP 200; đơn INCIDENT_HOLD; sự cố LOST_PACKAGE | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
