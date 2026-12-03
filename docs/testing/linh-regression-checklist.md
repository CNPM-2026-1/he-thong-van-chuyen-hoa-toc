# Regression checklist – TRP US-21–26

Nguồn tiêu chí: E5 trong `docs/product/user-stories.md` và PB-09/PB-10 trong `docs/product/product-backlog.md` trên nhánh `feature/product-backlog-uml`.

Sau mỗi lần sửa bug liên quan Trip/Manifest/Incident, chạy lại cả luồng happy path và các case âm tính dưới đây. Trạng thái ban đầu: **Not Run**.

| Checklist ID | Check | Expected / Evidence |
|---|---|---|
| REG-TRP-01 | Tạo Trip với route, vehicle, driver hợp lệ | HTTP 201; PLANNED; TripStatusHistory |
| REG-TRP-02 | Tạo Trip trùng code | 409 DUPLICATE |
| REG-TRP-03 | plannedArrivalAt <= plannedDepartureAt | 400 VALIDATION_ERROR |
| REG-TRP-04 | Xe hoặc tài xế trùng lịch active | 409 TRIP_ASSIGNMENT_CONFLICT |
| REG-TRP-05 | Xe MAINTENANCE | 409 VEHICLE_UNAVAILABLE |
| REG-TRP-06 | Thêm Order RECEIVED đúng tuyến vào Trip PLANNED/BOARDING | Manifest được tạo/mở; Order WAITING_FOR_DISPATCH |
| REG-TRP-07 | Số ManifestItem bằng số Package | addedCount = packageCount; mỗi Package có một dòng |
| REG-TRP-08 | Order sai tuyến/không đủ điều kiện/chưa có đủ Package | ROUTE_MISMATCH / ORDER_NOT_READY_FOR_DISPATCH / PACKAGE_RECORDS_INCOMPLETE |
| REG-TRP-09 | Package đã nằm trên Trip active khác | 409 PACKAGE_ASSIGNED_TO_ACTIVE_TRIP |
| REG-TRP-10 | Replay Idempotency-Key cùng payload và cùng key khác payload | Replay không tạo trùng; payload khác trả 409 IDEMPOTENCY_KEY_REUSED |
| REG-TRP-11 | STAFF xếp PENDING_LOAD → LOADED khi Trip PLANNED/BOARDING | HTTP 200; loadedAt/scannedAt được ghi |
| REG-TRP-12 | Xem Manifest sau khi xếp kiện | loadedItems/totalItems phản ánh đúng tiến độ |
| REG-TRP-13 | Transition item không hợp lệ | 409 INVALID_MANIFEST_ITEM_TRANSITION |
| REG-TRP-14 | DISPATCHED khi thiếu Manifest hoặc còn item chưa LOADED | 409 MANIFEST_REQUIRED / MANIFEST_NOT_READY |
| REG-TRP-15 | Trip IN_TRANSIT | Mọi Order trong Manifest chuyển IN_TRANSIT và có history |
| REG-TRP-16 | UNLOADED khi Trip chưa ARRIVED | 409 TRIP_NOT_ARRIVED |
| REG-TRP-17 | Dỡ từng kiện tại ARRIVED | Khi kiện cuối của Order được UNLOADED, Order AT_DESTINATION |
| REG-TRP-18 | MISSING từ PENDING_LOAD và DAMAGED từ LOADED | Tạo Incident LOST_PACKAGE/DAMAGED_PACKAGE OPEN; Order INCIDENT_HOLD |
| REG-TRP-19 | Manager notification sau MISSING/DAMAGED | MANAGER nhận Notification type INCIDENT, resourceType incident, liên kết đúng Order/Incident |
| REG-TRP-20 | Incident cuối cùng được RESOLVED/CLOSED mà không chọn orderResolution | 400 VALIDATION_ERROR; Order vẫn INCIDENT_HOLD |
| REG-TRP-21 | Còn Incident OPEN/IN_PROGRESS khác của cùng Order | Giải quyết một Incident chưa giải phóng Order khỏi INCIDENT_HOLD |
| REG-TRP-22 | Incident cuối cùng chọn RESUME hoặc RETURN | Order khôi phục trạng thái cũ hoặc chuyển RETURNING |
| REG-TRP-23 | COMPLETED khi item chưa dỡ/ghi nhận thiếu-hỏng hoặc còn Incident mở | 409 MANIFEST_NOT_COMPLETED / TRIP_HAS_OPEN_INCIDENTS |
| REG-TRP-24 | Quyền theo role và Driver được phân công | 403 khi role/assignment không hợp lệ |
| REG-TRP-25 | Happy path Trip/Manifest end-to-end | PLANNED → BOARDING → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED |

**Quy tắc retest:** ghi build SHA, người chạy, thời điểm, trạng thái, Bug ID và evidence. Chỉ chuyển case sang Pass sau khi chạy lại trên build đã sửa và xác minh actual response/dữ liệu; nếu còn tái hiện, mở lại bug.
