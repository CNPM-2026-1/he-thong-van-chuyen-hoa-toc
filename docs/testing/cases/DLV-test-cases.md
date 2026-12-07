# Test case DLV – Trả hàng tại quầy bến nhận, hoàn hàng

Phạm vi: US-27, 29 – 32. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Kiên. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **13/13 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="dlv-27-01"></a>DLV-27-01 | US-27 | STAFF | Nhân viên bắt đầu trả hàng khi người nhận tới quầy | Đơn AT_DESTINATION | POST /orders/:id/delivery/start | — | HTTP 200; đơn OUT_FOR_DELIVERY | HTTP 200; đơn OUT_FOR_DELIVERY | **Pass** |
| <a id="dlv-27-02"></a>DLV-27-02 | US-27 | STAFF | Bắt đầu trả hàng khi đơn chưa đến bến | Đơn IN_TRANSIT | POST /orders/:id/delivery/start | — | HTTP 409 | HTTP 409 / ORDER_NOT_AT_DESTINATION | **Pass** |
| <a id="dlv-27-03"></a>DLV-27-03 | US-27 | CUSTOMER | Khách không tự bắt đầu trả hàng | Đơn AT_DESTINATION | POST /delivery/start bằng CUSTOMER | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="dlv-29-01"></a>DLV-29-01 | US-29 | STAFF | Xác nhận đã trả hàng với COD đúng | Đơn OUT_FOR_DELIVERY, COD 300.000 | 1. POST /delivery/confirm<br>2. GET đơn<br>3. GET /cod/transactions (MANAGER) | codCollectedVnd 300.000, tên người nhận | 1. HTTP 200, actorId = nhân viên<br>2. DELIVERED<br>3. Có giao dịch 300.000 PENDING_REMITTANCE | HTTP 200; đơn DELIVERED; giao dịch 300000 PENDING_REMITTANCE | **Pass** |
| <a id="dlv-29-02"></a>DLV-29-02 | US-29 | STAFF | Nhập số tiền COD khác COD của đơn | Đơn OUT_FOR_DELIVERY, COD 300.000 | POST /delivery/confirm | codCollectedVnd 250.000 | HTTP 409 / COD_AMOUNT_MISMATCH; đơn vẫn OUT_FOR_DELIVERY | HTTP 409 / COD_AMOUNT_MISMATCH; đơn OUT_FOR_DELIVERY | **Pass** |
| <a id="dlv-29-03"></a>DLV-29-03 | US-29 | STAFF | Gửi kèm trường otp cũ bị từ chối (PB-34) | Đơn OUT_FOR_DELIVERY | POST /delivery/confirm có trường otp | otp "123456" | HTTP 400 / VALIDATION_ERROR | HTTP 400 / VALIDATION_ERROR | **Pass** |
| <a id="dlv-29-04"></a>DLV-29-04 | US-28 (đã loại) | STAFF | API gửi OTP đã bị gỡ (PB-34) | Đơn AT_DESTINATION | POST /orders/:id/delivery/otp | — | HTTP 404 | HTTP 404 / NOT_FOUND | **Pass** |
| <a id="dlv-29-05"></a>DLV-29-05 | US-29 | STAFF | Trả hàng đơn không thu hộ | Đơn COD = 0, OUT_FOR_DELIVERY | POST /delivery/confirm không gửi COD | Tên người nhận | HTTP 200; DELIVERED; không phát sinh giao dịch COD | HTTP 200; 0 giao dịch COD | **Pass** |
| <a id="dlv-30-01"></a>DLV-30-01 | US-30 | STAFF | Ghi nhận trả hàng không thành | Đơn OUT_FOR_DELIVERY | POST /delivery/failed | reasonCode RECIPIENT_ABSENT | HTTP 200; đơn DELIVERY_FAILED | HTTP 200; đơn DELIVERY_FAILED | **Pass** |
| <a id="dlv-31-01"></a>DLV-31-01 | US-31 | MANAGER | Quản lý cho trả lại lần nữa | Đơn DELIVERY_FAILED | POST /delivery/retry | Ghi chú hẹn lại | HTTP 200; đơn OUT_FOR_DELIVERY | HTTP 200; đơn OUT_FOR_DELIVERY | **Pass** |
| <a id="dlv-31-02"></a>DLV-31-02 | US-31 | STAFF | Nhân viên không tự cho trả lại | Đơn DELIVERY_FAILED | POST /delivery/retry bằng STAFF | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="dlv-32-01"></a>DLV-32-01 | US-32 | MANAGER | Hoàn hàng về bến gửi | Đơn DELIVERY_FAILED | 1. POST /orders/:id/return<br>2. POST /orders/:id/return/complete | Lý do; ghi chú xác nhận | 1. RETURNING<br>2. RETURNED | 1. HTTP 200 → RETURNING; 2. HTTP 200 → RETURNED | **Pass** |
| <a id="dlv-32-02"></a>DLV-32-02 | US-32 | MANAGER | Không hoàn hàng đơn đã giao | Đơn DELIVERED | POST /orders/:id/return | — | HTTP 409 | HTTP 409 / ORDER_NOT_RETURNABLE | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
