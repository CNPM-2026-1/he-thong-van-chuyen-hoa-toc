# API contract chung - bản dùng để đồng bộ Sprint 1

Tài liệu rút gọn này cụ thể hóa các quy ước chung trong kế hoạch Sprint 1. Chi tiết endpoint và schema được quản lý tập trung tại [openapi.yaml](openapi.yaml).

## 1. Quy ước chung

- Base path: `/api/v1`; dữ liệu gửi/nhận JSON.
- Vai trò: `CUSTOMER`, `STAFF`, `MANAGER`, `ADMIN` (từ Sprint 3 bỏ `DRIVER`; tài xế là dữ liệu danh mục, không có tài khoản).
- Header xác thực: `Authorization: Bearer <accessToken>`.
- Danh sách trả về đúng cấu trúc `{ "items": [...], "page": 1, "total": 0 }`.
- Lỗi trả về `{ "code": "...", "message": "..." }`.
- Mã lỗi đề xuất thống nhất: `VALIDATION_ERROR` (400), `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `UNPROCESSABLE_ENTITY` (422), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500). `message` không chứa stack trace, token, OTP hoặc dữ liệu nhạy cảm.
- Login trả về `{ "accessToken": "...", "refreshToken": "...", "user": {...} }`.
- ID dùng UUID; thời gian ISO-8601 UTC; tiền là số nguyên VND; khối lượng là gram.
- POST tạo/cập nhật nghiệp vụ có thể bị gửi lại sau timeout phải nhận `Idempotency-Key` dạng UUID (đã khai báo trong OpenAPI). Cùng actor + operation + key + request hash trả lại cùng kết quả; với endpoint public, key scope theo operation. Dùng lại key với payload khác trả `409 CONFLICT`. Backend giữ key tối thiểu 24 giờ (đề xuất).

## 2. Ví dụ đăng nhập

`POST /api/v1/auth/login`

Request:

```json
{
  "identifier": "customer@example.com",
  "password": "Password123!"
}
```

Response `200`:

```json
{
  "accessToken": "eyJhbGciOi...access",
  "refreshToken": "eyJhbGciOi...refresh",
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "fullName": "Nguyen Van A",
    "email": "customer@example.com",
    "phone": "0900000001",
    "role": "CUSTOMER",
    "status": "ACTIVE"
  }
}
```

## 3. Ví dụ danh sách bến

`GET /api/v1/stations?page=1&pageSize=20&search=Ha Noi`

Response `200`:

```json
{
  "items": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "code": "HN-01",
      "name": "Ben xe Ha Noi",
      "type": "BUS_STATION",
      "address": "Ben xe My Dinh, Ha Noi",
      "province": "Ha Noi",
      "latitude": 21.0285,
      "longitude": 105.8542,
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

## 4. Ví dụ lỗi

Response `400`:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "weightGrams must be a positive integer"
}
```

## 5. Quy tắc tích hợp

- Không tự đặt tên field hoặc enum khác OpenAPI. Nếu cần thay đổi, cập nhật `openapi.yaml` trước rồi thông báo các cặp mobile/web/backend.
- Client không tự tính giá cuối cùng; backend tính lại từ `price_rules` có hiệu lực.
- Không cho client tự cập nhật trạng thái đơn bất kỳ. Dùng endpoint nghiệp vụ tương ứng (nhận tại quầy, điều phối chuyến, xác nhận giao hàng).
- `DELETE` trên danh mục là xóa mềm/vô hiệu hóa; đơn/chuyến đã tham chiếu không bị mất.
- Các request `PATCH` là cập nhật một phần: chỉ các trường có trong payload mới thay đổi; payload rỗng bị từ chối.
- Những ví dụ ở đây là dữ liệu giả để phát triển giao diện, không phải dữ liệu thật.
- OpenAPI bao gồm API nền tảng Sprint 1 (auth, users, danh mục) và API nghiệp vụ các sprint sau theo đúng đầu mục TV8; API sprint sau, enum, quyền và công thức dưới đây vẫn là đề xuất độc lập của TV7/TV8, không hàm ý đã được các đầu mục khác duyệt.
- Quy tắc tính cước đề xuất: `weightKg = weightGrams / 1000`; `weightFeeVnd = ceil(weightKg * pricePerKgVnd)`; `subTotalVnd = baseFeeVnd + weightFeeVnd`; phí EXPRESS là `ceil(subTotalVnd * (expressMultiplier - 1))`, STANDARD không cộng phí này; cộng `codFeeVnd` khi `codAmountVnd > 0`. Backend tính lại tại thời điểm tạo đơn. Nếu không có đúng một bảng giá hoạt động phù hợp tuyến/thời điểm, trả `409 CONFLICT`.
- Mặc định quyền theo resource: CUSTOMER chỉ trên đơn của mình; STAFF và MANAGER chưa giới hạn theo bến; ADMIN toàn hệ thống và mọi thao tác được audit. API phải kiểm tra phạm vi ở backend; `x-roles` chỉ mô tả role, không thay thế kiểm tra quyền sở hữu/phân công.
- Mọi thay đổi trạng thái phải kiểm tra chuyển trạng thái hợp lệ, điều kiện nghiệp vụ và cập nhật bản ghi + lịch sử trong một transaction. Không cho client gửi trực tiếp trạng thái đích tùy ý; endpoint chuyên biệt quyết định trạng thái kế tiếp.
- Gửi lại request chỉ an toàn với `Idempotency-Key`; retry sau 401 bằng refresh một lần, sau 429 theo `Retry-After`; không tự retry lỗi 4xx khác.


## 6. Ví dụ response cho toàn bộ endpoint

Mỗi operation dưới đây có một ví dụ response thành công. Đây là dữ liệu giả để mobile/web dựng giao diện; giá trị và schema chính thức nằm ở `openapi.yaml`. Response list giữ nguyên envelope `{ "items", "page", "total" }`.

### POST `/auth/login` - Đăng nhập

HTTP `200`

```json
{
  "accessToken": "<access-token>",
  "refreshToken": "<refresh-token>",
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "fullName": "Nguyen Van A",
    "email": "customer@example.com",
    "phone": "0900000001",
    "role": "CUSTOMER",
    "status": "ACTIVE",
    "createdAt": "2026-11-11T08:00:00Z"
  }
}
```

### POST `/auth/logout` - Đăng xuất / thu hồi refresh token

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### GET `/auth/me` - Lấy thông tin tài khoản hiện tại

HTTP `200`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "0900000001",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### POST `/auth/refresh` - Làm mới access/refresh token

HTTP `200`

```json
{
  "accessToken": "<new-access-token>",
  "refreshToken": "<new-refresh-token>"
}
```

### POST `/auth/register` - Đăng ký tài khoản khách hàng

HTTP `201`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "0900000001",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### GET `/cod/reconciliations` - Lịch sử đối soát COD theo chuyến

Chỉ MANAGER/ADMIN. Lọc `tripId`, `status`; `search` theo mã chuyến.

HTTP `200`

```json
{
  "items": [
    {
      "id": "eeeeeeee-1111-4111-8111-111111111111",
      "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
      "tripCode": "TRIP-HN-HCM-01",
      "reconciledById": "13131313-1313-4131-8131-131313131313",
      "reconciledByName": "Pham Van D",
      "transactionCount": 1,
      "expectedAmountVnd": 500000,
      "countedAmountVnd": 500000,
      "differenceVnd": 0,
      "status": "MATCHED",
      "note": "Ban giao COD cuoi chuyen",
      "createdAt": "2026-11-11T10:00:00Z"
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/cod/reconciliations` - Tạo phiếu đối soát COD

HTTP `201`

```json
{
  "id": "eeeeeeee-1111-4111-8111-111111111111",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "expectedAmountVnd": 500000,
  "countedAmountVnd": 500000,
  "differenceVnd": 0,
  "status": "MATCHED",
  "createdAt": "2026-11-11T10:00:00Z"
}
```

### GET `/cod/transactions` - Danh sách giao dịch COD

Chỉ MANAGER/ADMIN. Lọc `status`, `tripId`; `search` theo mã vận đơn hoặc tên người nhận.

HTTP `200`

```json
{
  "items": [
    {
      "id": "dddddddd-1111-4111-8111-111111111111",
      "orderId": "99999999-9999-4999-8999-999999999999",
      "trackingCode": "HT202611110001",
      "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
      "tripCode": "TRIP-HN-HCM-01",
      "collectedById": "12121212-1212-4121-8121-121212121212",
      "collectedByName": "Tran Thi B",
      "amountVnd": 500000,
      "status": "PENDING_REMITTANCE",
      "collectedAt": "2026-11-11T09:00:00Z",
      "note": null
    }
  ],
  "page": 1,
  "total": 1
}
```

### GET `/drivers` - Danh sách tài xế

HTTP `200`

```json
{
  "items": [
    {
      "id": "66666666-6666-4666-8666-666666666666",
      "fullName": "Le Van C",
      "phone": "0900000003",
      "licenseNumber": "B2-123456",
      "defaultVehicleId": "55555555-5555-4555-8555-555555555555",
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/drivers` - Thêm tài xế vào danh mục

Body: `fullName`, `phone`, `licenseNumber` (bắt buộc), `licenseClass`, `defaultVehicleId`, `isActive`. Không tạo tài khoản đăng nhập. Trùng số GPLX hoặc SĐT với tài xế đang hoạt động trả 409 `DUPLICATE`.

HTTP `201`

```json
{
  "id": "66666666-6666-4666-8666-666666666666",
  "fullName": "Le Van C",
  "phone": "0900000003",
  "licenseNumber": "B2-123456",
  "defaultVehicleId": "55555555-5555-4555-8555-555555555555",
  "isActive": true
}
```

### GET `/drivers/{driverId}` - Chi tiết tài xế

HTTP `200`

```json
{
  "id": "66666666-6666-4666-8666-666666666666",
  "fullName": "Le Van C",
  "phone": "0900000003",
  "licenseNumber": "B2-123456",
  "defaultVehicleId": "55555555-5555-4555-8555-555555555555",
  "isActive": true
}
```

### PATCH `/drivers/{driverId}` - Cập nhật tài xế

HTTP `200`

```json
{
  "id": "66666666-6666-4666-8666-666666666666",
  "fullName": "Le Van C",
  "phone": "0900000003",
  "licenseNumber": "B2-123456",
  "defaultVehicleId": "55555555-5555-4555-8555-555555555555",
  "isActive": true
}
```

### DELETE `/drivers/{driverId}` - Xóa mềm tài xế

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### GET `/incidents` - Danh sách sự cố

Chỉ MANAGER/ADMIN (cả 4 endpoint sự cố). Lọc `type`, `status`, `severity`; `search` trong mô tả.

HTTP `200`

```json
{
  "items": [
    {
      "id": "ffffffff-1111-4111-8111-111111111111",
      "type": "DAMAGED_PACKAGE",
      "severity": "MEDIUM",
      "status": "OPEN",
      "orderId": "99999999-9999-4999-8999-999999999999",
      "trackingCode": "HT202611110001",
      "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
      "tripCode": "TRIP-HN-HCM-01",
      "reportedBy": "13131313-1313-4131-8131-131313131313",
      "description": "Bao bi bi rach",
      "createdAt": "2026-11-11T09:20:00Z"
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/incidents` - Báo sự cố

HTTP `201`

```json
{
  "id": "ffffffff-1111-4111-8111-111111111111",
  "type": "DAMAGED_PACKAGE",
  "severity": "MEDIUM",
  "status": "OPEN",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "tripCode": "TRIP-HN-HCM-01",
  "reportedBy": "13131313-1313-4131-8131-131313131313",
  "description": "Bao bi bi rach",
  "createdAt": "2026-11-11T09:20:00Z"
}
```

### GET `/incidents/{incidentId}` - Chi tiết sự cố

HTTP `200`

```json
{
  "id": "ffffffff-1111-4111-8111-111111111111",
  "type": "DAMAGED_PACKAGE",
  "severity": "MEDIUM",
  "status": "OPEN",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "tripCode": "TRIP-HN-HCM-01",
  "reportedBy": "13131313-1313-4131-8131-131313131313",
  "description": "Bao bi bi rach",
  "createdAt": "2026-11-11T09:20:00Z"
}
```

### PATCH `/incidents/{incidentId}` - Cập nhật/xử lý sự cố

HTTP `200`

```json
{
  "id": "ffffffff-1111-4111-8111-111111111111",
  "type": "DAMAGED_PACKAGE",
  "severity": "MEDIUM",
  "status": "RESOLVED",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "tripCode": "TRIP-HN-HCM-01",
  "reportedBy": "13131313-1313-4131-8131-131313131313",
  "description": "Bao bi bi rach",
  "createdAt": "2026-11-11T09:20:00Z",
  "resolution": "Da dong goi lai va xac nhan voi quan ly",
  "updatedAt": "2026-11-11T10:00:00Z"
}
```

### PATCH `/manifest/items/{itemId}` - Cập nhật trạng thái kiện trong manifest

HTTP `200`

```json
{
  "id": "bbbbbbbb-1111-4111-8111-111111111111",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "status": "PENDING_LOAD"
}
```

### POST `/media/presigned-uploads` - Cấp URL upload ảnh/chứng từ

HTTP `201`

```json
{
  "uploadUrl": "https://storage.example.com/presigned-upload",
  "objectKey": "delivery-proof/2026/11/random-id.jpg",
  "expiresInSeconds": 300,
  "requiredHeaders": {
    "Content-Type": "image/jpeg"
  }
}
```

### GET `/orders` - Danh sách đơn hàng

HTTP `200`

```json
{
  "items": [
    {
      "id": "99999999-9999-4999-8999-999999999999",
      "trackingCode": "HT202611110001",
      "customerId": "11111111-1111-4111-8111-111111111111",
      "recipientName": "Tran Thi D",
      "recipientPhone": "0900000004",
      "originStationId": "22222222-2222-4222-8222-222222222222",
      "destinationStationId": "44444444-4444-4444-8444-444444444444",
      "description": "Tai nghe khong day",
      "packageCount": 1,
      "weightGrams": 2000,
      "serviceLevel": "EXPRESS",
      "codAmountVnd": 500000,
      "shippingFeeVnd": 91000,
      "status": "PENDING_RECEIPT",
      "createdAt": "2026-11-11T08:00:00Z",
      "updatedAt": "2026-11-11T08:00:00Z"
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/orders` - Tạo đơn hàng

HTTP `201`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "PENDING_RECEIPT",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T08:00:00Z"
}
```

### GET `/orders/{orderId}` - Chi tiết đơn hàng

HTTP `200`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "PENDING_RECEIPT",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T08:00:00Z"
}
```

### POST `/orders/{orderId}/cancel` - Hủy đơn

HTTP `200`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "CANCELLED",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T09:00:00Z"
}
```

### POST `/orders/{orderId}/delivery/confirm` - Nhân viên quầy xác nhận đã trả hàng và nhập COD

Body: `codCollectedVnd` (phải bằng COD của đơn, khác thì 409 `COD_AMOUNT_MISMATCH`), `recipientName`, `photoObjectKeys`, `note`. Đơn phải ở `OUT_FOR_DELIVERY`.

HTTP `200`

```json
{
  "id": "cccccccc-1111-4111-8111-111111111111",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "actorId": "12121212-1212-4121-8121-121212121212",
  "status": "DELIVERED",
  "recipientName": "Tran Thi D",
  "deliveredAt": "2026-11-11T09:00:00Z",
  "codCollectedVnd": 500000,
  "photoObjectKeys": [
    "delivery-proof/2026/11/image-001.jpg"
  ]
}
```

### POST `/orders/{orderId}/delivery/failed` - Ghi nhận trả hàng thất bại

HTTP `200`

```json
{
  "id": "cccccccc-1111-4111-8111-111111111111",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "actorId": "12121212-1212-4121-8121-121212121212",
  "status": "FAILED",
  "recipientName": "Tran Thi D",
  "codCollectedVnd": 0,
  "photoObjectKeys": [
    "delivery-proof/2026/11/image-001.jpg"
  ]
}
```

### POST `/orders/{orderId}/delivery/start` - Bắt đầu trả hàng tại quầy

HTTP `200`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "OUT_FOR_DELIVERY",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T09:00:00Z"
}
```

### POST `/orders/{orderId}/receipt` - Xác nhận tiếp nhận đơn tại quầy

HTTP `200`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "RECEIVED",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T09:00:00Z"
}
```

### POST `/orders/{orderId}/return` - Bắt đầu hoàn hàng

HTTP `200`

```json
{
  "id": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "customerId": "11111111-1111-4111-8111-111111111111",
  "recipientName": "Tran Thi D",
  "recipientPhone": "0900000004",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "description": "Tai nghe khong day",
  "packageCount": 1,
  "weightGrams": 2000,
  "serviceLevel": "EXPRESS",
  "codAmountVnd": 500000,
  "shippingFeeVnd": 91000,
  "status": "RETURNING",
  "createdAt": "2026-11-11T08:00:00Z",
  "updatedAt": "2026-11-11T09:00:00Z"
}
```

### GET `/orders/{orderId}/tracking` - Theo dõi trạng thái đơn

HTTP `200`

```json
{
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "currentStatus": "IN_TRANSIT",
  "events": [
    {
      "status": "IN_TRANSIT",
      "occurredAt": "2026-11-11T08:31:00Z",
      "stationName": "Tren duong van chuyen",
      "note": "Xe da roi ben"
    }
  ]
}
```

### GET `/price-rules` - Danh sách bảng giá

HTTP `200`

```json
{
  "items": [
    {
      "id": "88888888-8888-4888-8888-888888888888",
      "routeId": "33333333-3333-4333-8333-333333333333",
      "baseFeeVnd": 30000,
      "pricePerKgVnd": 12000,
      "expressMultiplier": 1.5,
      "codFeeVnd": 10000,
      "effectiveFrom": "2026-11-01T00:00:00Z",
      "effectiveTo": "2026-12-01T00:00:00Z",
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/price-rules` - Tạo bảng giá

HTTP `201`

```json
{
  "id": "88888888-8888-4888-8888-888888888888",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "baseFeeVnd": 30000,
  "pricePerKgVnd": 12000,
  "expressMultiplier": 1.5,
  "codFeeVnd": 10000,
  "effectiveFrom": "2026-11-01T00:00:00Z",
  "effectiveTo": "2026-12-01T00:00:00Z",
  "isActive": true
}
```

### GET `/price-rules/{priceRuleId}` - Chi tiết bảng giá

HTTP `200`

```json
{
  "id": "88888888-8888-4888-8888-888888888888",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "baseFeeVnd": 30000,
  "pricePerKgVnd": 12000,
  "expressMultiplier": 1.5,
  "codFeeVnd": 10000,
  "effectiveFrom": "2026-11-01T00:00:00Z",
  "effectiveTo": "2026-12-01T00:00:00Z",
  "isActive": true
}
```

### PATCH `/price-rules/{priceRuleId}` - Cập nhật bảng giá

HTTP `200`

```json
{
  "id": "88888888-8888-4888-8888-888888888888",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "baseFeeVnd": 30000,
  "pricePerKgVnd": 12000,
  "expressMultiplier": 1.5,
  "codFeeVnd": 10000,
  "effectiveFrom": "2026-11-01T00:00:00Z",
  "effectiveTo": "2026-12-01T00:00:00Z",
  "isActive": true
}
```

### DELETE `/price-rules/{priceRuleId}` - Xóa mềm bảng giá

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### POST `/pricing/quotes` - Tính cước vận chuyển

HTTP `200`

```json
{
  "currency": "VND",
  "baseFeeVnd": 30000,
  "weightFeeVnd": 24000,
  "expressFeeVnd": 27000,
  "codFeeVnd": 10000,
  "totalVnd": 91000,
  "ruleId": "88888888-8888-4888-8888-888888888888"
}
```

### GET `/routes` - Danh sách tuyến

HTTP `200`

```json
{
  "items": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "code": "HN-HCM",
      "name": "Ha Noi - TP Ho Chi Minh",
      "originStationId": "22222222-2222-4222-8222-222222222222",
      "destinationStationId": "44444444-4444-4444-8444-444444444444",
      "distanceKm": 1700,
      "estimatedDurationMinutes": 1800,
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/routes` - Tạo tuyến

HTTP `201`

```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "code": "HN-HCM",
  "name": "Ha Noi - TP Ho Chi Minh",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "distanceKm": 1700,
  "estimatedDurationMinutes": 1800,
  "isActive": true
}
```

### GET `/routes/{routeId}` - Chi tiết tuyến

HTTP `200`

```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "code": "HN-HCM",
  "name": "Ha Noi - TP Ho Chi Minh",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "distanceKm": 1700,
  "estimatedDurationMinutes": 1800,
  "isActive": true
}
```

### PATCH `/routes/{routeId}` - Cập nhật tuyến

HTTP `200`

```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "code": "HN-HCM",
  "name": "Ha Noi - TP Ho Chi Minh",
  "originStationId": "22222222-2222-4222-8222-222222222222",
  "destinationStationId": "44444444-4444-4444-8444-444444444444",
  "distanceKm": 1700,
  "estimatedDurationMinutes": 1800,
  "isActive": true
}
```

### DELETE `/routes/{routeId}` - Xóa mềm tuyến

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### GET `/stations` - Danh sách bến

HTTP `200`

```json
{
  "items": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "code": "HN-01",
      "name": "Ben xe Ha Noi",
      "type": "BUS_STATION",
      "address": "Ben xe My Dinh, Ha Noi",
      "province": "Ha Noi",
      "latitude": 21.0285,
      "longitude": 105.8542,
      "phone": "02430000000",
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/stations` - Tạo bến

HTTP `201`

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "code": "HN-01",
  "name": "Ben xe Ha Noi",
  "type": "BUS_STATION",
  "address": "Ben xe My Dinh, Ha Noi",
  "province": "Ha Noi",
  "latitude": 21.0285,
  "longitude": 105.8542,
  "phone": "02430000000",
  "isActive": true
}
```

### GET `/stations/{stationId}` - Chi tiết bến

HTTP `200`

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "code": "HN-01",
  "name": "Ben xe Ha Noi",
  "type": "BUS_STATION",
  "address": "Ben xe My Dinh, Ha Noi",
  "province": "Ha Noi",
  "latitude": 21.0285,
  "longitude": 105.8542,
  "phone": "02430000000",
  "isActive": true
}
```

### PATCH `/stations/{stationId}` - Cập nhật bến

HTTP `200`

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "code": "HN-01",
  "name": "Ben xe Ha Noi",
  "type": "BUS_STATION",
  "address": "Ben xe My Dinh, Ha Noi",
  "province": "Ha Noi",
  "latitude": 21.0285,
  "longitude": 105.8542,
  "phone": "02430000000",
  "isActive": true
}
```

### DELETE `/stations/{stationId}` - Xóa mềm bến

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### GET `/statistics/cod` - Thống kê COD

HTTP `200`

```json
{
  "from": "2026-11-01",
  "to": "2026-11-11",
  "collectedVnd": 125000000,
  "reconciledVnd": 120000000,
  "pendingVnd": 5000000
}
```

### GET `/statistics/orders` - Thống kê đơn hàng

HTTP `200`

```json
{
  "from": "2026-11-01",
  "to": "2026-11-11",
  "byStatus": {
    "IN_TRANSIT": 85,
    "DELIVERED": 980
  },
  "byServiceLevel": {
    "STANDARD": 700,
    "EXPRESS": 500
  }
}
```

### GET `/statistics/overview` - Thống kê tổng quan

HTTP `200`

```json
{
  "from": "2026-11-01",
  "to": "2026-11-11",
  "totalOrders": 1200,
  "ordersInTransit": 85,
  "deliveredOrders": 980,
  "returnedOrders": 12,
  "totalCodVnd": 125000000,
  "openIncidents": 3
}
```

### GET `/trips` - Danh sách chuyến xe

HTTP `200`

```json
{
  "items": [
    {
      "id": "aaaaaaaa-1111-4111-8111-111111111111",
      "code": "TRIP-HN-HCM-001",
      "routeId": "33333333-3333-4333-8333-333333333333",
      "vehicleId": "55555555-5555-4555-8555-555555555555",
      "driverId": "66666666-6666-4666-8666-666666666666",
      "plannedDepartureAt": "2026-11-12T08:00:00Z",
      "plannedArrivalAt": "2026-11-13T08:00:00Z",
      "status": "PLANNED"
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/trips` - Tạo chuyến xe

HTTP `201`

```json
{
  "id": "aaaaaaaa-1111-4111-8111-111111111111",
  "code": "TRIP-HN-HCM-001",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "vehicleId": "55555555-5555-4555-8555-555555555555",
  "driverId": "66666666-6666-4666-8666-666666666666",
  "plannedDepartureAt": "2026-11-12T08:00:00Z",
  "plannedArrivalAt": "2026-11-13T08:00:00Z",
  "status": "PLANNED"
}
```

### GET `/trips/{tripId}` - Chi tiết chuyến xe

HTTP `200`

```json
{
  "id": "aaaaaaaa-1111-4111-8111-111111111111",
  "code": "TRIP-HN-HCM-001",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "vehicleId": "55555555-5555-4555-8555-555555555555",
  "driverId": "66666666-6666-4666-8666-666666666666",
  "plannedDepartureAt": "2026-11-12T08:00:00Z",
  "plannedArrivalAt": "2026-11-13T08:00:00Z",
  "status": "PLANNED"
}
```

### GET `/public/tracking/{trackingCode}` - Tra cứu công khai theo mã vận đơn

Không cần đăng nhập. Không trả SĐT, địa chỉ hay ghi chú nội bộ; tên người nhận được che. HTTP `200`

```json
{
  "trackingCode": "HT202611110001",
  "currentStatus": "AT_DESTINATION",
  "currentStatusLabel": "Đã đến bến nhận, chờ người nhận ra lấy",
  "serviceLevel": "EXPRESS",
  "packageCount": 1,
  "recipientName": "T*** T** D",
  "originStation": { "code": "HN-01", "name": "Ben xe Ha Noi", "address": "Ben xe My Dinh, Ha Noi", "phone": "02430000000" },
  "destinationStation": { "code": "HCM-01", "name": "Ben xe Mien Dong", "address": "292 Dinh Bo Linh, Binh Thanh, TP Ho Chi Minh", "phone": "02830000000" },
  "createdAt": "2026-11-11T08:00:00Z",
  "deliveredAt": null,
  "events": [
    { "status": "PENDING_RECEIPT", "label": "Chờ gửi hàng tại bến", "occurredAt": "2026-11-11T08:00:00Z", "stationName": "Ben xe Ha Noi" }
  ]
}
```

### GET `/trips/{tripId}/manifest` - Xem manifest chuyến

HTTP `200`

```json
{
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "items": [],
  "totalItems": 0,
  "loadedItems": 0
}
```

### POST `/trips/{tripId}/manifest/items` - Thêm đơn vào manifest

HTTP `201`

```json
{
  "id": "bbbbbbbb-1111-4111-8111-111111111111",
  "tripId": "aaaaaaaa-1111-4111-8111-111111111111",
  "orderId": "99999999-9999-4999-8999-999999999999",
  "trackingCode": "HT202611110001",
  "status": "PENDING_LOAD"
}
```

### PATCH `/trips/{tripId}/status` - Cập nhật trạng thái chuyến

Chỉ MANAGER/ADMIN (xác nhận xuất bến, đến bến, hoàn thành, hủy).

HTTP `200`

```json
{
  "id": "aaaaaaaa-1111-4111-8111-111111111111",
  "code": "TRIP-HN-HCM-001",
  "routeId": "33333333-3333-4333-8333-333333333333",
  "vehicleId": "55555555-5555-4555-8555-555555555555",
  "driverId": "66666666-6666-4666-8666-666666666666",
  "plannedDepartureAt": "2026-11-12T08:00:00Z",
  "plannedArrivalAt": "2026-11-13T08:00:00Z",
  "status": "IN_TRANSIT",
  "actualDepartureAt": "2026-11-12T08:05:00Z"
}
```

### GET `/users` - Danh sách tài khoản

HTTP `200`

```json
{
  "items": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "fullName": "Nguyen Van A",
      "email": "customer@example.com",
      "phone": "0900000001",
      "role": "CUSTOMER",
      "status": "ACTIVE",
      "createdAt": "2026-11-11T08:00:00Z"
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/users` - Tạo tài khoản nhân viên/quản lý

`role`: `STAFF`, `MANAGER` hoặc `ADMIN`; chỉ ADMIN tạo được MANAGER/ADMIN.


HTTP `201`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Tran Thi B",
  "email": "staff@example.com",
  "phone": "0900000002",
  "role": "STAFF",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### GET `/users/{userId}` - Chi tiết tài khoản

HTTP `200`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "0900000001",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### PATCH `/users/{userId}` - Cập nhật tài khoản

HTTP `200`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "0900000001",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### DELETE `/users/{userId}` - Xóa mềm tài khoản

HTTP `200`

```json
{
  "message": "Operation completed"
}
```

### PATCH `/users/{userId}/status` - Khóa/mở khóa tài khoản

HTTP `200`

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "phone": "0900000001",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "createdAt": "2026-11-11T08:00:00Z"
}
```

### GET `/vehicles` - Danh sách xe

HTTP `200`

```json
{
  "items": [
    {
      "id": "55555555-5555-4555-8555-555555555555",
      "plateNumber": "29H-12345",
      "vehicleType": "TRUCK",
      "capacityKg": 5000,
      "capacityVolumeM3": 25,
      "status": "AVAILABLE",
      "isActive": true
    }
  ],
  "page": 1,
  "total": 1
}
```

### POST `/vehicles` - Tạo xe

HTTP `201`

```json
{
  "id": "55555555-5555-4555-8555-555555555555",
  "plateNumber": "29H-12345",
  "vehicleType": "TRUCK",
  "capacityKg": 5000,
  "capacityVolumeM3": 25,
  "status": "AVAILABLE",
  "isActive": true
}
```

### GET `/vehicles/{vehicleId}` - Chi tiết xe

HTTP `200`

```json
{
  "id": "55555555-5555-4555-8555-555555555555",
  "plateNumber": "29H-12345",
  "vehicleType": "TRUCK",
  "capacityKg": 5000,
  "capacityVolumeM3": 25,
  "status": "AVAILABLE",
  "isActive": true
}
```

### PATCH `/vehicles/{vehicleId}` - Cập nhật xe

HTTP `200`

```json
{
  "id": "55555555-5555-4555-8555-555555555555",
  "plateNumber": "29H-12345",
  "vehicleType": "TRUCK",
  "capacityKg": 5000,
  "capacityVolumeM3": 25,
  "status": "AVAILABLE",
  "isActive": true
}
```

### DELETE `/vehicles/{vehicleId}` - Xóa mềm xe

HTTP `200`

```json
{
  "message": "Operation completed"
}
```


## 7. Hợp đồng bổ sung cho Sprint 2 – Bộ 2

### 7.1 Mô hình Manifest

- Một `Manifest` gắn với một `Trip`.
- Một `ManifestItem` đại diện cho một `Package` vật lý, không phải toàn bộ Order.
- Request `POST /trips/{tripId}/manifest/items` vẫn nhận `{ "orderId": "uuid" }`; backend lấy toàn bộ Package của Order và tạo từng ManifestItem.
- Response thêm `manifestId`, `addedCount` và `items[]`; mỗi item có `packageId` và `packageCode`.
- Order phải ở trạng thái `RECEIVED` hoặc `WAITING_FOR_DISPATCH`, đúng tuyến của Trip, có đủ Package theo `packageCount`, và không có kiện đang nằm trong một Trip chưa kết thúc.
- Đây là quyết định kỹ thuật tạm thời bám theo cặp `KienHang`–`ChiTietPhieuKe` trong ERD của nhánh `database`; cần TV5/nhóm xác nhận trước khi merge.

### 7.2 Chuyển trạng thái vận hành

- Trip: `PLANNED → BOARDING → DISPATCHED → IN_TRANSIT → ARRIVED → COMPLETED`; hủy chỉ từ `PLANNED` hoặc `BOARDING`.
- Không cho `DISPATCHED` nếu manifest rỗng hoặc còn kiện chưa `LOADED`.
- Khi Trip chuyển `IN_TRANSIT`, các Order thuộc manifest chuyển `IN_TRANSIT` và ghi lịch sử.
- Chỉ cho kiện `UNLOADED` khi Trip `ARRIVED`; Order chuyển `AT_DESTINATION` khi toàn bộ kiện của Order đã dỡ.
- Kiện `MISSING`/`DAMAGED` tạo Incident và đưa Order vào `INCIDENT_HOLD`.
- Trả hàng chỉ bắt đầu khi Trip `ARRIVED` và toàn bộ kiện của Order `UNLOADED`.
- Nhân viên quầy xác nhận `DELIVERED`; COD nhập phải khớp `codAmountVnd`.

### 7.3 Idempotency và realtime

- Những write operation có thể được retry sau timeout sử dụng header `Idempotency-Key` dạng UUID.
- Cùng actor + operation + key + request payload trong 24 giờ trả lại response đầu tiên; dùng lại key với payload khác trả 409.
- Socket.IO dùng access token ở handshake `auth.token`; refresh token không được gửi qua socket.
- Event realtime là server-authoritative và được phát sau khi DB commit. REST vẫn là nguồn dữ liệu chính thức để đồng bộ sau reconnect.

### 7.4 Media

- Ảnh/chứng từ upload trực tiếp tới S3-compatible storage bằng presigned PUT URL; backend lưu object key và metadata.
- Môi trường demo dùng MinIO; cần cấu hình `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.

### 7.5 Quyền truy cập cần phối hợp liên bộ

- CUSTOMER chỉ xem đơn của mình; người chưa đăng nhập dùng `GET /public/tracking/{trackingCode}`.
- STAFF tiếp nhận hàng, xem chuyến/phiếu kê, xếp/dỡ kiện, xác nhận trả hàng tại quầy và nhập COD; chưa giới hạn theo bến (nhóm chọn để sau).
- MANAGER/ADMIN: đổi trạng thái chuyến, báo/xử lý sự cố, xem và đối soát COD, cho trả lại/hoàn hàng.


### 7.6 Giao lại và hoàn hàng

- `POST /orders/{orderId}/delivery/retry`: MANAGER/ADMIN chỉ duyệt giao lại khi đơn đang `DELIVERY_FAILED`, chuyến đã `ARRIVED` và toàn bộ kiện thuộc đơn đã `UNLOADED`.
- `POST /orders/{orderId}/return`: MANAGER/ADMIN chỉ khởi tạo hoàn trực tiếp từ `DELIVERY_FAILED`. Không được bỏ qua một Incident đang `INCIDENT_HOLD`; xử lý sự cố phải kết thúc trong API Incident và quyết định `orderResolution=RETURN`.
- `POST /orders/{orderId}/return/complete`: MANAGER/ADMIN xác nhận hàng thực sự đã về bến gửi. Chỉ nhận đơn `RETURNING`, chuyển sang `RETURNED`, ghi `returnedAt` và `OrderStatusHistory`.
- Cả ba thao tác đều bắt buộc `Idempotency-Key`. Client không tự đặt `status` trong body.

## 8. Thay đổi Sprint 3 (PB-34, PB-35, PB-42, PB-43)

- Bỏ `POST /orders/{orderId}/delivery/otp` và trường `otp` của `delivery/confirm`. `DeliveryAttempt` trả `actorId` (nhân viên quầy) thay cho `driverId`.
- Bỏ vai trò `DRIVER`. `Driver` lưu `fullName`, `phone` trực tiếp, không còn `userId`.
- `CodTransaction` thêm `trackingCode`, `tripCode`, `collectedById`, `collectedByName`, `note`; chỉ MANAGER/ADMIN xem.
- `Incident` thêm `trackingCode`, `tripCode`; danh sách lọc thêm `type`.
- Thêm `GET /cod/reconciliations` (lịch sử đối soát theo chuyến).
