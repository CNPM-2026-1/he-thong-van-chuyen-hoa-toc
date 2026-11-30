# Quy ước sự kiện realtime - Socket.IO

## 1. Kết nối

- Transport: Socket.IO, namespace mặc định `/`.
- URL local đề xuất: `http://localhost:3000`; production dùng `https://<api-domain>`.
- Client gửi access token trong handshake `auth`:

```javascript
const socket = io(API_BASE_URL, {
  transports: ['websocket', 'polling'],
  auth: { token: accessToken }
});
```

- Server xác thực JWT và trạng thái tài khoản trước khi cho kết nối. Không gửi refresh token qua Socket.IO.
- Khi access token hết hạn, server ngắt kết nối với mã lỗi `TOKEN_EXPIRED`; client refresh bằng REST rồi kết nối lại.

## 2. Quy tắc đặt tên và envelope

- Event dùng `domain:action`, chữ thường, snake_case cho từ ghép: `order:status_changed`, `trip:status_changed`.
- Event do server phát có envelope chung:

```json
{
  "eventId": "uuid",
  "occurredAt": "2026-11-11T08:30:00.000Z",
  "resourceVersion": 12,
  "data": {}
}
```

- `eventId` duy nhất để client loại bỏ event trùng khi reconnect. `occurredAt` là UTC. `resourceVersion` tăng đơn điệu theo resource và được ghi cùng transaction với thay đổi; client bỏ qua event có version không lớn hơn version đã áp dụng và tải REST snapshot nếu phát hiện bị nhảy version.
- Không gửi access token, refresh token, OTP, mật khẩu hoặc dữ liệu cá nhân không cần thiết trong payload.

## 3. Rooms và quyền tham gia

| Room | Ai được tham gia | Mục đích |
|---|---|---|
| `user:{userId}` | Chính user đó; ADMIN theo chính sách audit | Thông báo cá nhân |
| `order:{orderId}` | CUSTOMER sở hữu đơn; STAFF ở bến liên quan; MANAGER trong phạm vi phụ trách; DRIVER được phân công trên chuyến hiện tại | Trạng thái và tiến trình đơn |
| `trip:{tripId}` | DRIVER được phân công; STAFF ở bến liên quan; MANAGER trong phạm vi phụ trách; CUSTOMER của đơn trên chuyến chỉ trong giai đoạn IN_TRANSIT | Trạng thái chuyến, manifest và sự cố vận hành |
| `station:{stationId}` | STAFF/MANAGER được phân công tại bến | Đơn chờ tiếp nhận và hoạt động ở bến |

Đây là chính sách mặc định đề xuất của TV7/TV8. Client không tự chọn room tùy ý. Dùng event client-to-server `room:join` với `{ "resourceType": "order", "resourceId": "uuid" }`; server phải kiểm tra quyền ở thời điểm join và định kỳ khi thay đổi phân công. Khi đơn không còn IN_TRANSIT, CUSTOMER bị loại khỏi room chuyến và không nhận các cập nhật chuyến tiếp theo. Khi rời màn hình, client gửi `room:leave` cùng payload.

## 4. Danh sách event

### 4.1 Server -> client

| Event | Khi phát | Payload `data` |
|---|---|---|
| `order:status_changed` | Đơn đổi trạng thái sau khi transaction thành công | `orderId`, `trackingCode`, `fromStatus`, `toStatus`, `actorId`, `stationId?`, `reason?` |
| `trip:status_changed` | Chuyến xe chuyển trạng thái hợp lệ | `tripId`, `status`, `actorId`, `changedAt` |
| `manifest:updated` | Đơn được thêm kiện vào manifest | `tripId`, `manifestId`, `addedCount` |
| `cod:reconciled` | COD của chuyến được đối soát | `reconciliationId`, `tripId`, `expectedAmountVnd`, `countedAmountVnd`, `differenceVnd`, `status` |
| `manifest:item_scanned` | Kiện được scan khi xếp/dỡ chuyến | `tripId`, `manifestItemId`, `orderId`, `trackingCode`, `packageId`, `packageCode`, `action` (`LOADED`/`UNLOADED`/`MISSING`/`DAMAGED`), `scannedBy`, `scannedAt` |
| `delivery:completed` | Xác nhận OTP và giao hàng thành công | `orderId`, `trackingCode`, `deliveredAt`, `recipientName`, `codCollectedVnd` |
| `incident:created` | Sự cố được tạo | `incidentId`, `orderId?`, `tripId?`, `type`, `severity`, `reportedBy`, `createdAt` |
| `incident:updated` | Sự cố đổi trạng thái/được xử lý | `incidentId`, `status`, `resolution?`, `updatedAt`, `updatedBy` |
| `notification:new` | Có thông báo cá nhân | `notificationId`, `type`, `title`, `body`, `resourceType?`, `resourceId?`, `createdAt` |

Ví dụ `order:status_changed`:

```json
{
  "eventId": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "occurredAt": "2026-11-11T08:30:00.000Z",
  "resourceVersion": 12,
  "data": {
    "orderId": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "trackingCode": "HT202611110001",
    "fromStatus": "RECEIVED",
    "toStatus": "WAITING_FOR_DISPATCH",
    "actorId": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    "stationId": "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
  }
}
```

### 4.2 Client -> server

| Event | Payload | Server xử lý |
|---|---|---|
| `room:join` | `{ resourceType, resourceId }` | Kiểm tra quyền và join room; trả ack `{ ok: true }` hoặc lỗi |
| `room:leave` | `{ resourceType, resourceId }` | Rời room tương ứng |
| `ping:client` | `{ sentAt }` | Trả `pong:server` để đo kết nối (không dùng thay heartbeat Socket.IO) |

Client không phát `order:status_changed`, `trip:status_changed` hay `delivery:completed`; đây là các event server-authoritative. Client chỉ gửi lệnh quản lý room và ping.

## 5. Lỗi và reconnect

- Ack lỗi chuẩn: `{ "ok": false, "error": { "code": "FORBIDDEN", "message": "Not allowed to join this room" } }`.
- Mất kết nối: dùng reconnect có backoff; sau reconnect xác thực lại và join lại room cần thiết.
- Event realtime không thay thế REST source of truth. Sau reconnect hoặc khi nghi ngờ mất event, client gọi REST để đồng bộ trạng thái hiện tại.
- `eventId` dùng deduplicate; client không giả định event đến đúng thứ tự tuyệt đối. Dùng `resourceVersion` để phát hiện event thiếu/trễ; nếu version bị nhảy hoặc xung đột, tải lại resource qua REST.

## 6. Chính sách bảo mật/riêng tư

- Không đưa OTP vào event; chỉ thông báo OTP đã gửi hoặc giao hàng hoàn tất.
- Với nhiều backend instance, dùng Socket.IO adapter (ví dụ Redis) để đồng bộ room/event; local một instance chưa cần Redis.


## 7. Sự kiện đã nối với backend Sprint 2

- `trip:status_changed`: phát sau khi trạng thái chuyến và lịch sử được commit.
- `manifest:updated`: phát sau khi backend thêm tất cả Package thuộc một Order vào manifest.
- `manifest:item_scanned`: phát sau khi trạng thái một kiện được cập nhật; `action` có thể là LOADED, UNLOADED, MISSING hoặc DAMAGED.
- `delivery:completed`, `order:status_changed`: phát sau khi OTP được xác thực, lần giao và trạng thái đơn đã được lưu.
- `incident:created`, `incident:updated`: phát khi sự cố được tạo hoặc cập nhật.
- `cod:reconciled`: phát khi tạo phiếu đối soát COD.
- `notification:new`: phát vào room `user:{userId}` sau khi notification đã được lưu.

## 8. Lưu ý về quyền truy cập hiện tại

- DRIVER chỉ được join room của chuyến đang được phân công; order room chỉ khi đơn có kiện trong manifest của chuyến được phân công.
- CUSTOMER chỉ được join trip room khi có đơn của chính mình trên chuyến ở trạng thái IN_TRANSIT để nhận cập nhật trạng thái/manifest; backend kiểm tra điều kiện này khi join room.
- STAFF chưa được join các room vận hành vì schema hiện tại chưa có bảng phân công nhân viên theo bến. Cần bổ sung quan hệ đó trước khi mở quyền.
- MANAGER/ADMIN được quyền xem các room vận hành theo chính sách backend.
