# Test case TRK – Tra cứu, theo dõi, thông báo

- Người phụ trách (soạn và chạy): Ninh, theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi)
- User story: US-38 – 41 (US-41 đã loại khỏi phạm vi ở Sprint 3, xem [user-stories.md](../../product/user-stories.md#story-đã-loại-khỏi-phạm-vi))
- API: `GET /public/tracking/:code`, `GET /orders/:id/tracking`, `GET /notifications`, `PATCH /notifications/:id/read`, Socket.IO `room:join`, `order:status_changed`, `notification:new` ([realtime-events.md](../../realtime-events.md))
- Màn hình liên quan: KH-02 Tra cứu, KH-08 Chi tiết đơn, KH-09 Thông báo (case giao diện ở [UI-test-cases.md](UI-test-cases.md))

## Lượt chạy

| Lượt | Ngày | Build | Case | Kết quả |
|---|---|---|---|---|
| RUN-20261207-01 | 07/12/2026 | `develop` `9ee6169` | TRK-38-01 … TRK-40-02 | 5/5 Pass |
| RUN-20261209-01 | 09/12/2026 | `develop` `4ff725e` (đã có bản sửa realtime PR #8) | TRK-38-03 … TRK-40-07 (case mới) | 13/13 Pass |
| RUN-20261209-02 | 09/12/2026 | nhánh `test/trk-ui-ninh` `6f88f83` (= `4ff725e` + sửa giao diện, không đổi backend) | toàn bộ 18 case + `realtime-probe.mjs` | 18/18 Pass; probe 11/11 PASS |

Môi trường lượt 09/12: Ubuntu, Node 22, PostgreSQL 16 (CSDL tạo mới, chạy migration + seed), backend chạy bản build `node dist/main.js`, 2 web chạy `vite` gọi backend thật. Cách chạy lại:

```bash
node docs/testing/scripts/api-cases.mjs <thư-mục>                # 5 case cũ (TRK-38-01 … TRK-40-02)
node docs/testing/scripts/trk-ui-cases.mjs <thư-mục>             # 13 case mới + case giao diện, điện thoại
node docs/testing/scripts/realtime-probe.mjs                      # kiểm thử lại BUG-TRK-002, BUG-TRK-003
```

## US-38 – Tra cứu công khai bằng mã vận đơn

Tiêu chí chấp nhận: hiện trạng thái, dòng thời gian, bến; tên người nhận được che, không lộ số điện thoại, địa chỉ.

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế (RUN-20261209-02) | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| <a id="trk-38-01"></a>TRK-38-01 | Không đăng nhập tra cứu theo mã vận đơn | Đơn đã tiếp nhận | `GET /public/tracking/:code` | trackingCode | HTTP 200; có trạng thái, dòng thời gian; tên người nhận bị che; không có SĐT, địa chỉ | Must | HTTP 200; RECEIVED ("Bến gửi đã tiếp nhận"); người nhận "N\*\*\*\* N\*\*\* Thu"; không lộ SĐT | **Pass** | | `RUN-20261209-02/api-trk-results.json` |
| <a id="trk-38-02"></a>TRK-38-02 | Tra cứu mã vận đơn không tồn tại | — | `GET /public/tracking/HT000000000000` | Mã không có | HTTP 404 | Must | HTTP 404 / NOT_FOUND | **Pass** | | `RUN-20261209-02/api-trk-results.json` |
| <a id="trk-38-03"></a>TRK-38-03 | Tra cứu đơn đã giao: đủ hành trình, không lộ thông tin người gửi | Đơn `DELIVERED` | `GET /public/tracking/:code` | trackingCode | HTTP 200; `DELIVERED`; dòng thời gian đủ mốc từ tạo đơn đến đã giao; không có SĐT người gửi, người nhận, mã khách | Must | HTTP 200; DELIVERED; 7 mốc: PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH → IN_TRANSIT → AT_DESTINATION → OUT_FOR_DELIVERY → DELIVERED; không lộ SĐT/mã khách | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-38-04"></a>TRK-38-04 | Tra cứu với mã vận đơn viết thường | Đơn đã tiếp nhận | `GET /public/tracking/:code` với mã viết thường | `ht2026…` | HTTP 200, hoặc 404 có thông báo rõ (web đã tự đổi chữ hoa, xem UI-KH02-03) | Should | HTTP 200 (API không phân biệt hoa/thường) | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |

## US-39 – Chi tiết đơn, dòng thời gian cập nhật tức thì

Tiêu chí chấp nhận: trạng thái tự đổi không cần tải lại trang (Socket.IO).

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế (RUN-20261209-02) | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| <a id="trk-39-01"></a>TRK-39-01 | CUSTOMER xem dòng thời gian đơn của mình | Đơn đã tiếp nhận và xếp chuyến | `GET /orders/:id/tracking` | — | HTTP 200; dòng thời gian PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH | Must | HTTP 200; PENDING_RECEIPT → RECEIVED → WAITING_FOR_DISPATCH | **Pass** | | `RUN-20261209-02/api-trk-results.json` |
| <a id="trk-39-02"></a>TRK-39-02 | CUSTOMER không xem được dòng thời gian đơn của người khác | Đơn của khách A | Khách B gọi `GET /orders/:id/tracking` | id đơn của A | HTTP 403 hoặc 404; không trả dữ liệu đơn | Must | HTTP 404 / NOT_FOUND | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-39-03"></a>TRK-39-03 | Gọi API dòng thời gian khi chưa đăng nhập | Có đơn bất kỳ | `GET /orders/:id/tracking` không có token | — | HTTP 401 | Must | HTTP 401 / UNAUTHORIZED | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-39-04"></a>TRK-39-04 | Room của đơn nhận `order:status_changed` khi quản lý thêm đơn vào phiếu kê (kiểm thử lại BUG-TRK-002) | Đơn RECEIVED của khách A; socket của A đã vào room đơn | 1. Kết nối socket, `room:join` đơn<br>2. Quản lý `POST /trips/:id/manifest/items` | — | Trong 3 giây nhận `order:status_changed`, `toStatus` = WAITING_FOR_DISPATCH | Must | Nhận `order:status_changed`, toStatus WAITING_FOR_DISPATCH | **Pass** | | `RUN-20261209-02/trk-ui-results.json`, `realtime-probe.txt` |
| <a id="trk-39-05"></a>TRK-39-05 | `room:join` ngay trong sự kiện `connect` luôn thành công (kiểm thử lại BUG-TRK-003) | Đơn của khách A | Kết nối socket, gửi `room:join` ngay khi `connect`, lặp 5 lần | — | Cả 5 lần ack `{ ok: true }` | Must | 5/5 lần ack ok | **Pass** | | `RUN-20261209-02/trk-ui-results.json`, `realtime-probe.txt` |
| <a id="trk-39-06"></a>TRK-39-06 | CUSTOMER không vào được room realtime của đơn người khác | Đơn của khách A | Khách B kết nối socket, `room:join` đơn của A | resourceId = id đơn A | ack `ok: false`, code FORBIDDEN | Must | `{"ok":false,"error":{"code":"FORBIDDEN",…}}` | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-39-07"></a>TRK-39-07 | Socket không có token không vào được room đơn | Có đơn bất kỳ | Kết nối socket không gửi token, `room:join` | — | Bị từ chối kết nối hoặc ack `ok: false` | Must | Không kết nối được (`connect_error: UNAUTHENTICATED`) | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |

Kiểm tra đủ 6 chặng đổi trạng thái (tiếp nhận, thêm phiếu kê, bắt đầu chạy, dỡ kiện, bắt đầu trả hàng, đã trả hàng) đều đẩy `order:status_changed` vào room đơn: [realtime-probe.txt](../artifacts/RUN-20261209-02/realtime-probe.txt), 11/11 PASS.

## US-40 – Thông báo theo mốc quan trọng

Tiêu chí chấp nhận: có thông báo khi bến gửi nhận hàng, đơn bị hủy, bắt đầu trả hàng, đã giao, trả không thành, cho trả lại, hoàn hàng; danh sách thông báo, đánh dấu đã đọc, số chưa đọc trên menu.

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế (RUN-20261209-02) | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| <a id="trk-40-01"></a>TRK-40-01 | CUSTOMER nhận thông báo khi bến gửi nhận hàng | Khách mới có đơn PENDING_RECEIPT | 1. STAFF tiếp nhận<br>2. Khách `GET /notifications` | — | Có thông báo chứa mã vận đơn | Must | HTTP 200; 1 thông báo; "Bến gửi đã tiếp nhận hàng" | **Pass** | | `RUN-20261209-02/api-trk-results.json` |
| <a id="trk-40-02"></a>TRK-40-02 | CUSTOMER đánh dấu thông báo đã đọc | Khách có thông báo chưa đọc | `PATCH /notifications/:id/read` | — | HTTP 200; `readAt` có giá trị | Must | HTTP 200; readAt có giá trị | **Pass** | | `RUN-20261209-02/api-trk-results.json` |
| <a id="trk-40-03"></a>TRK-40-03 | CUSTOMER nhận thông báo khi quản lý hủy đơn | Đơn PENDING_RECEIPT của khách mới | 1. MANAGER `POST /orders/:id/cancel`<br>2. Khách `GET /notifications` | reason | Có thông báo "Đơn hàng đã bị hủy" kèm mã vận đơn | Must | Hủy HTTP 200; có "Đơn hàng đã bị hủy" | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-40-04"></a>TRK-40-04 | CUSTOMER nhận thông báo khi bắt đầu trả hàng và khi đã giao | Đơn AT_DESTINATION của khách mới | 1. STAFF bắt đầu trả hàng, xác nhận đã trả<br>2. Khách `GET /notifications` | COD 300.000 | 2 thông báo mới cho OUT_FOR_DELIVERY và DELIVERED | Must | 2 thông báo mới: "Người nhận đã nhận hàng", "Đang trả hàng tại bến nhận" | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-40-05"></a>TRK-40-05 | CUSTOMER nhận thông báo khi trả hàng không thành | Đơn OUT_FOR_DELIVERY của khách mới | 1. STAFF `POST /orders/:id/delivery/failed`<br>2. Khách `GET /notifications` | reasonCode RECIPIENT_ABSENT | Có thông báo trả không thành kèm mã vận đơn | Must | failed HTTP 200; thông báo mới nhất "Trả hàng chưa thành công" | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-40-06"></a>TRK-40-06 | Số thông báo chưa đọc giảm sau khi đánh dấu đã đọc | Khách có 2 thông báo chưa đọc | 1. `GET /notifications?unreadOnly=true`<br>2. `PATCH …/read`<br>3. GET lại | — | total sau = total trước − 1 | Must | Chưa đọc 2 → 1 | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |
| <a id="trk-40-07"></a>TRK-40-07 | CUSTOMER không đánh dấu được thông báo của người khác | Khách A có thông báo | Khách B `PATCH /notifications/:id/read` với id của A | — | HTTP 403 hoặc 404; thông báo của A vẫn chưa đọc | Must | HTTP 404 / NOT_FOUND; thông báo của A vẫn chưa đọc | **Pass** | | `RUN-20261209-02/trk-ui-results.json` |

Ghi chú: khách **tự** hủy đơn thì không sinh thông báo (chỉ khi người khác hủy), đúng theo `orders.service.ts` vì chính khách vừa thao tác. Các mốc "cho trả lại", "hoàn hàng" đã có trong kịch bản [E2E-02](../e2e-scenarios.md#e2e-02).

## US-41 – Nhận OTP qua SMS khi ra quầy lấy hàng

| Mã | Tên case | Trạng thái | Lý do |
|---|---|---|---|
| <a id="trk-41-01"></a>TRK-41-01 | Người nhận nhận OTP qua SMS | **N/A** | US-41 loại khỏi phạm vi ở Sprint 3 (PB-34, bỏ OTP). Thay bằng kiểm tra "không còn chữ OTP" ở [UI-KH08-01](UI-test-cases.md#ui-kh08-01), [UI-QT06-01](UI-test-cases.md#ui-qt06-01) |

## Tổng hợp – RUN-20261209-02, build `6f88f83`

| Tổng | Pass | Fail | Blocked | Not Run | N/A |
|---|---|---|---|---|---|
| 19 | 18 | 0 | 0 | 0 | 1 |

Lỗi đã kiểm thử lại và đóng: [BUG-TRK-002](../bug-log.md#bug-trk-002), [BUG-TRK-003](../bug-log.md#bug-trk-003). Không có lỗi mới ở API TRK.
