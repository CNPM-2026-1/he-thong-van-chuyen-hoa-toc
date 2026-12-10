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

- Server xác thực JWT và trạng thái tài khoản trong middleware, trước khi cho kết nối: client chỉ nhận sự kiện `connect` khi socket đã gắn người dùng, nên có thể gửi `room:join` ngay trong `connect`. Không gửi refresh token qua Socket.IO.
- Token thiếu, sai, hết hạn hoặc tài khoản không hoạt động: kết nối bị từ chối, client nhận `connect_error` với `message` là `UNAUTHENTICATED`; client refresh bằng REST rồi kết nối lại.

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
- Không gửi access token, refresh token, mật khẩu hoặc dữ liệu cá nhân không cần thiết trong payload.

## 3. Rooms và quyền tham gia

| Room | Ai được tham gia | Mục đích |
|---|---|---|
| `user:{userId}` | Chính user đó; ADMIN theo chính sách audit | Thông báo cá nhân |
| `order:{orderId}` | CUSTOMER sở hữu đơn; MANAGER/ADMIN | Trạng thái và tiến trình đơn |
| `trip:{tripId}` | STAFF; MANAGER/ADMIN | Trạng thái chuyến, manifest, sự cố, đối soát COD |
| `station:{stationId}` | MANAGER/ADMIN (chưa có bảng phân công STAFF theo bến) | Đơn chờ tiếp nhận và hoạt động ở bến |

Đây là chính sách mặc định đề xuất của TV7/TV8. Client không tự chọn room tùy ý. Dùng event client-to-server `room:join` với `{ "resourceType": "order", "resourceId": "uuid" }`; server phải kiểm tra quyền ở thời điểm join và định kỳ khi thay đổi phân công. Khi phân công thay đổi, server rà lại thành viên room chuyến và loại người không còn quyền; CUSTOMER không vào room chuyến, chỉ nhận vị trí mới. Khi rời màn hình, client gửi `room:leave` cùng payload.

## 4. Danh sách event

### 4.1 Server -> client

| Event | Khi phát | Payload `data` |
|---|---|---|
| `order:status_changed` | Đơn đổi trạng thái sau khi transaction thành công | `orderId`, `trackingCode`, `fromStatus`, `toStatus`, `actorId`, `stationId?`, `reason?` |
| `trip:status_changed` | Chuyến xe chuyển trạng thái hợp lệ | `tripId`, `status`, `actorId`, `changedAt` |
| `manifest:updated` | Đơn được thêm kiện vào manifest | `tripId`, `manifestId`, `addedCount` |
| `cod:reconciled` | COD của chuyến được đối soát | `reconciliationId`, `tripId`, `expectedAmountVnd`, `countedAmountVnd`, `differenceVnd`, `status` |
| `manifest:item_scanned` | Kiện được scan khi xếp/dỡ chuyến | `tripId`, `manifestItemId`, `orderId`, `trackingCode`, `packageId`, `packageCode`, `action` (`LOADED`/`UNLOADED`/`MISSING`/`DAMAGED`), `scannedBy`, `scannedAt` |
| `delivery:completed` | Nhân viên quầy xác nhận đã trả hàng | `orderId`, `trackingCode`, `deliveredAt`, `recipientName`, `codCollectedVnd` |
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

Client không phát `order:status_changed` hay `delivery:completed`; đây là event server-authoritative. Hệ thống không theo dõi GPS (mô hình bến → bến).

## 5. Lỗi và reconnect

- Ack lỗi chuẩn: `{ "ok": false, "error": { "code": "FORBIDDEN", "message": "Not allowed to join this room" } }`.
- Mất kết nối: dùng reconnect có backoff; sau reconnect xác thực lại và join lại room cần thiết.
- Event realtime không thay thế REST source of truth. Sau reconnect hoặc khi nghi ngờ mất event, client gọi REST để đồng bộ trạng thái hiện tại.
- `eventId` dùng deduplicate; client không giả định event đến đúng thứ tự tuyệt đối. Dùng `resourceVersion` để phát hiện event thiếu/trễ; nếu version bị nhảy hoặc xung đột, tải lại resource qua REST.

## 6. Chính sách bảo mật/riêng tư

- Chỉ phát sự kiện cho người có quyền xem chuyến/đơn liên quan. Hệ thống không thu thập vị trí xe.
- Với nhiều backend instance, dùng Socket.IO adapter (ví dụ Redis) để đồng bộ room/event; local một instance chưa cần Redis.


## 7. Sự kiện đã nối với backend Sprint 2

- `trip:status_changed`: phát sau khi trạng thái chuyến và lịch sử được commit.
- `manifest:updated`: phát sau khi backend thêm tất cả Package thuộc một Order vào manifest.
- `manifest:item_scanned`: phát sau khi trạng thái một kiện được cập nhật; `action` có thể là LOADED, UNLOADED, MISSING hoặc DAMAGED.
- Khi thêm vào manifest (RECEIVED → WAITING_FOR_DISPATCH), dỡ kiện cuối cùng của đơn (→ AT_DESTINATION) hoặc ghi kiện thiếu/hỏng (→ INCIDENT_HOLD), backend phát thêm `order:status_changed` vào room `order:{orderId}`, vì trang Chi tiết đơn của khách chỉ nghe sự kiện này.
- `delivery:completed`, `order:status_changed`: phát sau khi lần trả hàng, giao dịch COD và trạng thái đơn đã được lưu.
- `incident:created`, `incident:updated`: phát khi sự cố được tạo hoặc cập nhật.
- `cod:reconciled`: phát khi tạo phiếu đối soát COD.
- `notification:new`: phát vào room `user:{userId}` sau khi notification đã được lưu.

## 8. Lưu ý về quyền truy cập hiện tại

- CUSTOMER chỉ join room của đơn của mình (và room user cá nhân), không join room chuyến.
- STAFF được join room chuyến (chưa giới hạn theo bến, nhóm chọn để sau).
- MANAGER/ADMIN được quyền xem các room vận hành theo chính sách backend.
