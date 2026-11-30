# ERD cơ sở dữ liệu (PostgreSQL)

Sinh từ `backend/prisma/schema.prisma`. GitHub tự vẽ các khối `mermaid` bên dưới thành sơ đồ.
Ký hiệu: `||--o{` một–nhiều, `||--o|` một–một, `|o--o{` khóa ngoại được để trống; PK khóa chính, FK khóa ngoại, UK duy nhất, "null" cho phép trống.

Đối chiếu với ERD SQL Server của nhóm: [doi-chieu-postgresql.md](doi-chieu-postgresql.md).

## Tổng quan quan hệ giữa các bảng

```mermaid
erDiagram
  stations ||--o{ routes : "bến đi"
  stations ||--o{ routes : "bến đến"
  users ||--o| drivers : "tài khoản"
  vehicles |o--o{ drivers : "xe mặc định"
  routes ||--o{ price_rules : "giá của"
  routes ||--o{ trips : "chạy tuyến"
  vehicles ||--o{ trips : "dùng xe"
  drivers ||--o{ trips : "do lái"
  trips ||--o{ trip_locations : "chuyến"
  vehicles ||--o{ trip_locations : "xe"
  drivers ||--o{ trip_locations : "tài xế"
  trips ||--o{ trip_status_history : "chuyến"
  users ||--o{ orders : "khách tạo"
  stations ||--o{ orders : "bến gửi"
  stations ||--o{ orders : "bến nhận"
  routes ||--o{ orders : "theo tuyến"
  price_rules |o--o{ orders : "tính cước"
  orders ||--o{ packages : "thuộc đơn"
  trips ||--o| manifests : "phiếu kê của"
  manifests ||--o{ manifest_items : "dòng của"
  packages ||--o{ manifest_items : "là kiện"
  orders ||--o{ order_status_history : "đơn"
  orders ||--o{ delivery_otps : "đơn"
  drivers ||--o{ delivery_otps : "tài xế"
  orders ||--o{ delivery_attempts : "đơn"
  drivers ||--o{ delivery_attempts : "tài xế"
  orders ||--o{ cod_transactions : "thu hộ cho"
  trips |o--o{ cod_transactions : "trên chuyến"
  drivers |o--o{ cod_transactions : "tài xế"
  trips ||--o{ cod_reconciliations : "chuyến"
  cod_reconciliations ||--o{ cod_reconciliation_items : "thuộc đợt"
  cod_transactions ||--o{ cod_reconciliation_items : "đối soát"
  orders |o--o{ incidents : "liên quan"
  trips |o--o{ incidents : "xảy ra trên"
  users ||--o{ notifications : "người dùng"
  orders |o--o{ notifications : "đơn"
```

## Tài khoản và danh mục

```mermaid
erDiagram
  users {
    string id PK
    string full_name
    string email UK "null"
    string phone UK
    string password_hash
    Role role
    UserStatus status
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  refresh_tokens {
    string id PK
    string user_id FK
    string token_hash
    timestamptz expires_at
    timestamptz revoked_at "null"
    timestamptz created_at
  }
  stations {
    string id PK
    string code UK
    string name
    StationType type
    string address
    string province
    float latitude "null"
    float longitude "null"
    string phone "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  routes {
    string id PK
    string code UK
    string name
    string origin_station_id FK
    string destination_station_id FK
    float distance_km
    int estimated_duration_minutes
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  vehicles {
    string id PK
    string plate_number UK
    VehicleType vehicle_type
    float capacity_kg
    float capacity_volume_m3 "null"
    VehicleStatus status
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  drivers {
    string id PK
    string user_id UK,FK
    string license_number UK
    string license_class "null"
    string default_vehicle_id FK "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  price_rules {
    string id PK
    string route_id FK
    int base_fee_vnd
    int price_per_kg_vnd
    float express_multiplier
    int cod_fee_vnd
    timestamptz effective_from
    timestamptz effective_to "null"
    bool is_active
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at "null"
  }
  users ||--o{ refresh_tokens : "người dùng"
  stations ||--o{ routes : "bến đi"
  stations ||--o{ routes : "bến đến"
  users ||--o| drivers : "tài khoản"
  vehicles |o--o{ drivers : "xe mặc định"
  routes ||--o{ price_rules : "giá của"
```

## Đơn hàng và kiện hàng

```mermaid
erDiagram
  orders {
    string id PK
    string tracking_code UK
    string customer_id FK
    string sender_name
    string sender_phone
    string sender_address "null"
    string recipient_name
    string recipient_phone
    string recipient_address "null"
    string origin_station_id FK
    string destination_station_id FK
    string route_id FK
    string price_rule_id FK "null"
    string description
    int package_count
    int weight_grams
    ServiceLevel service_level
    int cod_amount_vnd
    int shipping_fee_vnd
    OrderStatus status
    int version
    timestamptz delivered_at "null"
    timestamptz returned_at "null"
    string note "null"
    timestamptz created_at
    timestamptz updated_at
  }
  packages {
    string id PK
    string order_id FK
    string package_code UK
    string qr_code UK
    string description "null"
    int weight_grams
    float length_cm "null"
    float width_cm "null"
    float height_cm "null"
    timestamptz created_at
  }
  order_status_history {
    string id PK
    string order_id FK
    string changed_by_id FK
    OrderStatus from_status "null"
    OrderStatus to_status
    string reason "null"
    timestamptz changed_at
  }
  users {
    string id PK
  }
  stations {
    string id PK
  }
  routes {
    string id PK
  }
  price_rules {
    string id PK
  }
  users ||--o{ orders : "khách tạo"
  stations ||--o{ orders : "bến gửi"
  stations ||--o{ orders : "bến nhận"
  routes ||--o{ orders : "theo tuyến"
  price_rules |o--o{ orders : "tính cước"
  orders ||--o{ packages : "thuộc đơn"
  orders ||--o{ order_status_history : "đơn"
  users ||--o{ order_status_history : "người đổi"
  stations ||--o{ routes : "bến đi"
  stations ||--o{ routes : "bến đến"
  routes ||--o{ price_rules : "giá của"
```

## Chuyến xe, phiếu kê và GPS

```mermaid
erDiagram
  trips {
    string id PK
    string code UK
    string route_id FK
    string vehicle_id FK
    string driver_id FK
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
    string id PK
    string trip_id FK
    string changed_by_id FK
    TripStatus from_status "null"
    TripStatus to_status
    string note "null"
    timestamptz changed_at
  }
  trip_locations {
    string id PK
    string trip_id FK
    string vehicle_id FK
    string driver_id FK
    float latitude
    float longitude
    float speed_kph "null"
    float heading_degrees "null"
    timestamptz recorded_at
    timestamptz created_at
  }
  manifests {
    string id PK
    string trip_id UK,FK
    string code UK
    string created_by_id FK
    ManifestStatus status
    int version
    timestamptz created_at
    timestamptz updated_at
  }
  manifest_items {
    string id PK
    string manifest_id FK
    string package_id FK
    ManifestItemStatus status
    string scanned_by_id FK "null"
    timestamptz loaded_at "null"
    timestamptz unloaded_at "null"
    timestamptz scanned_at "null"
    string note "null"
    timestamptz created_at
  }
  routes {
    string id PK
  }
  vehicles {
    string id PK
  }
  drivers {
    string id PK
  }
  packages {
    string id PK
  }
  users {
    string id PK
  }
  routes ||--o{ trips : "chạy tuyến"
  vehicles ||--o{ trips : "dùng xe"
  drivers ||--o{ trips : "do lái"
  trips ||--o{ trip_status_history : "chuyến"
  users ||--o{ trip_status_history : "người đổi"
  trips ||--o{ trip_locations : "chuyến"
  vehicles ||--o{ trip_locations : "xe"
  drivers ||--o{ trip_locations : "tài xế"
  trips ||--o| manifests : "phiếu kê của"
  users ||--o{ manifests : "người tạo"
  manifests ||--o{ manifest_items : "dòng của"
  packages ||--o{ manifest_items : "là kiện"
  users |o--o{ manifest_items : "người quét"
  users ||--o| drivers : "tài khoản"
  vehicles |o--o{ drivers : "xe mặc định"
```

## Giao hàng, COD, sự cố và thông báo

```mermaid
erDiagram
  delivery_otps {
    string id PK
    string order_id FK
    string driver_id FK
    string requested_by_id FK
    string code_hash
    string code_ciphertext
    string idempotency_key UK
    int attempts
    timestamptz expires_at
    timestamptz sent_at
    timestamptz consumed_at "null"
    timestamptz created_at
  }
  delivery_attempts {
    string id PK
    string order_id FK
    string driver_id FK
    string actor_id FK
    DeliveryAttemptStatus status
    string recipient_name "null"
    int cod_collected_vnd "null"
    DeliveryFailureReason failure_reason "null"
    string note "null"
    jsonb photo_object_keys "null"
    timestamptz delivered_at "null"
    timestamptz created_at
  }
  cod_transactions {
    string id PK
    string order_id FK
    string trip_id FK "null"
    string driver_id FK "null"
    int amount_vnd
    CodTransactionStatus status
    timestamptz collected_at
    string note "null"
  }
  cod_reconciliations {
    string id PK
    string trip_id FK
    string reconciled_by_id FK
    int expected_amount_vnd
    int counted_amount_vnd
    int difference_vnd
    CodReconciliationStatus status
    string note "null"
    timestamptz created_at
  }
  cod_reconciliation_items {
    string id PK
    string reconciliation_id FK
    string transaction_id FK
  }
  incidents {
    string id PK
    IncidentType type
    IncidentSeverity severity
    IncidentStatus status
    string order_id FK "null"
    string trip_id FK "null"
    string reported_by_id FK
    string description
    string resolution "null"
    OrderStatus order_previous_status "null"
    jsonb photo_object_keys "null"
    timestamptz created_at
    timestamptz updated_at
  }
  notifications {
    string id PK
    string user_id FK
    string order_id FK "null"
    NotificationType type
    string title
    string body
    string resource_type "null"
    string resource_id "null"
    timestamptz read_at "null"
    timestamptz created_at
  }
  media_objects {
    string id PK
    string object_key UK
    string file_name
    string content_type
    MediaPurpose purpose
    string uploaded_by_id FK
    timestamptz expires_at
    timestamptz created_at
  }
  idempotency_records {
    string id PK
    string actor_id FK
    string operation
    string key
    string request_hash
    jsonb response
    timestamptz created_at
    timestamptz expires_at
  }
  orders {
    string id PK
  }
  trips {
    string id PK
  }
  drivers {
    string id PK
  }
  users {
    string id PK
  }
  orders ||--o{ delivery_otps : "đơn"
  drivers ||--o{ delivery_otps : "tài xế"
  users ||--o{ delivery_otps : "người yêu cầu"
  orders ||--o{ delivery_attempts : "đơn"
  drivers ||--o{ delivery_attempts : "tài xế"
  users ||--o{ delivery_attempts : "người thực hiện"
  orders ||--o{ cod_transactions : "thu hộ cho"
  trips |o--o{ cod_transactions : "trên chuyến"
  drivers |o--o{ cod_transactions : "tài xế"
  trips ||--o{ cod_reconciliations : "chuyến"
  users ||--o{ cod_reconciliations : "người đối soát"
  cod_reconciliations ||--o{ cod_reconciliation_items : "thuộc đợt"
  cod_transactions ||--o{ cod_reconciliation_items : "đối soát"
  orders |o--o{ incidents : "liên quan"
  trips |o--o{ incidents : "xảy ra trên"
  users ||--o{ incidents : "người báo"
  users ||--o{ notifications : "người dùng"
  orders |o--o{ notifications : "đơn"
  users ||--o{ media_objects : "người tải lên"
  users ||--o{ idempotency_records : "người thực hiện"
  users ||--o{ orders : "khách tạo"
  drivers ||--o{ trips : "do lái"
  users ||--o| drivers : "tài khoản"
```
