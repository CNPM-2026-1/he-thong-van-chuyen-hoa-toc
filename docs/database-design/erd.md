# ERD cơ sở dữ liệu (PostgreSQL)

CSDL PostgreSQL 16, 22 bảng, theo phạm vi trong [Product Vision](../product/product-vision.md): không xác nhận người nhận bằng OTP, tài xế là dữ liệu danh mục và không có tài khoản, không theo dõi GPS.

- **Xem nhanh / nộp / in:** [ERD-HeThong.pdf](ERD-HeThong.pdf): trang bìa, ERD tổng quan, 4 ERD theo nhóm, bảng enum và quy ước.
- **Mã nguồn sơ đồ:** [`erd/*.puml`](erd/) (PlantUML), ảnh xuất sẵn trong [`erd/png/`](erd/png/).
- **Đối chiếu với ERD SQL Server Sprint 1:** [doi-chieu-postgresql.md](doi-chieu-postgresql.md).

Ký hiệu: PK khóa chính, FK khóa ngoại, UK duy nhất, dấu `*` đỏ là NOT NULL. Quan hệ vẽ kiểu chân chim: hai gạch là một, chân chim là nhiều, vòng tròn là có thể không có.

## Thay đổi so với ERD Sprint 2

| Bảng | Thay đổi | Lý do |
|---|---|---|
| `delivery_otps` | Bỏ bảng | Bỏ xác nhận người nhận bằng OTP; nhân viên quầy xác nhận đã giao và nhập COD |
| `drivers` | Bỏ `user_id`; thêm `full_name`, `phone` (UK) | Tài xế chỉ là dữ liệu danh mục để lập chuyến, không đăng nhập |
| `users.role` | Enum `Role` bỏ `DRIVER` | Còn 4 vai trò: CUSTOMER, STAFF, MANAGER, ADMIN |
| `delivery_attempts` | Bỏ `driver_id` | Người thực hiện trả hàng là nhân viên quầy (`actor_id`) |
| `cod_transactions` | `driver_id` → `collected_by_id` (FK `users`) | Tiền COD do nhân viên quầy bến nhận thu |

`trips.driver_id` giữ nguyên: quản lý nhà xe chọn tài xế từ danh mục khi lập chuyến.

## ERD tổng quan

![ERD tổng quan](erd/png/erd-overview.png)

Sơ đồ tổng quan không vẽ đường từ `users` tới các cột người thao tác (`changed_by_id`, `created_by_id`, `scanned_by_id`, `actor_id`, `collected_by_id`, `reconciled_by_id`, `reported_by_id`, `uploaded_by_id`) để dễ đọc; các đường này có trong ERD theo nhóm.

## Tài khoản và danh mục

![Tài khoản và danh mục](erd/png/erd-accounts-catalog.png)

<details><summary>Bản Mermaid (GitHub tự vẽ)</summary>

```mermaid
erDiagram
  users {
    uuid id PK
    varchar full_name
    varchar email UK "null"
    varchar phone UK
    varchar password_hash
    Role role
    UserStatus status
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  refresh_tokens {
    uuid id PK
    uuid user_id FK
    varchar token_hash
    timestamptz expires_at
    timestamptz revoked_at "null"
    timestamptz created_at
  }
  stations {
    uuid id PK
    varchar code UK
    varchar name
    StationType type
    varchar address
    varchar province
    float8 latitude "null"
    float8 longitude "null"
    varchar phone "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  routes {
    uuid id PK
    varchar code UK
    varchar name
    uuid origin_station_id FK
    uuid destination_station_id FK
    float8 distance_km
    int estimated_duration_minutes
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  vehicles {
    uuid id PK
    varchar plate_number UK
    VehicleType vehicle_type
    float8 capacity_kg
    float8 capacity_volume_m3 "null"
    VehicleStatus status
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  drivers {
    uuid id PK
    varchar full_name
    varchar phone UK
    varchar license_number UK
    varchar license_class "null"
    uuid default_vehicle_id FK "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  price_rules {
    uuid id PK
    uuid route_id FK
    int base_fee_vnd
    int price_per_kg_vnd
    float8 express_multiplier
    int cod_fee_vnd
    timestamptz effective_from
    timestamptz effective_to "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  users ||--o{ refresh_tokens : "phiên"
  stations ||--o{ routes : "bến đi"
  stations ||--o{ routes : "bến đến"
  vehicles |o--o{ drivers : "xe mặc định"
  routes ||--o{ price_rules : "giá của"
```

</details>

## Đơn hàng và kiện hàng

![Đơn hàng và kiện hàng](erd/png/erd-orders.png)

<details><summary>Bản Mermaid (GitHub tự vẽ)</summary>

```mermaid
erDiagram
  orders {
    uuid id PK
    varchar tracking_code UK
    uuid customer_id FK
    varchar sender_name
    varchar sender_phone
    varchar sender_address "null"
    varchar recipient_name
    varchar recipient_phone
    varchar recipient_address "null"
    uuid origin_station_id FK
    uuid destination_station_id FK
    uuid route_id FK
    uuid price_rule_id FK "null"
    varchar description
    int package_count
    int weight_grams
    ServiceLevel service_level
    int cod_amount_vnd
    int shipping_fee_vnd
    OrderStatus status
    int version
    timestamptz delivered_at "null"
    timestamptz returned_at "null"
    varchar note "null"
    timestamptz created_at
    timestamptz updated_at
  }
  packages {
    uuid id PK
    uuid order_id FK
    varchar package_code UK
    varchar qr_code UK
    varchar description "null"
    int weight_grams
    float8 length_cm "null"
    float8 width_cm "null"
    float8 height_cm "null"
    timestamptz created_at
  }
  order_status_history {
    uuid id PK
    uuid order_id FK
    uuid changed_by_id FK
    OrderStatus from_status "null"
    OrderStatus to_status
    varchar reason "null"
    timestamptz changed_at
  }
  users {
    uuid id PK
  }
  stations {
    uuid id PK
  }
  routes {
    uuid id PK
  }
  price_rules {
    uuid id PK
  }
  users ||--o{ orders : "khách tạo"
  stations ||--o{ orders : "bến gửi"
  stations ||--o{ orders : "bến nhận"
  routes ||--o{ orders : "theo tuyến"
  price_rules |o--o{ orders : "tính cước"
  orders ||--o{ packages : "gồm"
  orders ||--o{ order_status_history : "lịch sử"
  users ||--o{ order_status_history : "người đổi"
```

</details>

## Chuyến xe và phiếu kê

![Chuyến xe và phiếu kê](erd/png/erd-trips.png)

<details><summary>Bản Mermaid (GitHub tự vẽ)</summary>

```mermaid
erDiagram
  trips {
    uuid id PK
    varchar code UK
    uuid route_id FK
    uuid vehicle_id FK
    uuid driver_id FK
    timestamptz planned_departure_at
    timestamptz planned_arrival_at "null"
    timestamptz actual_departure_at "null"
    timestamptz actual_arrival_at "null"
    TripStatus status
    int version
    timestamptz created_at
    timestamptz updated_at
  }
  trip_status_history {
    uuid id PK
    uuid trip_id FK
    uuid changed_by_id FK
    TripStatus from_status "null"
    TripStatus to_status
    varchar note "null"
    timestamptz changed_at
  }
  manifests {
    uuid id PK
    uuid trip_id UK,FK
    varchar code UK
    uuid created_by_id FK
    ManifestStatus status
    int version
    timestamptz created_at
    timestamptz updated_at
  }
  manifest_items {
    uuid id PK
    uuid manifest_id FK
    uuid package_id FK
    ManifestItemStatus status
    uuid scanned_by_id FK "null"
    timestamptz loaded_at "null"
    timestamptz unloaded_at "null"
    timestamptz scanned_at "null"
    varchar note "null"
    timestamptz created_at
  }
  routes {
    uuid id PK
  }
  vehicles {
    uuid id PK
  }
  drivers {
    uuid id PK
  }
  packages {
    uuid id PK
  }
  users {
    uuid id PK
  }
  routes ||--o{ trips : "chạy tuyến"
  vehicles ||--o{ trips : "dùng xe"
  drivers ||--o{ trips : "phân công lái"
  trips ||--o{ trip_status_history : "lịch sử"
  users ||--o{ trip_status_history : "người đổi"
  trips ||--o| manifests : "phiếu kê"
  users ||--o{ manifests : "người tạo"
  manifests ||--o{ manifest_items : "gồm"
  packages ||--o{ manifest_items : "là kiện"
  users |o--o{ manifest_items : "người quét"
```

</details>

## Trả hàng, COD, sự cố và thông báo

![Trả hàng, COD, sự cố và thông báo](erd/png/erd-delivery-cod-support.png)

<details><summary>Bản Mermaid (GitHub tự vẽ)</summary>

```mermaid
erDiagram
  delivery_attempts {
    uuid id PK
    uuid order_id FK
    uuid actor_id FK
    DeliveryAttemptStatus status
    varchar recipient_name "null"
    int cod_collected_vnd "null"
    DeliveryFailureReason failure_reason "null"
    varchar note "null"
    jsonb photo_object_keys "null"
    timestamptz delivered_at "null"
    timestamptz created_at
  }
  cod_transactions {
    uuid id PK
    uuid order_id FK
    uuid trip_id FK "null"
    uuid collected_by_id FK "null"
    int amount_vnd
    CodTransactionStatus status
    timestamptz collected_at
    varchar note "null"
  }
  cod_reconciliations {
    uuid id PK
    uuid trip_id FK
    uuid reconciled_by_id FK
    int expected_amount_vnd
    int counted_amount_vnd
    int difference_vnd
    CodReconciliationStatus status
    varchar note "null"
    timestamptz created_at
  }
  cod_reconciliation_items {
    uuid id PK
    uuid reconciliation_id FK
    uuid transaction_id FK
  }
  incidents {
    uuid id PK
    IncidentType type
    IncidentSeverity severity
    IncidentStatus status
    uuid order_id FK "null"
    uuid trip_id FK "null"
    uuid reported_by_id FK
    varchar description
    varchar resolution "null"
    OrderStatus order_previous_status "null"
    jsonb photo_object_keys "null"
    timestamptz created_at
    timestamptz updated_at
  }
  notifications {
    uuid id PK
    uuid user_id FK
    uuid order_id FK "null"
    NotificationType type
    varchar title
    varchar body
    varchar resource_type "null"
    varchar resource_id "null"
    timestamptz read_at "null"
    timestamptz created_at
  }
  media_objects {
    uuid id PK
    varchar object_key UK
    varchar file_name
    varchar content_type
    MediaPurpose purpose
    uuid uploaded_by_id FK
    timestamptz expires_at
    timestamptz created_at
  }
  idempotency_records {
    uuid id PK
    uuid actor_id FK
    varchar operation
    varchar key
    varchar request_hash
    jsonb response
    timestamptz created_at
    timestamptz expires_at
  }
  orders {
    uuid id PK
  }
  trips {
    uuid id PK
  }
  users {
    uuid id PK
  }
  orders ||--o{ delivery_attempts : "lần trả"
  users ||--o{ delivery_attempts : "NV thực hiện"
  orders ||--o{ cod_transactions : "thu hộ"
  trips |o--o{ cod_transactions : "trên chuyến"
  users |o--o{ cod_transactions : "NV thu"
  trips ||--o{ cod_reconciliations : "đối soát"
  users ||--o{ cod_reconciliations : "người đối soát"
  cod_reconciliations ||--o{ cod_reconciliation_items : "gồm"
  cod_transactions ||--o{ cod_reconciliation_items : "được đối soát"
  orders |o--o{ incidents : "liên quan"
  trips |o--o{ incidents : "xảy ra trên"
  users ||--o{ incidents : "người báo"
  users ||--o{ notifications : "nhận"
  orders |o--o{ notifications : "về đơn"
  users ||--o{ media_objects : "tải lên"
  users ||--o{ idempotency_records : "thực hiện"
```

</details>

## Kiểu liệt kê (enum)

| Enum | Giá trị |
|---|---|
| `Role` | CUSTOMER, STAFF, MANAGER, ADMIN |
| `UserStatus` | ACTIVE, LOCKED, INACTIVE |
| `StationType` | BUS_STATION, WAREHOUSE, OFFICE |
| `VehicleType` | VAN, TRUCK, BUS |
| `VehicleStatus` | AVAILABLE, IN_USE, MAINTENANCE |
| `ServiceLevel` | STANDARD, EXPRESS |
| `OrderStatus` | PENDING_RECEIPT, RECEIVED, WAITING_FOR_DISPATCH, IN_TRANSIT, AT_DESTINATION, OUT_FOR_DELIVERY, DELIVERY_FAILED, INCIDENT_HOLD, RETURNING, DELIVERED, RETURNED, CANCELLED |
| `TripStatus` | PLANNED, BOARDING, DISPATCHED, IN_TRANSIT, ARRIVED, COMPLETED, CANCELLED |
| `ManifestStatus` | OPEN, CLOSED |
| `ManifestItemStatus` | PENDING_LOAD, LOADED, UNLOADED, MISSING, DAMAGED |
| `DeliveryAttemptStatus` | DELIVERED, FAILED |
| `DeliveryFailureReason` | RECIPIENT_ABSENT, INVALID_ADDRESS, REFUSED, OTHER |
| `CodTransactionStatus` | PENDING_REMITTANCE, REMITTED, RECONCILED |
| `CodReconciliationStatus` | MATCHED, MISMATCH_PENDING_REVIEW |
| `IncidentType` | DELAY, ACCIDENT, DAMAGED_PACKAGE, LOST_PACKAGE, VEHICLE_FAILURE, RECIPIENT_ISSUE, OTHER |
| `IncidentSeverity` | LOW, MEDIUM, HIGH, CRITICAL |
| `IncidentStatus` | OPEN, IN_PROGRESS, RESOLVED, CLOSED |
| `NotificationType` | ORDER_STATUS, DELIVERY, COD, INCIDENT, TRIP, SYSTEM |
| `MediaPurpose` | DELIVERY_PROOF, INCIDENT_EVIDENCE, OTHER |

## Quy ước

- Khóa chính UUID; tên bảng, tên cột `snake_case`.
- Tiền lưu số nguyên VND (`*_vnd`); khối lượng lưu gram (`weight_grams`).
- Thời gian kiểu `timestamptz`; xóa mềm bằng `deleted_at` ở `users` và các bảng danh mục.
- `version` là khóa lạc quan cho `orders`, `trips`, `manifests`.
- Duy nhất ghép: `manifest_items (manifest_id, package_id)`, `cod_reconciliation_items (reconciliation_id, transaction_id)`, `idempotency_records (actor_id, operation, key)`.

## Cập nhật sơ đồ

Sửa file trong `erd/`, rồi xuất lại ảnh:

```bash
java -DPLANTUML_LIMIT_SIZE=16384 -jar plantuml.jar -tpng -Sdpi=150 -o png docs/database-design/erd/*.puml
```
