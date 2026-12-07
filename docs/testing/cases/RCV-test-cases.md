# Test case RCV – Tiếp nhận tại quầy bến gửi

Phạm vi: US-18 – 20. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Thành. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **6/6 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="rcv-18-01"></a>RCV-18-01 | US-18 | STAFF | Nhân viên tìm đơn theo mã vận đơn | Có đơn PENDING_RECEIPT | GET /orders?search=<mã vận đơn> | trackingCode | HTTP 200; đúng 1 đơn | HTTP 200; 1 kết quả | **Pass** |
| <a id="rcv-19-01"></a>RCV-19-01 | US-19 | STAFF | Tiếp nhận tại đúng bến gửi, cân lại và tính lại cước | Đơn khai 2 kg, PENDING_RECEIPT | POST /orders/:id/receipt | Cân thực tế 3 kg, bến HN-01 | HTTP 200; RECEIVED; cước tính theo 3 kg | HTTP 200; RECEIVED; cước 81000 → 99000 | **Pass** |
| <a id="rcv-19-02"></a>RCV-19-02 | US-19 | STAFF | Tiếp nhận sai bến gửi | Đơn gửi từ HN-01 | POST /orders/:id/receipt | receivedAtStationId = HP-01 | HTTP 422; đơn vẫn PENDING_RECEIPT | HTTP 422 / STATION_MISMATCH; đơn PENDING_RECEIPT | **Pass** |
| <a id="rcv-19-03"></a>RCV-19-03 | US-19 | CUSTOMER | Khách không tự tiếp nhận đơn | Đơn PENDING_RECEIPT | POST /orders/:id/receipt bằng CUSTOMER | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="rcv-20-01"></a>RCV-20-01 | US-20 | STAFF | Bấm tiếp nhận hai lần cùng Idempotency-Key không tạo dữ liệu trùng | Đơn PENDING_RECEIPT | Gửi POST /receipt hai lần với cùng khóa | Cùng Idempotency-Key | Cả hai lần HTTP 200, cùng kết quả; lịch sử chỉ có 1 dòng RECEIVED | 1. HTTP 200; 2. HTTP 200; 1 dòng lịch sử RECEIVED | **Pass** |
| <a id="rcv-20-02"></a>RCV-20-02 | US-20 | STAFF | Cùng khóa nhưng nội dung khác bị từ chối | Đã tiếp nhận với khóa K | Gửi lại khóa K với cân nặng khác | Cùng Idempotency-Key, actualWeightGrams khác | HTTP 409 / IDEMPOTENCY_KEY_REUSED (hoặc tương đương) | HTTP 409 / IDEMPOTENCY_KEY_REUSED | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
