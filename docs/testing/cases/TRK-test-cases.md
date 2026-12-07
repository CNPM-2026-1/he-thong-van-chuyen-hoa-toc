# Test case TRK – Tra cứu, theo dõi, thông báo

Phạm vi: US-38 – 40. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Ninh. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **5/5 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="trk-38-01"></a>TRK-38-01 | US-38 | Không đăng nhập | Tra cứu công khai theo mã vận đơn | Đơn đã tiếp nhận | GET /public/tracking/:code | trackingCode | HTTP 200; có trạng thái, dòng thời gian; tên người nhận bị che; không có SĐT, địa chỉ | HTTP 200; RECEIVED ("Bến gửi đã tiếp nhận"); người nhận "N**** N*** Thu"; không lộ SĐT | **Pass** |
| <a id="trk-38-02"></a>TRK-38-02 | US-38 | Không đăng nhập | Tra cứu mã vận đơn không tồn tại | — | GET /public/tracking/HT000000000000 | Mã không có | HTTP 404 | HTTP 404 / NOT_FOUND | **Pass** |
| <a id="trk-39-01"></a>TRK-39-01 | US-39 | CUSTOMER | Khách xem dòng thời gian đơn của mình | Đơn đã qua tiếp nhận và xếp chuyến | GET /orders/:id/tracking | — | HTTP 200; dòng thời gian theo thứ tự: PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH | HTTP 200; PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH | **Pass** |
| <a id="trk-40-01"></a>TRK-40-01 | US-40 | CUSTOMER | Khách nhận thông báo khi bến gửi nhận hàng | Khách mới có đơn PENDING_RECEIPT | 1. Nhân viên tiếp nhận<br>2. Khách GET /notifications | — | Có thông báo chứa mã vận đơn | HTTP 200; 1 thông báo; "Bến gửi đã tiếp nhận hàng" | **Pass** |
| <a id="trk-40-02"></a>TRK-40-02 | US-40 | CUSTOMER | Đánh dấu thông báo đã đọc | Khách có thông báo chưa đọc | PATCH /notifications/:id/read | — | HTTP 200; readAt có giá trị | HTTP 200; readAt 2026-12-07T18:06:06.576Z | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
