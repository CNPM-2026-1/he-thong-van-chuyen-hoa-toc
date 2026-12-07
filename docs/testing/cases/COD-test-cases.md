# Test case COD – Tiền thu hộ, đối soát

Phạm vi: US-33, 34. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Vinh. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **6/6 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="cod-33-01"></a>COD-33-01 | US-33 | MANAGER | Quản lý xem giao dịch COD theo chuyến | Chuyến có 1 đơn đã giao, COD 300.000 | GET /cod/transactions?tripId= | tripId | HTTP 200; 1 giao dịch có mã vận đơn, mã chuyến, tên nhân viên thu | HTTP 200; HT20261207087655, KT-757644, Tran Thi B, 300000 | **Pass** |
| <a id="cod-33-02"></a>COD-33-02 | US-33 | STAFF | Nhân viên không xem được giao dịch COD | Đăng nhập STAFF | GET /cod/transactions | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="cod-34-01"></a>COD-34-01 | US-34 | MANAGER | Đối soát khớp tiền | Chuyến có giao dịch 300.000 chờ đối soát | 1. POST /cod/reconciliations<br>2. GET giao dịch | countedAmountVnd 300.000 | 1. HTTP 201, MATCHED, chênh lệch 0<br>2. Giao dịch RECONCILED | HTTP 201; MATCHED, chênh 0; giao dịch RECONCILED | **Pass** |
| <a id="cod-34-02"></a>COD-34-02 | US-34 | MANAGER | Đối soát lệch tiền | Chuyến có giao dịch 300.000 chờ đối soát | POST /cod/reconciliations | countedAmountVnd 280.000, ghi chú lý do | HTTP 201; MISMATCH_PENDING_REVIEW, chênh −20.000; giao dịch vẫn PENDING_REMITTANCE | HTTP 201; MISMATCH_PENDING_REVIEW, chênh -20000; giao dịch PENDING_REMITTANCE | **Pass** |
| <a id="cod-34-03"></a>COD-34-03 | US-34 | MANAGER | Đối soát lại giao dịch đã đối soát | Giao dịch đã RECONCILED | POST /cod/reconciliations lần hai (khóa mới) | Cùng transactionIds | HTTP 409 / COD_TRANSACTION_NOT_RECONCILABLE | HTTP 409 / COD_TRANSACTION_NOT_RECONCILABLE | **Pass** |
| <a id="cod-34-04"></a>COD-34-04 | US-34 | MANAGER | Xem lịch sử đối soát của chuyến | Chuyến đã có 1 phiếu đối soát | GET /cod/reconciliations?tripId= | tripId | HTTP 200; 1 phiếu có mã chuyến, người đối soát, số giao dịch | HTTP 200; KT-757656, Pham Van D, 1 giao dịch | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
