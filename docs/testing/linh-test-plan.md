# Test plan – TRP (Linh): chuyến xe, Manifest, xếp/dỡ kiện

- **Chủ sở hữu:** Linh (TV7).
- **Phạm vi:** US-21 đến US-26, thuộc PB-09 và PB-10.
- **Nguồn user story chuẩn:** `docs/product/user-stories.md`, epic E5 – Chuyến xe và phiếu kê, trên nhánh `feature/product-backlog-uml` (commit tham chiếu tại thời điểm đối chiếu: `e0f770c6152d12a111a6ee540428d22886a31c82`).
- **Nguồn Product Backlog:** `docs/product/product-backlog.md` trên cùng nhánh; PB-09 (US-21, US-24) và PB-10 (US-22, US-23, US-25, US-26).
- **Nguồn implementation đối chiếu:** `backend/src/trips/trips.service.ts`, `backend/src/manifest/manifest.service.ts`, controllers/DTO tương ứng và `backend/src/incidents/incidents.service.ts` trên nhánh nguồn.
- **Test level:** API integration (Postman/Newman), kết hợp xác minh dữ liệu DB/notification khi cần.
- **Môi trường:** NestJS backend local + PostgreSQL đã migrate/seed; base URL `http://localhost:3000/api/v1`.
- **Bộ Postman:** collection API gốc 70 request và collection bổ sung riêng cho US-26. Collection US-26 không làm thay đổi số lượng 70 request gốc.
- **Trạng thái ban đầu:** tất cả case là **Not Run**. Chưa có kết quả Newman/evidence thực tế nên chưa đánh dấu Pass.

## 1. Mục tiêu và tiêu chí chấp nhận nguồn

Các tiêu chí dưới đây giữ đúng nội dung US từ Product Backlog; các case âm tính/biên ở phần sau là kiểm thử bổ sung cho implementation.

| User story | Tiêu chí chấp nhận theo E5 | Kiểm tra bắt buộc |
|---|---|---|
| **US-21 – Lập chuyến xe** | Xe và tài xế không bị trùng lịch; chuyến mới ở trạng thái *Đã lên kế hoạch*. | Tạo chuyến thành công có trạng thái `PLANNED`; tạo chuyến chồng lịch với cùng xe hoặc tài xế phải bị từ chối. |
| **US-22 – Thêm đơn vào phiếu kê** | Đơn phải cùng tuyến và đã được tiếp nhận; mỗi kiện thành một dòng phiếu kê; đơn sang *Đã xếp lên chuyến*. | Chỉ thêm đơn `RECEIVED`/đang chờ điều phối đúng tuyến; số dòng bằng số Package; Order sang `WAITING_FOR_DISPATCH`. |
| **US-23 – Đánh dấu từng kiện đã xếp** | Chỉ xếp khi chuyến đang lên kế hoạch / nhận hàng; hiển thị tiến độ đã xếp / tổng kiện. | `PENDING_LOAD → LOADED` khi Trip `PLANNED` hoặc `BOARDING`; kiểm tra `loadedItems / totalItems` từ API Manifest. |
| **US-24 – Chuyển trạng thái chuyến** | Nhận hàng → xuất bến → đang chạy → đã đến → hoàn tất; không cho xuất bến khi còn kiện chưa xếp (409); khi xe chạy, mọi đơn trên xe sang *Đang vận chuyển*. | Kiểm tra state machine; `DISPATCHED` chỉ khi toàn bộ kiện `LOADED`; sau `IN_TRANSIT`, các Order thuộc Manifest sang `IN_TRANSIT`. |
| **US-25 – Dỡ/đối chiếu kiện tại bến nhận** | Chỉ dỡ khi chuyến *Đã đến*; dỡ đủ kiện thì đơn sang *Đã đến bến nhận*. | `UNLOADED` chỉ khi Trip `ARRIVED`; Order chỉ sang `AT_DESTINATION` khi mọi kiện của Order đã dỡ. |
| **US-26 – Kiện thiếu/hư hỏng** | Tự tạo sự cố, đơn sang *Tạm giữ*, báo cho quản lý. | Chuyển kiện sang `MISSING`/`DAMAGED`; backend tự tạo Incident tương ứng, Order sang `INCIDENT_HOLD`, quản lý nhận notification. |

## 2. Test basis và quy tắc nghiệp vụ đã xác minh

- Trip mới được tạo với trạng thái `PLANNED`; lịch chồng lấn dùng HTTP 409 / `TRIP_ASSIGNMENT_CONFLICT`.
- Chuỗi trạng thái Trip: `PLANNED → BOARDING → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED`; chỉ hủy từ `PLANNED` hoặc `BOARDING`.
- Thêm đơn vào Manifest: Trip phải `PLANNED`/`BOARDING`; Order phải `RECEIVED` hoặc `WAITING_FOR_DISPATCH`; route phải trùng; số Package phải bằng `packageCount`; một Package không được nằm trên chuyến active khác.
- Khi thêm Order đang `RECEIVED`, Order chuyển `WAITING_FOR_DISPATCH`; mỗi Package được tạo một ManifestItem `PENDING_LOAD`.
- `loadedItems` trong response Manifest được tính từ các item có trạng thái `LOADED` **hoặc** `UNLOADED`; `totalItems` là tổng dòng Manifest. Đây là số dùng để hiển thị tiến độ đã xếp / tổng kiện.
- Khi Trip chuyển `IN_TRANSIT`, Order trong Manifest chuyển `IN_TRANSIT`.
- Khi kiện cuối cùng của một Order chuyển `UNLOADED` trên Trip `ARRIVED`, Order chuyển `AT_DESTINATION`.
- Từ `PENDING_LOAD` hoặc `LOADED`, kiện có thể chuyển `MISSING`/`DAMAGED`. Backend tạo Incident `LOST_PACKAGE`/`DAMAGED_PACKAGE`, severity `MEDIUM`, status `OPEN`; Order chuyển `INCIDENT_HOLD`; thông báo được gửi tới MANAGER/ADMIN.
- Khi xử lý Incident cuối cùng của Order đang `INCIDENT_HOLD`, quản lý phải chọn `orderResolution=RESUME` hoặc `RETURN`. Nếu còn Incident `OPEN`/`IN_PROGRESS` khác, Order tiếp tục `INCIDENT_HOLD`.

## 3. Seed data và vai trò

| Data | Seed value | Dùng trong test |
|---|---|---|
| CUSTOMER | `customer@example.com` | Tạo Order |
| STAFF | `staff@example.com` | Tiếp nhận, xếp/dỡ, báo kiện thiếu/hỏng |
| DRIVER | `driver@example.com` | Kiểm tra quyền theo chuyến được phân công |
| MANAGER | `manager@example.com` | Tạo Trip, thêm Order vào Manifest, xem/xử lý Incident, nhận thông báo |
| ADMIN | `admin@example.com` | Vai trò quản trị và nhận thông báo |
| Route HN-HCM | `33333333-3333-4333-8333-333333333333` | Tuyến test |
| Vehicle 1 | `55555555-5555-4555-8555-555555555555` | Xe test |
| Driver profile 1 | `66666666-6666-4666-8666-666666666666` | Driver được gán chuyến |
| Seed Order | `99999999-9999-4999-8999-999999999999` | Order RECEIVED, có 1 Package |
| Seed Package | `aaaaaaaa-bbbb-4aaa-8aaa-aaaaaaaaaaaa` | Package mẫu |

Mật khẩu local seed theo README backend: `Password123!`. Chỉ dùng ở local test, không đưa credential/token vào report hoặc dùng cho staging/production.

## 4. Ma trận quyền cần dùng khi chạy

| Endpoint | Quyền được controller/service cho phép |
|---|---|
| `GET /trips`, `GET /trips/:tripId` | STAFF, DRIVER (chỉ chuyến được gán), MANAGER, ADMIN |
| `POST /trips` | MANAGER, ADMIN |
| `PATCH /trips/:tripId/status` | DRIVER được gán, MANAGER, ADMIN |
| `GET /trips/:tripId/manifest` | STAFF, DRIVER được gán, MANAGER, ADMIN |
| `POST /trips/:tripId/manifest/items` | MANAGER, ADMIN |
| `PATCH /manifest/items/:itemId` | STAFF, DRIVER được gán, MANAGER, ADMIN |
| `GET /incidents`, `GET /incidents/:incidentId` | DRIVER, MANAGER, ADMIN (DRIVER theo chuyến được gán) |
| `PATCH /incidents/:incidentId` | MANAGER, ADMIN |

STAFF hiện chưa bị giới hạn theo bến vì schema chưa có bảng phân công STAFF–bến. Không ghi nhận kiểm thử giới hạn theo bến là Pass trong phạm vi US-21–26.

## 5. Test cases

### US-21 – Lập chuyến xe

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-21-01 | MANAGER tạo Trip với route, xe, tài xế đang hoạt động; giờ đến sau giờ đi. | HTTP 201; status `PLANNED`; tạo TripStatusHistory. |
| TRP-21-02 | Tạo Trip với code đã tồn tại. | HTTP 409 / `DUPLICATE`. |
| TRP-21-03 | plannedArrivalAt bằng hoặc trước plannedDepartureAt. | HTTP 400 / `VALIDATION_ERROR`. |
| TRP-21-04 | Dùng xe ở trạng thái MAINTENANCE. | HTTP 409 / `VEHICLE_UNAVAILABLE`. |
| TRP-21-05 | Dùng xe hoặc tài xế đã có Trip active với khoảng thời gian chồng lấn. | HTTP 409 / `TRIP_ASSIGNMENT_CONFLICT`. |
| TRP-21-06 | CUSTOMER hoặc STAFF thử POST /trips. | HTTP 403 / `FORBIDDEN`. |

### US-22 – Thêm đơn/kiện vào phiếu kê

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-22-01 | MANAGER thêm Order RECEIVED đúng tuyến vào Trip PLANNED/BOARDING. | HTTP 201; tạo Manifest nếu chưa có; mỗi Package thành một ManifestItem PENDING_LOAD; addedCount = số Package; Order chuyển `WAITING_FOR_DISPATCH`. |
| TRP-22-02 | Thêm Order có origin/destination khác tuyến Trip. | HTTP 409 / `ROUTE_MISMATCH`. |
| TRP-22-03 | Thêm Order chưa tiếp nhận hoặc không còn ở trạng thái RECEIVED/WAITING_FOR_DISPATCH. | HTTP 409 / `ORDER_NOT_READY_FOR_DISPATCH`. |
| TRP-22-04 | Package đã được gán cho Trip active khác. | HTTP 409 / `PACKAGE_ASSIGNED_TO_ACTIVE_TRIP`; nếu đã nằm trong chính Manifest này thì `PACKAGE_ALREADY_IN_MANIFEST`. |
| TRP-22-05 | packages.length khác packageCount hoặc không có Package. | HTTP 409 / `PACKAGE_RECORDS_INCOMPLETE`. |
| TRP-22-06 | STAFF/DRIVER/CUSTOMER gọi POST manifest/items. | HTTP 403 / `FORBIDDEN`. |
| TRP-22-07 | Gửi lại cùng actor/operation/key/payload; sau đó thử reuse key với payload khác. | Replay cùng payload trả lại response ban đầu, không tạo thêm dòng; payload khác trả HTTP 409 / `IDEMPOTENCY_KEY_REUSED`. |

### US-23 – Đánh dấu từng kiện đã xếp lên xe

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-23-01 | STAFF chuyển item PENDING_LOAD → LOADED khi Trip PLANNED/BOARDING. | HTTP 200; status LOADED; scannedAt/loadedAt được ghi. |
| TRP-23-02 | Chuyển PENDING_LOAD → UNLOADED. | HTTP 409 / `INVALID_MANIFEST_ITEM_TRANSITION`. |
| TRP-23-03 | Chuyển LOADED → UNLOADED khi Trip chưa ARRIVED. | HTTP 409 / `TRIP_NOT_ARRIVED`. |
| TRP-23-04 | Đánh dấu LOADED lần thứ hai cho item đã LOADED. | HTTP 409 / `INVALID_MANIFEST_ITEM_TRANSITION`. |
| TRP-23-05 | DRIVER thao tác item thuộc Trip không được phân công. | HTTP 403 / `FORBIDDEN`. |
| TRP-23-06 | Hai request cùng cập nhật một item từ cùng trạng thái tại thời điểm đồng thời. | Một request thành công; request còn lại nhận HTTP 409 / `MANIFEST_ITEM_CHANGED`. |
| TRP-23-07 | Sau khi xếp một kiện trong Manifest có một kiện, gọi GET Manifest. | `totalItems = 1`, `loadedItems = 1`; UI hiển thị tiến độ 1/1. Với nhiều kiện, loadedItems tăng theo số kiện LOADED/UNLOADED. |

### US-24 – Chuyển trạng thái chuyến

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-24-01 | PLANNED → BOARDING → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED, sau khi tất cả kiện đã được xử lý. | Mỗi transition hợp lệ; TripStatusHistory ghi nhận từng thay đổi. |
| TRP-24-02 | DISPATCHED khi chưa có Manifest. | HTTP 409 / `MANIFEST_REQUIRED`. |
| TRP-24-03 | DISPATCHED khi Manifest rỗng hoặc còn item chưa LOADED. | HTTP 409 / `MANIFEST_NOT_READY`. |
| TRP-24-04 | Chuyển Trip sang IN_TRANSIT khi tất cả item LOADED. | Các Order trong Manifest chuyển `IN_TRANSIT`; có OrderStatusHistory. |
| TRP-24-05 | Thực hiện transition không hợp lệ, ví dụ PLANNED → ARRIVED. | HTTP 409 / `INVALID_TRIP_STATUS_TRANSITION`. |
| TRP-24-06 | COMPLETED khi vẫn còn item PENDING_LOAD/LOADED. | HTTP 409 / `MANIFEST_NOT_COMPLETED`. |
| TRP-24-07 | COMPLETED khi còn Incident OPEN/IN_PROGRESS gắn với Trip. | HTTP 409 / `TRIP_HAS_OPEN_INCIDENTS`. |
| TRP-24-08 | Hủy Trip từ PLANNED hoặc BOARDING. | Transition thành công; status `CANCELLED`. |
| TRP-24-09 | Hủy Trip từ DISPATCHED/IN_TRANSIT/ARRIVED. | HTTP 409 / `INVALID_TRIP_STATUS_TRANSITION`. |

### US-25 – Dỡ và đối chiếu từng kiện tại bến nhận

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-25-01 | Trip ARRIVED; STAFF chuyển item LOADED → UNLOADED. | HTTP 200; status UNLOADED; scannedAt/unloadedAt được ghi. |
| TRP-25-02 | Trip IN_TRANSIT, thử dỡ kiện. | HTTP 409 / `TRIP_NOT_ARRIVED`. |
| TRP-25-03 | Order có nhiều kiện; chỉ dỡ một phần. | Order chưa chuyển `AT_DESTINATION`. |
| TRP-25-04 | Dỡ kiện cuối cùng thuộc Order. | Order chuyển `AT_DESTINATION`; có OrderStatusHistory. |
| TRP-25-05 | Dỡ lại item đã UNLOADED. | HTTP 409 / `INVALID_MANIFEST_ITEM_TRANSITION`. |

### US-26 – Kiện thiếu/hư hỏng, tạo sự cố và thông báo quản lý

| Case ID | Scenario / Steps | Expected result |
|---|---|---|
| TRP-26-01 | Từ PENDING_LOAD, STAFF đánh dấu MISSING. | HTTP 200; item MISSING; tự tạo Incident `LOST_PACKAGE` OPEN; Order chuyển `INCIDENT_HOLD`. |
| TRP-26-02 | Từ LOADED, STAFF đánh dấu DAMAGED. | HTTP 200; item DAMAGED; tự tạo Incident `DAMAGED_PACKAGE` OPEN; Order chuyển `INCIDENT_HOLD`. |
| TRP-26-03 | Đăng nhập MANAGER và đọc Notifications sau TRP-26-01/02. | Có notification type INCIDENT, resourceType incident, liên kết đúng từng Order/Incident. |
| TRP-26-04 | MANAGER RESOLVED Incident cuối cùng nhưng không gửi orderResolution. | HTTP 400 / `VALIDATION_ERROR`; transaction rollback; Incident/Order vẫn ở trạng thái trước request, Order tiếp tục INCIDENT_HOLD. |
| TRP-26-05 | Order có từ hai Incident OPEN; xử lý một Incident, một Incident vẫn OPEN. | Order tiếp tục `INCIDENT_HOLD`; không giải phóng sớm. |
| TRP-26-06 | MANAGER RESOLVED Incident cuối cùng với orderResolution=RESUME. | Order khôi phục trạng thái trước khi bị giữ; ghi OrderStatusHistory. |
| TRP-26-07 | MANAGER RESOLVED Incident cuối cùng với orderResolution=RETURN. | Order chuyển `RETURNING`; ghi OrderStatusHistory. |
| TRP-26-08 | Thử chuyển item UNLOADED → MISSING/DAMAGED. | HTTP 409 / `INVALID_MANIFEST_ITEM_TRANSITION`. |
| TRP-26-09 | STAFF/DRIVER không được phân công thử xử lý Incident hoặc MANAGER không có quyền thao tác Manifest item. | HTTP 403 / `FORBIDDEN`. |

## 6. Kịch bản chạy tự động

### 6.1. Collection 70 request gốc

`docs/postman/express-delivery-api.postman_collection.json` chạy toàn bộ API suite. Với TRP, bộ này tự động:
1. Tạo Order và xác nhận tiếp nhận.
2. Tạo Trip; chuyển sang BOARDING.
3. Xác minh DISPATCHED bị chặn bằng 409 khi chưa có Manifest.
4. Thêm Order vào Manifest; xác minh Order sang WAITING_FOR_DISPATCH.
5. STAFF xếp kiện LOADED; gọi GET Manifest và kiểm tra loadedItems/totalItems.
6. Chuyển Trip DISPATCHED → IN_TRANSIT → ARRIVED.
7. STAFF dỡ kiện; xác minh Order AT_DESTINATION.
8. Hoàn tất Trip.

### 6.2. Collection bổ sung US-26

`docs/postman/linh-trp-us26.postman_collection.json` là bộ phụ trợ, không thay đổi số lượng 70 request gốc. Collection tạo hai Order/Package test, một Trip riêng, rồi thực hiện:
- Package A: PENDING_LOAD → MISSING.
- Package B: PENDING_LOAD → LOADED → DAMAGED.
- Kiểm tra hai Order đều INCIDENT_HOLD.
- Kiểm tra Incident LOST_PACKAGE/DAMAGED_PACKAGE được tự tạo với status OPEN.
- Kiểm tra MANAGER nhận thông báo cho cả hai Order.
- Hủy Trip test ở bước cuối để giải phóng xe/tài xế và cho phép chạy lại suite. Order/Incident test vẫn được giữ lại để truy vết; dùng DB reset/seed khi cần môi trường sạch.

## 7. Chạy Newman

Trong PowerShell, từ thư mục gốc repository:

```powershell
cd docs/testing
npm install
npm run test:local
```

`run-newman.ps1` sẽ:
1. Kiểm tra backend local đang chạy.
2. Đăng nhập CUSTOMER/STAFF/MANAGER/ADMIN seed để lấy token; token chỉ truyền runtime cho Newman, không lưu vào JSON.
3. Chạy collection gốc 70 request.
4. Chạy collection bổ sung US-26.
5. Xuất CLI, JSON, JUnit XML và HTML report riêng cho từng suite vào `docs/testing/artifacts/`.

Không chạy song song các suite trên cùng DB. Không chạy nghiệp vụ trên Prism mock vì Prism chỉ mô phỏng schema, không thực hiện state transition/transaction.

## 8. Evidence và bug report

Đặt tên evidence theo `<CASE-ID>_<YYYYMMDD>_<short-description>.<ext>`, ví dụ:
- `TRP-24-02_20261203_dispatch-blocked.png`
- `API-047_20261203_trip-create-response.json`
- `TRP-23-07_20261203_manifest-progress.png`
- `TRP-26-03_20261203_manager-incident-notification.png`

Bug report tối thiểu: Bug ID, Case ID, build SHA, môi trường/role, precondition/test data, steps, expected/actual, HTTP status + error code/log, evidence, severity, assignee, retest result.

Không lưu access token, refresh token, mật khẩu, OTP hoặc dữ liệu cá nhân không cần thiết vào evidence/report commit lên Git.

## 9. Entry/Exit criteria

**Entry:** nhóm chốt build/branch dùng để test; migrations đã deploy; `db:seed` hoàn tất; backend và PostgreSQL local chạy; Postman/Newman dependencies sẵn sàng.

**Exit:** mọi case trong scope có trạng thái Pass/Fail/Blocked/Not Run; Fail có bug; bug đã sửa được retest; regression checklist cập nhật; report/evidence được lưu an toàn. Không chuyển Not Run sang Pass chỉ dựa trên việc đã viết assertion.
