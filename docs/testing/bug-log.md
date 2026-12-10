# Danh sách lỗi

Theo [mẫu báo cáo lỗi](templates/bug-report-template.md). Mức độ, vòng đời lỗi: [kế hoạch kiểm thử](test-plan.md#7-quản-lý-lỗi).

Lỗi phát hiện ở lượt [RUN-20261207-01](test-execution-report.md) và [RUN-20261207-02](e2e-scenarios.md) (`develop` `9ee6169`), các lỗi phát hiện, đã sửa trong lúc làm phạm vi Sprint 3 (PB-34, PB-35, PR #6), 2 lỗi realtime phát hiện khi diễn tập [kịch bản demo](../demo-script.md) ngày 08/12/2026 (minh chứng ở [RUN-20261208-01](artifacts/RUN-20261208-01/)), và các lỗi giao diện tìm thấy ở lượt [RUN-20261209-01](cases/UI-test-cases.md#lượt-run-20261209-0102--bổ-sung-của-ninh-09122026) (09/12/2026).

## Bảng tổng hợp

| Mã lỗi | Tiêu đề | Case | Mức độ | Ưu tiên | Trạng thái | Người báo | Người sửa | Ngày báo | SHA sửa | Kiểm thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| [BUG-UI-001](#bug-ui-001) | Nút mở phiếu kê ghi "Manifest" (tiếng Anh), wireframe ghi "Phiếu kê" | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02) | Thấp | P3 | Fixed | Ninh | Ninh | 07/12/2026 | `6f88f83` (chờ merge) | Pass 09/12 |
| [BUG-UI-002](#bug-ui-002) | Tài khoản khách hàng đăng nhập được vào web quản trị (hồi quy US-06) | [UI-QT01-01](cases/UI-test-cases.md#ui-qt01-01-0912) | Cao | P1 | Closed | Ninh | Duy | 09/12/2026 | `4f427e3` | Pass 10/12 |
| [BUG-UI-003](#bug-ui-003) | Ô nhập web khách cỡ chữ 15 px, iPhone tự phóng to trang khi chạm vào ô | [UI-KH00-02](cases/UI-test-cases.md#ui-kh00-02), 06, 07 | Thấp | P3 | Fixed | Ninh | Ninh | 09/12/2026 | `6f88f83` (chờ merge) | Pass 09/12 |
| [BUG-UI-004](#bug-ui-004) | Mã vận đơn bị ngắt giữa dòng ở màn hình 360 px; ô chọn bến ở form Gửi hàng bị cắt chữ | [UI-KH00-03](cases/UI-test-cases.md#ui-kh00-03), 06, 08 | Thấp | P3 | Fixed | Ninh | Ninh | 09/12/2026 | `6f88f83` (chờ merge) | Pass 09/12 |
| [BUG-UI-005](#bug-ui-005) | Liên kết "Đăng ký"/"Đăng nhập" cao 19 px, khó bấm trên điện thoại | [UI-KH00-04](cases/UI-test-cases.md#ui-kh00-04), 05 | Thấp | P3 | Fixed | Ninh | Ninh | 09/12/2026 | `6f88f83` (chờ merge) | Pass 09/12 |
| [BUG-TRP-001](#bug-trp-001) | Thông báo lỗi khi xuất bến sớm lộ từ kỹ thuật "manifest", "LOADED" | [E2E-01.S10](e2e-scenarios.md#e2e-01s10) | Thấp | P3 | New | Mạnh | — | 07/12/2026 | — | — |
| [BUG-CAT-001](#bug-cat-001) | Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến | [CAT-10-04](cases/CAT-test-cases.md#cat-10-04), [CAT-09-02](cases/CAT-test-cases.md#cat-09-02) | Thấp | P3 | New | Thành | — | 07/12/2026 | — | — |
| [BUG-TRK-002](#bug-trk-002) | Thêm đơn vào phiếu kê và dỡ kiện không đẩy cập nhật realtime cho trang Chi tiết đơn của khách | — (diễn tập demo, US-39) | Trung bình | P2 | Closed | Ninh | Mạnh | 08/12/2026 | `dff085a` (PR #8) | Pass 09/12 |
| [BUG-TRK-003](#bug-trk-003) | Trang Chi tiết đơn có thể mất realtime sau khi tải lại: xin vào room trước khi server xác thực xong socket | — (diễn tập demo, US-39) | Trung bình | P3 | Closed | Ninh | Mạnh | 08/12/2026 | `dff085a` (PR #8) | Pass 09/12 |
| [BUG-TRK-001](#bug-trk-001) | Tài liệu OpenAPI không đọc được vì trùng anchor YAML `&id047` | — (kiểm tra tài liệu) | Trung bình | P2 | Closed | Ninh | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-AUTH-001](#bug-auth-001) | Mẫu số điện thoại trong OpenAPI bị escape hai lần | — (kiểm tra tài liệu) | Thấp | P3 | Closed | Việt | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-INC-001](#bug-inc-001) | Cột "Trạng thái" trang Sự cố bị cột thao tác che | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01) | Thấp | P3 | Closed | Ninh | Mạnh | 05/12/2026 | `2dd0f96` | Pass 07/12 |

Ghi chú: `npm install` ở web làm thay đổi `backend/package-lock.json` ngoài ý muốn – đã hoàn lại trước khi tạo PR #6, không phải lỗi sản phẩm nên không cấp mã.

---

<a id="bug-ui-001"></a>
### BUG-UI-001 – Nút mở phiếu kê ghi "Manifest" (tiếng Anh), wireframe ghi "Phiếu kê"

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT12-02 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-admin :5173; Chromium (Playwright 1.63) |
| Vai trò | STAFF, MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (không ảnh hưởng chức năng, sai nhãn so với thiết kế) |
| Người báo / Ngày | Ninh, 07/12/2026 |
| Người sửa | Ninh, 09/12/2026 |
| Trạng thái | Fixed (đóng khi PR vào `develop` được merge) |

**Điều kiện trước:** có ít nhất một chuyến xe.

**Các bước tái hiện:**
1. Đăng nhập web quản trị bằng tài khoản STAFF mẫu.
2. Mở menu "Chuyến xe" (QT-10).
3. Nhìn cột thao tác của một chuyến.

**Kết quả mong đợi:** nút ghi "Phiếu kê" như [wireframe QT-10/QT-12](../ui/wireframes.md); toàn bộ giao diện dùng tiếng Việt.

**Kết quả thực tế:** nút ghi "Manifest". Bấm vào vẫn mở đúng phiếu kê (chức năng chạy đúng). Chữ tiếng Anh còn ở các chỗ khác, thấy khi chạy E2E-01:

| Chỗ | Nội dung đang hiện |
|---|---|
| Cột thao tác trang Chuyến xe | Nút "Manifest" |
| Ngăn phiếu kê | Tiêu đề "Manifest (MAN-…)", nút "Thêm vào manifest", bảng trống "Manifest chưa có kiện nào" |
| Trang chủ nhân viên | Hướng dẫn "Mở Chuyến xe → Manifest…" |

**Minh chứng:** [UI-QT12-02_20261207_nhan-manifest.png](artifacts/RUN-20261207-01/UI-QT12-02_20261207_nhan-manifest.png), [E2E-01.S07 (ngăn phiếu kê)](artifacts/RUN-20261207-02/E2E-01.S07_20261207_gan-don-phieu-ke.png)

**Ghi chú sửa lỗi:** đổi các chữ trên thành "Phiếu kê" trong `web-admin/src/pages/trips/TripsPage.jsx`, `ManifestDrawer.jsx` và `DashboardHome.jsx`. Sau khi sửa chạy lại [REG-TRP-05](regression-checklist.md#reg-trp-05).

**Đã sửa (`6f88f83`):** đổi 7 chỗ: nút "Phiếu kê" (`TripsPage.jsx`); tiêu đề "Phiếu kê (MAN-…)", nút "Thêm vào phiếu kê", thông báo "Đã thêm đơn vào phiếu kê", bảng trống "Phiếu kê chưa có kiện nào" (`ManifestDrawer.jsx`); 2 dòng hướng dẫn trang chủ nhân viên (`DashboardHome.jsx`). Tên biến, tên component, đường dẫn API giữ nguyên.

**Kiểm thử lại:** 09/12/2026, nhánh `test/trk-ui-ninh` `6f88f83`, [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02-0912): có nút "Phiếu kê", mở ngăn phiếu kê không còn chữ "Manifest" – [ảnh](artifacts/RUN-20261209-02/UI-QT12-02_20261209_nhan-phieu-ke.png). Pass, Ninh.

---

<a id="bug-trp-001"></a>
### BUG-TRP-001 – Thông báo lỗi khi xuất bến sớm lộ từ kỹ thuật "manifest", "LOADED"

| Mục | Nội dung |
|---|---|
| Case liên quan | E2E-01.S10 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-admin :5173; Chromium (Playwright 1.63) |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (chặn đúng, chỉ khó hiểu với người dùng) |
| Người báo / Ngày | Mạnh, 07/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** chuyến "Đang xếp hàng" có kiện chưa xếp lên xe.

**Các bước tái hiện:**
1. Đăng nhập quản lý, mở Chuyến xe.
2. Ở dòng chuyến bấm "Xuất bến" → Đồng ý.

**Kết quả mong đợi:** bị chặn, thông báo tiếng Việt dễ hiểu, ví dụ "Còn kiện chưa xếp lên xe, chưa thể xuất bến".

**Kết quả thực tế:** bị chặn đúng (409 `MANIFEST_NOT_READY`, chuyến vẫn "Đang xếp hàng"), nhưng thông báo là "Tất cả kiện trong manifest phải được xác nhận LOADED trước khi xuất bến": lộ tên trạng thái trong code.

**Minh chứng:** [E2E-01.S10_20261207_xuat-ben-khi-chua-xep.png](artifacts/RUN-20261207-02/E2E-01.S10_20261207_xuat-ben-khi-chua-xep.png)

**Ghi chú sửa lỗi:** sửa câu thông báo ở `backend/src/trips/trips.service.ts` (dòng 208). Cùng file `manifest.service.ts` còn vài câu có chữ "manifest" nên sửa luôn. Sau khi sửa chạy lại [REG-TRP-03](regression-checklist.md#reg-trp-03).

**Kiểm thử lại:** —

---

<a id="bug-cat-001"></a>
### BUG-CAT-001 – Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến

| Mục | Nội dung |
|---|---|
| Case liên quan | CAT-10-04, CAT-09-02 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000 |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (vẫn chặn đúng, chỉ khác mã lỗi) |
| Người báo / Ngày | Thành, 07/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** một tài xế `isActive = false`, một xe trạng thái `MAINTENANCE`, một xe ngừng hoạt động.

**Các bước tái hiện:** gọi `POST /trips` lần lượt với từng tài xế/xe trên, các trường khác hợp lệ.

**Kết quả mong đợi:** cùng một loại tình huống ("tài nguyên không dùng được") trả cùng một kiểu mã, ví dụ HTTP 409 kèm `code` riêng (`DRIVER_UNAVAILABLE`, `VEHICLE_UNAVAILABLE`), để giao diện hiển thị thông báo nhất quán.

**Kết quả thực tế:**

| Tình huống | Kết quả |
|---|---|
| Tài xế ngừng hoạt động | HTTP 400 / `VALIDATION_ERROR` – "Tài xế không tồn tại hoặc không còn hoạt động" |
| Xe đang bảo dưỡng | HTTP 409 / `VEHICLE_UNAVAILABLE` |
| Xe ngừng hoạt động | HTTP 404 – "Không tìm thấy xe đang hoạt động" |

Cả ba đều không tạo chuyến, nên case CAT-10-04 và CAT-09-02 vẫn Pass theo tiêu chí chấp nhận.

**Minh chứng:** kết quả thực tế ghi trong [CAT-test-cases.md](cases/CAT-test-cases.md#cat-10-04) và `artifacts/RUN-20261207-01/api-results.json`.

**Ghi chú sửa lỗi:** cần nhóm thống nhất bảng mã lỗi trong hợp đồng API trước khi sửa `backend/src/trips/trips.service.ts`.

**Kiểm thử lại:** —

---

<a id="bug-trk-002"></a>
### BUG-TRK-002 – Thêm đơn vào phiếu kê và dỡ kiện không đẩy cập nhật realtime cho trang Chi tiết đơn của khách

| Mục | Nội dung |
|---|---|
| Case liên quan | Phát hiện khi diễn tập [kịch bản demo](../demo-script.md) (US-39); tái hiện bằng [realtime-probe.mjs](scripts/realtime-probe.mjs) |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-admin :5173; web-customer :5174; Chromium (Playwright 1.63) |
| Vai trò | CUSTOMER (xem đơn), MANAGER/STAFF (thao tác) |
| Mức độ / Ưu tiên | Trung bình – P2 (khách không thấy 2 trong 5 chặng tự cập nhật, trái tiêu chí US-39 "trạng thái tự đổi không cần tải lại trang"; tải lại trang thì thấy đúng) |
| Người báo / Ngày | Ninh, 08/12/2026 |
| Người sửa | Mạnh (`dff085a`, PR #8) |
| Trạng thái | Closed |

**Điều kiện trước:** đơn của `customer@example.com` đã được tiếp nhận; có chuyến cùng tuyến ở trạng thái "Đã lên kế hoạch".

**Các bước tái hiện:**
1. Khách đăng nhập web khách hàng, vào **Đơn của tôi** → bấm vào đơn, để trang mở.
2. Quản lý mở phiếu kê của chuyến, thêm đơn đó vào.
3. Quan sát trang của khách trong 10 giây, không tải lại.
4. (Tương tự) khi chuyến đã đến bến, nhân viên bấm **Dỡ xuống** kiện của đơn.

**Kết quả mong đợi:** trang khách hiện "Trạng thái đơn vừa được cập nhật" và nhãn đổi sang "Chờ xuất bến" (bước 2), "Đã đến bến nhận" (bước 4), giống các bước tiếp nhận, bắt đầu chạy, trả hàng.

**Kết quả thực tế:** trên server đơn đã là `WAITING_FOR_DISPATCH`, nhưng trang khách vẫn ghi "Bến gửi đã nhận hàng" sau 10 giây; tải lại trang mới thấy "Chờ xuất bến". Ở mức Socket.IO, room của đơn không nhận `order:status_changed` ở 2 thao tác này:

| Thao tác | Trạng thái đơn | Sự kiện vào room của đơn | Kết quả |
|---|---|---|---|
| Tiếp nhận tại quầy | RECEIVED | `order:status_changed` | Đúng |
| Thêm vào phiếu kê | WAITING_FOR_DISPATCH | không có | **Sai** |
| Chuyến bắt đầu chạy | IN_TRANSIT | `order:status_changed` | Đúng |
| Dỡ kiện tại bến nhận | AT_DESTINATION | chỉ `manifest:item_scanned` | **Sai** |
| Bắt đầu trả hàng | OUT_FOR_DELIVERY | `order:status_changed` | Đúng |
| Xác nhận đã trả hàng | DELIVERED | `delivery:completed`, `order:status_changed` | Đúng |

**Minh chứng:** [quản lý thêm đơn vào phiếu kê](artifacts/RUN-20261208-01/BUG-TRK-002_20261208_quan-ly-them-phieu-ke.png), [trang khách sau 10 giây vẫn "Bến gửi đã nhận hàng"](artifacts/RUN-20261208-01/BUG-TRK-002_20261208_khach-khong-cap-nhat.png), [kết quả realtime-probe.mjs](artifacts/RUN-20261208-01/realtime-probe.txt).

**Ghi chú sửa lỗi:** trong `backend/src/manifest/manifest.service.ts`, `addOrderToManifest` chỉ gửi `manifest:updated` vào room chuyến; `updateItem` gửi `manifest:item_scanned` vào room đơn, trong khi trang `web-customer/src/pages/OrderDetail.jsx` chỉ nghe `order:status_changed`. Cách sửa: gửi thêm `order:status_changed` vào room của từng đơn khi trạng thái đơn đổi ở 2 chỗ này (`updateItem` đã có cờ `orderStatusChanged`). Theo code, nhánh ghi kiện thiếu/hỏng trong `updateItem` (đơn sang `INCIDENT_HOLD`) cũng chỉ gửi `incident:created`, cần kiểm tra cùng lúc. Sau khi sửa chạy lại `realtime-probe.mjs` và [REG-TRK-02](regression-checklist.md#reg-trk-02).

**Kiểm thử lại:** 09/12/2026, `develop` `4ff725e` (đã có `dff085a`). `realtime-probe.mjs`: cả 6 chặng (tiếp nhận, thêm phiếu kê, bắt đầu chạy, dỡ kiện, bắt đầu trả hàng, đã trả hàng) đều nhận `order:status_changed` – [realtime-probe.txt](artifacts/RUN-20261209-02/realtime-probe.txt). Trên trình duyệt: [TRK-39-04](cases/TRK-test-cases.md#trk-39-04) Pass, [UI-KH08-03](cases/UI-test-cases.md#ui-kh08-03) trang khách tự đổi "Chờ xuất bến" không cần tải lại ([ảnh](artifacts/RUN-20261209-02/UI-KH08-03_20261209_realtime-cho-xuat-ben.png)), [UI-KH08-04](cases/UI-test-cases.md#ui-kh08-04) dỡ kiện tự đổi "Đã đến bến nhận". Pass, Ninh. Chưa kiểm nhánh ghi kiện thiếu/hỏng (`INCIDENT_HOLD`), để lượt sau.

---

<a id="bug-trk-003"></a>
### BUG-TRK-003 – Trang Chi tiết đơn có thể mất realtime sau khi tải lại: xin vào room trước khi server xác thực xong socket

| Mục | Nội dung |
|---|---|
| Case liên quan | Phát hiện khi diễn tập [kịch bản demo](../demo-script.md) (US-39); tái hiện bằng [realtime-probe.mjs](scripts/realtime-probe.mjs) |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-customer :5174; Node 22 + socket.io-client; Chromium (Playwright 1.63) |
| Vai trò | CUSTOMER |
| Mức độ / Ưu tiên | Trung bình – P3 (khi gặp thì trang mất realtime đến lúc rời trang; hiếm gặp trên trình duyệt, mở lại đơn từ menu là hết) |
| Người báo / Ngày | Ninh, 08/12/2026 |
| Người sửa | Mạnh (`dff085a`, PR #8) |
| Trạng thái | Closed |

**Điều kiện trước:** khách đã đăng nhập web khách hàng.

**Các bước tái hiện:**
1. Mở trang chi tiết một đơn rồi bấm F5 (hoặc mở thẳng đường dẫn `#/don-hang/<id>`).
2. Ở cửa sổ khác, nhân viên làm một thao tác đổi trạng thái đơn (ví dụ tiếp nhận).
3. Quan sát trang của khách, không tải lại.

Tái hiện chắc chắn hơn ở mức Socket.IO: chạy `node docs/testing/scripts/realtime-probe.mjs`, phần "BUG-TRK-003" kết nối socket và gửi `room:join` ngay trong sự kiện `connect` 5 lần.

**Kết quả mong đợi:** `room:join` luôn thành công (hoặc web tự thử lại khi bị từ chối), trang luôn tự cập nhật.

**Kết quả thực tế:** 4/5 lần `room:join` gửi ngay khi kết nối bị trả `{"ok":false,"error":{"code":"UNAUTHENTICATED","message":"Socket chưa được xác thực"}}`; gửi sau 1,5 giây thì `{"ok":true}`. Web không đọc kết quả và không thử lại, nên khi gặp, trang không nhận sự kiện nào nữa. Trên trình duyệt: gặp 1 lần khi diễn tập demo 08/12 (sau khi tải lại trang, bước "Bắt đầu chạy" không tự cập nhật); thử lại 5 lần sau đó bằng trình duyệt tự động thì không gặp – lỗi phụ thuộc thời điểm.

**Minh chứng:** [kết quả realtime-probe.mjs](artifacts/RUN-20261208-01/realtime-probe.txt).

**Ghi chú sửa lỗi:** `handleConnection` trong `backend/src/realtime/realtime.gateway.ts` xác thực JWT và đọc người dùng từ CSDL bất đồng bộ, còn client nhận `connect` trước khi việc đó xong. `web-customer/src/pages/OrderDetail.jsx` gửi `room:join` ngay khi `connect` mà không xử lý kết quả. Cách sửa (chọn một): phía web, nếu ack trả `UNAUTHENTICATED` thì thử lại sau 300 – 500 ms; hoặc phía backend, xác thực trong middleware `server.use(...)` để socket chỉ `connect` khi đã có `client.data.user`. Sau khi sửa: `realtime-probe.mjs` phải PASS cả 5 lần.

**Kiểm thử lại:** 09/12/2026, `develop` `4ff725e` (bản sửa `dff085a` xác thực socket trong middleware trước khi `connect`). `realtime-probe.mjs` phần BUG-TRK-003: 5/5 lần `room:join` ngay khi kết nối trả `{"ok":true}` – [realtime-probe.txt](artifacts/RUN-20261209-02/realtime-probe.txt). [TRK-39-05](cases/TRK-test-cases.md#trk-39-05) 5/5; trên trình duyệt [UI-KH08-04](cases/UI-test-cases.md#ui-kh08-04): sau F5 trang vẫn tự cập nhật. Pass, Ninh.

---

<a id="bug-trk-001"></a>
### BUG-TRK-001 – Tài liệu OpenAPI không đọc được vì trùng anchor YAML `&id047`

| Mục | Nội dung |
|---|---|
| Case liên quan | Kiểm tra tài liệu hợp đồng API |
| Build | nhánh `sprint3/pham-vi-moi` trước `61f21cb` |
| Vai trò | — |
| Mức độ / Ưu tiên | Trung bình – P2 (Swagger/Postman không nạp được file) |
| Người báo / Ngày | Ninh, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Các bước tái hiện:** mở file OpenAPI bằng trình kiểm tra YAML / Swagger Editor.

**Kết quả mong đợi:** file hợp lệ, nạp được.

**Kết quả thực tế:** báo lỗi trùng anchor `&id047` (ví dụ bản ghi đối soát COD mới thêm trùng tên anchor cũ).

**Ghi chú sửa lỗi:** đổi tên anchor thành `&codReconciliationRecordExample`. Sửa ở `61f21cb`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, file nạp được, Pass, Ninh.

---

<a id="bug-auth-001"></a>
### BUG-AUTH-001 – Mẫu số điện thoại trong OpenAPI bị escape hai lần

| Mục | Nội dung |
|---|---|
| Case liên quan | Kiểm tra tài liệu hợp đồng API |
| Build | nhánh `sprint3/pham-vi-moi` trước `61f21cb` |
| Mức độ / Ưu tiên | Thấp – P3 |
| Người báo / Ngày | Việt, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Kết quả mong đợi:** `pattern` số điện thoại trong tài liệu khớp với kiểm tra thật của backend.

**Kết quả thực tế:** dấu `\` bị viết thành `\\`, nên công cụ sinh dữ liệu mẫu từ tài liệu tạo số điện thoại sai.

**Ghi chú sửa lỗi:** bỏ escape thừa. Sửa ở `61f21cb`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, Pass, Việt.

---

<a id="bug-inc-001"></a>
### BUG-INC-001 – Cột "Trạng thái" trang Sự cố bị cột thao tác che

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT13-01 |
| Build | nhánh `sprint3/pham-vi-moi` trước `2dd0f96` |
| Môi trường | Local; web-admin :5173; Chromium khung 1366 px |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 |
| Người báo / Ngày | Ninh, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Các bước tái hiện:** đăng nhập MANAGER, mở trang "Sự cố" ở màn hình rộng 1366 px.

**Kết quả mong đợi:** thấy đủ các cột, trong đó có "Trạng thái".

**Kết quả thực tế:** cột thao tác cố định bên phải đè lên cột "Trạng thái".

**Ghi chú sửa lỗi:** chỉnh độ rộng cột và cuộn ngang bảng. Sửa ở `2dd0f96`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, thấy đủ cột – [ảnh UI-QT13-01](artifacts/RUN-20261207-01/UI-QT13-01_20261207_su-co-moi.png), Pass, Ninh.

---

<a id="bug-ui-002"></a>
### BUG-UI-002 – Tài khoản khách hàng đăng nhập được vào web quản trị (hồi quy US-06)

| Mục | Nội dung |
|---|---|
| Case liên quan | [UI-QT01-01](cases/UI-test-cases.md#ui-qt01-01-0912) (07/12 Pass, 09/12 Fail); [E2E-04.S06](e2e-scenarios.md) "khách vào quản trị" |
| Build | `develop` `4ff725e` |
| Môi trường | Local; backend :3000; web-admin :5173; Chromium (Playwright 1.63) |
| Vai trò | CUSTOMER |
| Mức độ / Ưu tiên | Cao – P1 (sai tiêu chí US-06 "phân quyền theo vai trò"; khách thấy menu Vận hành, Quản lý đơn hàng, Chuyến xe của nhân viên. Backend vẫn chặn API theo vai trò nên khách không đọc/sửa được dữ liệu, nhưng giao diện quản trị lộ ra và sẽ báo lỗi khi bấm) |
| Người báo / Ngày | Ninh, 09/12/2026 |
| Người sửa | Duy |
| Trạng thái | Closed |

**Điều kiện trước:** có tài khoản khách hàng mẫu.

**Các bước tái hiện:**
1. Mở web quản trị http://localhost:5173.
2. Đăng nhập bằng tài khoản khách hàng mẫu.

**Kết quả mong đợi:** báo "Trang này dành cho nhân viên bến và quản lý. Khách hàng vui lòng dùng web đặt hàng."; vẫn ở trang đăng nhập (như lượt 07/12).

**Kết quả thực tế:** vào được giao diện quản trị, góc trên ghi "(Khách hàng)", menu có Trang chủ, Vận hành, Quản lý đơn hàng, Chuyến xe.

**Minh chứng:** [UI-QT01-01_20261209_khach-vao-quan-tri.png](artifacts/RUN-20261209-02/UI-QT01-01_20261209_khach-vao-quan-tri.png); ảnh lượt 07/12 khi còn đúng: [UI-QT01-01_20261207_khach-bi-tu-choi.png](artifacts/RUN-20261207-01/UI-QT01-01_20261207_khach-bi-tu-choi.png).

**Nguyên nhân:** 2 commit ngày 08/12/2026 trên `develop`: `a22b547` bỏ kiểm tra vai trò trong `web-admin/src/Login.jsx`; `4ff725e` thêm `CUSTOMER` vào `ALLOWED_ROLES` trong `web-admin/src/App.jsx`.

**Ghi chú sửa lỗi:** khôi phục allowlist `ADMIN`, `MANAGER`, `STAFF` ở cả bước đăng nhập và khôi phục session trong commit `4f427e3`.

**Kiểm thử lại:** 10/12/2026, `develop` `09fc3b6`, lượt [RUN-20261210-01](artifacts/RUN-20261210-01/). `npm ci && npm run build` của web-admin chạy được. Chạy [`scripts/bug-ui-002-retest.mjs`](scripts/bug-ui-002-retest.mjs) (Playwright, giả lập API đăng nhập trả về từng vai trò): CUSTOMER và DRIVER bị từ chối, không lưu token, vẫn ở trang đăng nhập; ADMIN, MANAGER, STAFF vào được; phiên CUSTOMER cũ trong `localStorage` bị loại khi tải lại. 6/6 Pass. Đối chứng: cùng script trên bản `4ff725e` cho 3/6 Fail (CUSTOMER, DRIVER vào được, phiên cũ còn), nên script bắt đúng lỗi. Backend: `RolesGuard` toàn cục và `@Roles` trên API nhân viên không đổi, khách vẫn bị chặn ở API. Pass, Ninh.

---

<a id="bug-ui-003"></a>
### BUG-UI-003 – Ô nhập web khách cỡ chữ 15 px, iPhone tự phóng to trang khi chạm vào ô

| Mục | Nội dung |
|---|---|
| Case liên quan | [UI-KH00-02](cases/UI-test-cases.md#ui-kh00-02) (Trang chủ, 4 ô), [UI-KH00-06](cases/UI-test-cases.md#ui-kh00-06) (Gửi hàng, 13 ô), [UI-KH00-07](cases/UI-test-cases.md#ui-kh00-07) (Đơn của tôi, 1 ô) |
| Build | `develop` `4ff725e` |
| Môi trường | Chromium giả lập điện thoại 360 × 800, 390 × 844, 412 × 915, cảm ứng |
| Vai trò | Không đăng nhập, Khách hàng |
| Mức độ / Ưu tiên | Thấp – P3 (không mất chức năng; trên Safari iOS trang bị phóng to mỗi lần chạm ô nhập, khách phải thu nhỏ lại bằng tay) |
| Người báo / Ngày | Ninh, 09/12/2026 |
| Người sửa | Ninh, 09/12/2026 |
| Trạng thái | Fixed (đóng khi PR được merge) |

**Các bước tái hiện:** mở trang chủ hoặc Gửi hàng ở khổ 390 × 844; đo cỡ chữ ô nhập (DevTools → Computed → font-size).

**Kết quả mong đợi:** chữ trong ô nhập ≥ 16 px (ngưỡng để Safari iOS không tự phóng to).

**Kết quả thực tế:** 15 px (theme Ant Design `fontSize: 15` ở `web-customer/src/main.jsx`).

**Minh chứng:** số đo [mobile-measure.json (RUN-01)](artifacts/RUN-20261209-01/mobile-measure.json), ảnh [Gửi hàng 390 px trước sửa](artifacts/RUN-20261209-01/UI-KH00-06_20261209_gui-hang-390px.png).

**Đã sửa (`6f88f83`):** `web-customer/src/styles.css`, trong `@media (max-width: 760px)` đặt `font-size: 16px` cho `input`, `textarea`, ô chọn Ant Design. Máy tính giữ nguyên 15 px.

**Kiểm thử lại:** 09/12/2026, RUN-20261209-02: 0 ô nhập < 16 px ở cả 8 màn hình × 3 khổ. Pass, Ninh. Lưu ý: chưa thử trên iPhone thật.

---

<a id="bug-ui-004"></a>
### BUG-UI-004 – Mã vận đơn bị ngắt giữa dòng ở màn hình 360 px; ô chọn bến ở form Gửi hàng bị cắt chữ

| Mục | Nội dung |
|---|---|
| Case liên quan | [UI-KH00-03](cases/UI-test-cases.md#ui-kh00-03) (Tra cứu), [UI-KH00-08](cases/UI-test-cases.md#ui-kh00-08) (Chi tiết đơn), [UI-KH00-06](cases/UI-test-cases.md#ui-kh00-06) (Gửi hàng) |
| Build | `develop` `4ff725e` |
| Môi trường | Chromium giả lập 360 × 800, cảm ứng |
| Vai trò | Không đăng nhập, Khách hàng |
| Mức độ / Ưu tiên | Thấp – P3 (mã vận đơn là thông tin khách đọc cho nhân viên quầy; bị ngắt thành "HT2026120937371" / "6" dễ đọc sai) |
| Người báo / Ngày | Ninh, 09/12/2026 |
| Người sửa | Ninh, 09/12/2026 |
| Trạng thái | Fixed (đóng khi PR được merge) |

**Các bước tái hiện:** mở chi tiết một đơn hoặc trang tra cứu ở khổ 360 × 800.

**Kết quả mong đợi:** mã vận đơn 16 ký tự nằm trên 1 dòng; ô "Bến gửi", "Bến nhận" đọc được đủ tên bến.

**Kết quả thực tế:** mã cỡ 26 px cố định, rớt ký tự cuối xuống dòng 2; form Gửi hàng để 2 cột ở mọi khổ (style viết thẳng trong JSX nên không theo media query), ô bến nhận chỉ hiện "Chọn bến …".

**Minh chứng:** [chi tiết đơn 360 px trước sửa](artifacts/RUN-20261209-01/UI-KH00-08_20261209_chi-tiet-don-360px.png), [Gửi hàng 360 px trước sửa](artifacts/RUN-20261209-01/UI-KH00-06_20261209_gui-hang-360px.png).

**Đã sửa (`6f88f83`):** `.code-badge` dùng `font-size: clamp(20px, 6vw, 26px)`; 3 cặp ô ở `CreateOrder.jsx` đổi sang class `.grid-2col`, xếp 1 cột khi màn hình ≤ 420 px.

**Kiểm thử lại:** 09/12/2026, RUN-20261209-02: mã vận đơn 1 dòng ở cả 3 khổ; form Gửi hàng 1 cột ở 360 và 390 px – [chi tiết đơn 360 px](artifacts/RUN-20261209-02/UI-KH00-08_20261209_chi-tiet-don-360px.png), [Gửi hàng 360 px](artifacts/RUN-20261209-02/UI-KH00-06_20261209_gui-hang-360px.png). Pass, Ninh.

---

<a id="bug-ui-005"></a>
### BUG-UI-005 – Liên kết "Đăng ký"/"Đăng nhập" cao 19 px, khó bấm trên điện thoại

| Mục | Nội dung |
|---|---|
| Case liên quan | [UI-KH00-04](cases/UI-test-cases.md#ui-kh00-04), [UI-KH00-05](cases/UI-test-cases.md#ui-kh00-05) |
| Build | `develop` `4ff725e` |
| Môi trường | Chromium giả lập 360/390/412 px, cảm ứng |
| Vai trò | Không đăng nhập |
| Mức độ / Ưu tiên | Thấp – P3 |
| Người báo / Ngày | Ninh, 09/12/2026 |
| Người sửa | Ninh, 09/12/2026 |
| Trạng thái | Fixed (đóng khi PR được merge) |

**Các bước tái hiện:** mở trang Đăng nhập ở khổ 390 × 844, đo dòng "Chưa có tài khoản? Đăng ký".

**Kết quả mong đợi:** vùng bấm ≥ 32 px mỗi chiều.

**Kết quả thực tế:** liên kết "Đăng ký" 60 × 19 px, "Đăng nhập" 80 × 19 px.

**Đã sửa (`6f88f83`):** thêm class `auth-switch` cho 2 đoạn ở `AuthPages.jsx`; trên điện thoại liên kết có đệm 8 px trên dưới (vùng bấm ≥ 32 px) mà bố cục không đổi.

**Kiểm thử lại:** 09/12/2026, RUN-20261209-02: 0 vùng bấm < 32 px. Pass, Ninh.
