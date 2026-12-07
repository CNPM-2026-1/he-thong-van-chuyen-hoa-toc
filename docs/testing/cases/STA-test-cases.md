# Test case STA – Thống kê

Phạm vi: US-42, 43. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Hùng. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **4/4 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="sta-42-01"></a>STA-42-01 | US-42 | MANAGER | Quản lý xem số liệu tổng quan | Đã có đơn ở nhiều trạng thái (từ các case trên) | GET /statistics/overview?from=&to= | from 2026-11-01, to hôm nay | HTTP 200; có tổng đơn, đang vận chuyển, đã giao, đã hoàn, tổng COD, sự cố đang mở | HTTP 200; from 2026-11-01, to 2026-12-07, totalOrders 58, ordersInTransit 16, deliveredOrders 8, returnedOrders 1, returnsInProgress 1, totalCodVnd 2100000 | **Pass** |
| <a id="sta-42-02"></a>STA-42-02 | US-42 | STAFF | Nhân viên không xem thống kê | Đăng nhập STAFF | GET /statistics/overview | — | HTTP 403 | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="sta-43-01"></a>STA-43-01 | US-43 | MANAGER | Thống kê đơn và COD theo khoảng thời gian | — | GET /statistics/orders và /statistics/cod?from=&to= | from, to là hôm nay (YYYY-MM-DD) | HTTP 200 cả hai; có số đơn theo trạng thái, theo dịch vụ; COD đã thu/đã đối soát/chưa đối soát | 1. HTTP 200 (from, to, byStatus, byServiceLevel); 2. HTTP 200 (from, to, collectedVnd, reconciledVnd, pendingVnd) | **Pass** |
| <a id="sta-43-02"></a>STA-43-02 | US-43 | MANAGER | Thống kê với ngày sai định dạng | — | GET /statistics/orders?from=07/12/2026 | from sai định dạng | HTTP 400 / VALIDATION_ERROR | HTTP 400 / VALIDATION_ERROR | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
