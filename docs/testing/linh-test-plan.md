# Test plan – TRP (Linh): chuyến xe, Manifest, xếp/dỡ kiện

- Phạm vi: US-21 đến US-26 theo User Stories và backend hiện có trên `develop`.
- Chủ sở hữu: Linh.
- Test level: API integration (Postman/Newman) và kiểm tra DB/UI khi cần.
- Môi trường chuẩn: cùng bản build `develop`, PostgreSQL đã migrate và seed, backend local ở `http://localhost:3000`.
- Bộ test Postman dùng collection 70 request trong `docs/postman/express-delivery-api.postman_collection.json`.
- Trạng thái trước khi chạy: **Not Run**. Không đánh dấu Pass khi chưa có response/evidence thật.

## 1. Test objective

Xác minh luồng bến → bến từ lập chuyến đến hoàn tất chuyến; bảo đảm mỗi kiện chỉ được xếp vào một chuyến đang hoạt động, các trạng thái chuyến/kiện/đơn chuyển đúng thứ tự, sự cố thiếu/hỏng đưa đơn vào tạm giữ và chỉ được giải phóng sau khi quản lý xử lý.

## 2. Test basis

Tài liệu/mã nguồn được đối chiếu:
- `docs/product/user-stories.md` – US-21 đến US-26.
- `backend/src/trips/trips.service.ts` – lịch chuyến, phân công xe/tài xế, chuyển trạng thái.
- `backend/src/manifest/manifest.service.ts` – thêm đơn vào Manifest, LOADED/UNLOADED/MISSING/DAMAGED.
- `backend/src/incidents/incidents.service.ts` – tạo/xử lý sự cố và giải phóng INCIDENT_HOLD.
- `backend/prisma/seed.ts` – tài khoản, tuyến, xe, tài xế và đơn/kiện mẫu.
- `docs/openapi.yaml` và Postman collection – endpoint/payload.

## 3. Seed data and roles

| Data | Seed value | Use |
|---|---|---|
| CUSTOMER | customer@example.com | Tạo đơn / kiểm tra quyền sở hữu |
| STAFF | staff@example.com | Đọc chuyến/Manifest, xếp/dỡ kiện |
| DRIVER | driver@example.com | Chỉ thao tác chuyến được gán |
| MANAGER | manager@example.com | Tạo chuyến, điều phối, thêm đơn, xử lý sự cố |
| ADMIN | admin@example.com | Quyền quản trị |
| Route HN-HCM | 33333333-3333-4333-8333-333333333333 | Chuyến test chính |
| Vehicle 1 | 55555555-5555-4555-8555-555555555555 | Xe test chính |
| Driver profile 1 | 66666666-6666-4666-8666-666666666666 | Tài xế gán chuyến |
| Seed Order | 99999999-9999-4999-8999-999999999999 | Đơn mẫu, trạng thái RECEIVED, có 1 Package |
| Seed Package | aaaaaaaa-bbbb-4aaa-8aaa-aaaaaaaaaaaa | Kiện mẫu |

Mật khẩu seed local theo README: `Password123!`. Không dùng các tài khoản/secret seed cho staging/production.

## 4. Quyền API cần xác minh

| Endpoint | Quyền theo controller/service |
|---|---|
| GET /trips | STAFF, DRIVER, MANAGER, ADMIN; DRIVER chỉ thấy chuyến được gán |
| POST /trips | MANAGER, ADMIN + Idempotency-Key |
| GET /trips/:tripId | STAFF, DRIVER được gán, MANAGER, ADMIN |
| PATCH /trips/:tripId/status | DRIVER được gán, MANAGER, ADMIN |
| GET /trips/:tripId/manifest | STAFF, DRIVER được gán, MANAGER, ADMIN |
| POST /trips/:tripId/manifest/items | MANAGER, ADMIN + Idempotency-Key |
| PATCH /manifest/items/:itemId | STAFF, DRIVER được gán, MANAGER, ADMIN |

STAFF hiện chưa bị giới hạn theo bến do schema chưa có bảng phân công nhân viên–bến. Không coi việc phân quyền theo bến là pass trong scope US-21–26.

## 5. Test cases US-21–26

### US-21 – Lập chuyến xe

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-21-01 | MANAGER tạo chuyến với route, xe, tài xế active; plannedArrivalAt sau plannedDepartureAt | 201; trạng thái PLANNED; có TripStatusHistory |
| TRP-21-02 | Tạo chuyến với code đã tồn tại | 409 DUPLICATE |
| TRP-21-03 | plannedArrivalAt bằng hoặc trước plannedDepartureAt | 400 VALIDATION_ERROR |
| TRP-21-04 | Chọn xe MAINTENANCE hoặc không active | 409 VEHICLE_UNAVAILABLE hoặc 404 nếu không tìm thấy xe hợp lệ |
| TRP-21-05 | Cùng xe hoặc tài xế có chuyến khác với khoảng thời gian chồng lấn | 409 TRIP_ASSIGNMENT_CONFLICT |
| TRP-21-06 | DRIVER/STAFF/CUSTOMER thử POST /trips | 403 FORBIDDEN |

### US-22 – Thêm đơn/kiện vào phiếu kê

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-22-01 | MANAGER thêm đơn RECEIVED đúng tuyến vào chuyến PLANNED/BOARDING | Tạo Manifest nếu chưa có; mỗi Package thành 1 ManifestItem; addedCount bằng số Package; Order chuyển WAITING_FOR_DISPATCH |
| TRP-22-02 | Thêm đơn khác tuyến với chuyến | 409 ROUTE_MISMATCH |
| TRP-22-03 | Thêm đơn PENDING_RECEIPT/CANCELLED/DELIVERED | 409 ORDER_NOT_READY_FOR_DISPATCH |
| TRP-22-04 | Thêm kiện đã được gán vào chuyến đang hoạt động khác | 409 PACKAGE_ASSIGNED_TO_ACTIVE_TRIP |
| TRP-22-05 | Số Package trong DB khác packageCount của Order hoặc không có Package | 409 PACKAGE_RECORDS_INCOMPLETE |
| TRP-22-06 | STAFF/DRIVER/CUSTOMER gọi POST manifest/items | 403 FORBIDDEN |
| TRP-22-07 | Gửi lại request với cùng actor/operation/Idempotency-Key/payload trong thời hạn | Trả response ban đầu, không tạo thêm ManifestItem; cùng key nhưng payload khác trả 409 IDEMPOTENCY_KEY_REUSED |

### US-23 – Xếp/dỡ từng kiện

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-23-01 | Chuyển ManifestItem PENDING_LOAD → LOADED khi Trip PLANNED/BOARDING | 200; status LOADED; có scannedBy/scannedAt/loadedAt |
| TRP-23-02 | Chuyển PENDING_LOAD → UNLOADED | 409 INVALID_MANIFEST_ITEM_TRANSITION |
| TRP-23-03 | Chuyển LOADED → UNLOADED khi Trip chưa ARRIVED | 409 TRIP_NOT_ARRIVED |
| TRP-23-04 | Chuyển lại LOADED một kiện đã LOADED | 409 INVALID_MANIFEST_ITEM_TRANSITION |
| TRP-23-05 | DRIVER thao tác kiện thuộc chuyến không được phân công | 403 FORBIDDEN |
| TRP-23-06 | Hai nhân viên cập nhật đồng thời cùng item | Một thao tác thành công; thao tác còn lại bị 409 MANIFEST_ITEM_CHANGED hoặc lỗi xung đột tương đương |

### US-24 – Chuyển trạng thái chuyến

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-24-01 | PLANNED → BOARDING → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED | Mỗi transition hợp lệ; lưu lịch sử chuyến |
| TRP-24-02 | DISPATCHED khi chưa có Manifest | 409 MANIFEST_REQUIRED |
| TRP-24-03 | DISPATCHED khi Manifest rỗng hoặc còn kiện PENDING_LOAD | 409 MANIFEST_NOT_READY |
| TRP-24-04 | Trip chuyển IN_TRANSIT sau khi tất cả kiện LOADED | Các Order trong Manifest chuyển IN_TRANSIT; ghi OrderStatusHistory |
| TRP-24-05 | Thực hiện transition không hợp lệ (ví dụ PLANNED → ARRIVED) | 409 INVALID_TRIP_STATUS_TRANSITION |
| TRP-24-06 | COMPLETED khi còn kiện PENDING_LOAD/LOADED | 409 MANIFEST_NOT_COMPLETED |
| TRP-24-07 | COMPLETED khi còn Incident OPEN/IN_PROGRESS gắn chuyến | 409 TRIP_HAS_OPEN_INCIDENTS |
| TRP-24-08 | Hủy chuyến từ PLANNED/BOARDING | Thành công; trạng thái CANCELLED |
| TRP-24-09 | Hủy chuyến từ DISPATCHED/IN_TRANSIT/ARRIVED | 409 INVALID_TRIP_STATUS_TRANSITION |

### US-25 – Dỡ kiện tại bến nhận

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-25-01 | Trip ARRIVED; LOADED → UNLOADED | 200; item UNLOADED; unloadedAt/scannedAt có giá trị |
| TRP-25-02 | Trip IN_TRANSIT, cố dỡ kiện | 409 TRIP_NOT_ARRIVED |
| TRP-25-03 | Order có nhiều kiện; mới dỡ một phần | Order chưa chuyển AT_DESTINATION |
| TRP-25-04 | Dỡ kiện cuối cùng của Order | Order chuyển AT_DESTINATION; ghi OrderStatusHistory |
| TRP-25-05 | Dỡ kiện đã UNLOADED lần nữa | 409 INVALID_MANIFEST_ITEM_TRANSITION |

### US-26 – Kiện thiếu/hỏng và sự cố

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-26-01 | PENDING_LOAD → MISSING | ManifestItem MISSING; tạo Incident LOST_PACKAGE OPEN; Order chuyển INCIDENT_HOLD; ghi history |
| TRP-26-02 | PENDING_LOAD/LOADED → DAMAGED | ManifestItem DAMAGED; tạo Incident DAMAGED_PACKAGE OPEN; Order chuyển INCIDENT_HOLD; ghi history |
| TRP-26-03 | MANAGER xử lý Incident cuối cùng với status RESOLVED và orderResolution RESUME | Khi không còn incident OPEN/IN_PROGRESS, Order trở lại trạng thái trước sự cố |
| TRP-26-04 | MANAGER xử lý Incident cuối cùng nhưng bỏ orderResolution | 400 VALIDATION_ERROR; Order vẫn INCIDENT_HOLD |
| TRP-26-05 | Order có nhiều Incident; giải quyết một incident nhưng vẫn còn incident mở khác | Order vẫn INCIDENT_HOLD |
| TRP-26-06 | MANAGER đóng Incident cuối cùng với orderResolution RETURN | Order chuyển RETURNING; lịch sử trạng thái được ghi |
| TRP-26-07 | Thử chuyển UNLOADED → DAMAGED/MISSING | 409 INVALID_MANIFEST_ITEM_TRANSITION |

## 6. Happy path tích hợp tối thiểu

1. CUSTOMER tạo đơn (hoặc dùng một Order RECEIVED có đủ Package).
2. STAFF/MANAGER tiếp nhận đơn, cân lại để đạt trạng thái RECEIVED.
3. MANAGER tạo Trip (PLANNED), chuyển BOARDING.
4. MANAGER thêm Order vào Manifest; xác nhận số ManifestItem bằng số Package.
5. STAFF/DRIVER/MANAGER chuyển tất cả item sang LOADED.
6. Thử DISPATCHED trước khi loaded đủ để xác minh 409; sau khi đủ mới chuyển DISPATCHED → IN_TRANSIT.
7. Chuyển Trip ARRIVED; dỡ kiện theo từng Package.
8. Xác minh Order chỉ chuyển AT_DESTINATION sau khi tất cả Package đã UNLOADED.
9. Chuyển Trip COMPLETED khi toàn bộ kiện đã được xử lý và không còn incident mở.

Collection Postman đã có tự động hóa cho happy path một kiện; ca multi-package, MISSING/DAMAGED và các case quyền cần chạy bổ sung theo bảng ở trên.

## 7. Newman execution

Chạy trong PowerShell từ thư mục gốc repository:

```powershell
cd docs/testing
npm install
npm run test:local
```

Script `run-newman.ps1` lấy token của bốn role từ backend seed và truyền vào tiến trình Newman, không ghi token vào file JSON.

Artifacts được tạo tại `docs/testing/artifacts/`:
- JSON summary: phục vụ truy vết chi tiết.
- JUnit XML: import vào hệ thống CI.
- HTML report: đọc kết quả theo request/test.
- CLI output: theo dõi trực tiếp khi chạy.

Không commit artifacts thô vì response/header có thể chứa dữ liệu nhạy cảm; lưu ảnh chụp và log đã che token/OTP vào evidence folder nhóm quy định.

## 8. Evidence & bug report

Đặt tên evidence theo `<CASE-ID>_<YYYYMMDD>_<short-description>.<ext>`, ví dụ:
- `TRP-24-02_20261203_dispatch-blocked.png`
- `API-047_20261203_trip-create-response.json`
- `TRP-26-01_20261203_missing-incident.png`

Bug report tối thiểu:
- Bug ID, Case ID, build/commit SHA, môi trường, role.
- Preconditions và test data.
- Steps to reproduce.
- Expected result / Actual result.
- HTTP status + error code hoặc log liên quan.
- Evidence path, severity, assignee, status.
- Retest build/commit và regression result.

## 9. Entry/Exit criteria

**Entry:** branch/build nhóm chốt trên develop; migrations deployed; `db:seed` hoàn tất; backend và web admin chạy; Newman dependencies cài xong.

**Exit:** tất cả case trong scope có trạng thái Pass/Fail/Blocked/Not Run; mọi Fail có bug; bug đã sửa được retest; regression checklist được cập nhật; HTML/JUnit/JSON report và evidence đã lưu theo quy ước nhóm.
