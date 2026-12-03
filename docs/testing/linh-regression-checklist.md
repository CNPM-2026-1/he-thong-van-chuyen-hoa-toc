# Regression checklist – TRP US-21–26

Sau mỗi lần sửa bug liên quan chuyến/Manifest, kiểm tra lại toàn bộ nhóm liên quan; không chỉ chạy lại đúng request gây lỗi.

| Checklist ID | Check | Evidence / Expected |
|---|---|---|
| REG-TRP-01 | Tạo Trip với dữ liệu hợp lệ | PLANNED + TripStatusHistory |
| REG-TRP-02 | Không trùng code Trip | DUPLICATE / 409 |
| REG-TRP-03 | Giờ đến sau giờ đi | VALIDATION_ERROR / 400 khi sai |
| REG-TRP-04 | Xe/tài xế không bị trùng lịch | TRIP_ASSIGNMENT_CONFLICT / 409 khi overlap |
| REG-TRP-05 | Không dùng xe bảo dưỡng | VEHICLE_UNAVAILABLE / 409 |
| REG-TRP-06 | Chỉ đơn đủ điều kiện được thêm manifest | RECEIVED/WAITING_FOR_DISPATCH, cùng tuyến |
| REG-TRP-07 | Một Package tạo một ManifestItem | addedCount = số Package |
| REG-TRP-08 | Package không nằm đồng thời trên hai chuyến active | PACKAGE_ASSIGNED_TO_ACTIVE_TRIP |
| REG-TRP-09 | LOADED chỉ từ PENDING_LOAD và khi trip PLANNED/BOARDING | LOADED |
| REG-TRP-10 | DISPATCHED yêu cầu manifest có kiện và tất cả LOADED | MANIFEST_REQUIRED / MANIFEST_NOT_READY |
| REG-TRP-11 | IN_TRANSIT cập nhật Order và history | Order IN_TRANSIT |
| REG-TRP-12 | UNLOADED chỉ khi Trip ARRIVED | TRIP_NOT_ARRIVED nếu sai |
| REG-TRP-13 | Order AT_DESTINATION chỉ sau khi toàn bộ kiện UNLOADED | AT_DESTINATION |
| REG-TRP-14 | MISSING/DAMAGED tạo Incident và giữ Order | Incident OPEN; Order INCIDENT_HOLD |
| REG-TRP-15 | Chỉ giải phóng Order khi Incident cuối được xử lý | RESUME hoặc RETURN |
| REG-TRP-16 | Chưa xử lý hết incident thì không COMPLETED | TRIP_HAS_OPEN_INCIDENTS |
| REG-TRP-17 | Quyền theo role được kiểm tra ở backend | 403 với role không hợp lệ |
| REG-TRP-18 | Idempotency cho POST tạo Trip/thêm Manifest | Replay không tạo trùng |

**Quy tắc retest:** ghi build SHA, người chạy, thời gian, kết quả, bug ID và evidence. Chỉ chuyển case sang Pass khi chạy lại trên build đã sửa và xác minh actual response/data; nếu lỗi tái hiện thì mở lại bug.
