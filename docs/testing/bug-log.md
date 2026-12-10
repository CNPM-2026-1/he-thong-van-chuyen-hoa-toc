# Danh sách lỗi

Theo [mẫu báo cáo lỗi](templates/bug-report-template.md). Mức độ, vòng đời lỗi: [kế hoạch kiểm thử](test-plan.md#7-quản-lý-lỗi).

Lỗi phát hiện ở lượt [RUN-20261207-01](test-execution-report.md) và [RUN-20261207-02](e2e-scenarios.md) (`develop` `9ee6169`), các lỗi phát hiện, đã sửa trong lúc làm phạm vi Sprint 3 (PB-34, PB-35, PR #6), 2 lỗi realtime phát hiện khi diễn tập [kịch bản demo](../demo-script.md) ngày 08/12/2026 (minh chứng ở [RUN-20261208-01](artifacts/RUN-20261208-01/)), và các lỗi giao diện tìm thấy ở lượt [RUN-20261209-01](cases/UI-test-cases.md#lượt-run-20261209-0102--bổ-sung-của-ninh-09122026) (09/12/2026). Các lỗi tìm thấy khi rà soát code ngày 10/12/2026 được xác nhận bằng script [review-probe.mjs](scripts/review-probe.mjs) ở lượt [RUN-20261210-01](artifacts/RUN-20261210-01/).

## Bảng tổng hợp

| Mã lỗi | Tiêu đề | Case | Mức độ | Ưu tiên | Trạng thái | Người báo | Người sửa | Ngày báo | SHA sửa | Kiểm thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| [BUG-UI-001](#bug-ui-001) | Nút mở phiếu kê ghi "Manifest" (tiếng Anh), wireframe ghi "Phiếu kê" | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02) | Thấp | P3 | Fixed | Ninh | Ninh | 07/12/2026 | `6f88f83` (chờ merge) | Pass 09/12 |
| [BUG-UI-002](#bug-ui-002) | Tài khoản khách hàng đăng nhập được vào web quản trị (hồi quy US-06) | [UI-QT01-01](cases/UI-test-cases.md#ui-qt01-01-0912) | Cao | P1 | Closed | Ninh | Mạnh | 09/12/2026 | `8dafea3` (PR #11) | Pass 10/12 |
| [BUG-TRP-001](#bug-trp-001) | Thông báo lỗi khi xuất bến sớm lộ từ kỹ thuật "manifest", "LOADED" | [E2E-01.S10](e2e-scenarios.md#e2e-01s10) | Thấp | P3 | New | Mạnh | — | 07/12/2026 | — | — |
| [BUG-CAT-001](#bug-cat-001) | Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến | [CAT-10-04](cases/CAT-test-cases.md#cat-10-04), [CAT-09-02](cases/CAT-test-cases.md#cat-09-02) | Thấp | P3 | New | Thành | — | 07/12/2026 | — | — |
| [BUG-TRK-002](#bug-trk-002) | Thêm đơn vào phiếu kê và dỡ kiện không đẩy cập nhật realtime cho trang Chi tiết đơn của khách | — (diễn tập demo, US-39) | Trung bình | P2 | Closed | Ninh | Mạnh | 08/12/2026 | `dff085a` (PR #8) | Pass 09/12 |
| [BUG-TRK-003](#bug-trk-003) | Trang Chi tiết đơn có thể mất realtime sau khi tải lại: xin vào room trước khi server xác thực xong socket | — (diễn tập demo, US-39) | Trung bình | P3 | Closed | Ninh | Mạnh | 08/12/2026 | `dff085a` (PR #8) | Pass 09/12 |
| [BUG-TRK-001](#bug-trk-001) | Tài liệu OpenAPI không đọc được vì trùng anchor YAML `&id047` | — (kiểm tra tài liệu) | Trung bình | P2 | Closed | Ninh | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-AUTH-001](#bug-auth-001) | Mẫu số điện thoại trong OpenAPI bị escape hai lần | — (kiểm tra tài liệu) | Thấp | P3 | Closed | Việt | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-INC-001](#bug-inc-001) | Cột "Trạng thái" trang Sự cố bị cột thao tác che | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01) | Thấp | P3 | Closed | Ninh | Mạnh | 05/12/2026 | `2dd0f96` | Pass 07/12 |
| [BUG-TRP-002](#bug-trp-002) | Kiện báo thiếu/hỏng lúc xếp hàng làm chuyến không xuất bến được, chỉ còn cách hủy chuyến | TRP-00-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Cao | P1 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-INC-002](#bug-inc-002) | Đóng sự cố bằng RESUME đưa đơn về IN_TRANSIT dù kiện đã dỡ ở bến nhận; đơn không trả hàng được | INC-37-R1, INC-37-R2 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Cao | P1 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-INC-003](#bug-inc-003) | Đóng cùng lúc 2 sự cố của một đơn làm đơn kẹt ở INCIDENT_HOLD | INC-37-R3 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Trung bình | P2 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-TRP-003](#bug-trp-003) | Bấm đổi trạng thái chuyến nhiều lần cùng lúc trả 500 "Lỗi hệ thống" | TRP-22-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Thấp | P3 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-AUTH-002](#bug-auth-002) | Không giới hạn số lần thử đăng nhập và tra cứu mã vận đơn | AUTH-02-R1, TRK-38-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Trung bình | P2 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-AUTH-003](#bug-auth-003) | Trang đăng nhập web quản trị in sẵn email và mật khẩu của ADMIN, MANAGER, STAFF | UI-QT01-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Trung bình | P2 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-AUTH-004](#bug-auth-004) | Socket.IO nhận kết nối từ mọi origin, bỏ qua CORS_ORIGINS; Swagger luôn bật | AUTH-00-R1, AUTH-00-R2 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Thấp | P3 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-AUTH-005](#bug-auth-005) | Tài khoản đã xóa vẫn giữ số điện thoại, khách không đăng ký lại được bằng số đó | AUTH-01-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Thấp | P3 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-STA-001](#bug-sta-001) | Thống kê cắt ngày theo giờ UTC: đơn tạo từ 0h đến 7h sáng bị tính sang ngày hôm trước | STA-42-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Trung bình | P2 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-TRK-004](#bug-trk-004) | Web khách mất realtime hẳn sau khi access token hết hạn và socket bị ngắt | TRK-40-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Trung bình | P2 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-CAT-002](#bug-cat-002) | Cột Xe/Tài xế trang Chuyến xe hiện "—" khi đổi tài khoản trong cùng tab hoặc khi có hơn 100 xe | UI-QT10-R1, UI-QT10-R2 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Thấp | P3 | New | Ninh | — | 10/12/2026 | — | — |
| [BUG-RCV-001](#bug-rcv-001) | ADMIN không tiếp nhận đơn tại quầy được, trong khi làm được các thao tác quầy khác | RCV-18-R1 ([RUN-20261210-01](artifacts/RUN-20261210-01/)) | Thấp | P3 | New | Ninh | — | 10/12/2026 | — | — |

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
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Điều kiện trước:** có tài khoản khách hàng mẫu.

**Các bước tái hiện:**
1. Mở web quản trị http://localhost:5173.
2. Đăng nhập bằng tài khoản khách hàng mẫu.

**Kết quả mong đợi:** báo "Trang này dành cho nhân viên bến và quản lý. Khách hàng vui lòng dùng web đặt hàng."; vẫn ở trang đăng nhập (như lượt 07/12).

**Kết quả thực tế:** vào được giao diện quản trị, góc trên ghi "(Khách hàng)", menu có Trang chủ, Vận hành, Quản lý đơn hàng, Chuyến xe.

**Minh chứng:** [UI-QT01-01_20261209_khach-vao-quan-tri.png](artifacts/RUN-20261209-02/UI-QT01-01_20261209_khach-vao-quan-tri.png); ảnh lượt 07/12 khi còn đúng: [UI-QT01-01_20261207_khach-bi-tu-choi.png](artifacts/RUN-20261207-01/UI-QT01-01_20261207_khach-bi-tu-choi.png).

**Nguyên nhân:** 2 commit ngày 08/12/2026 trên `develop`: `a22b547` bỏ kiểm tra vai trò trong `web-admin/src/Login.jsx`; `4ff725e` thêm `CUSTOMER` vào `ALLOWED_ROLES` trong `web-admin/src/App.jsx`.

**Ghi chú sửa lỗi:** ngày 10/12/2026, PR #11 (`8dafea3`) đưa `develop` về bản `599a52b`, gỡ 2 commit gây lỗi (`a22b547`, `4ff725e`). Web quản trị chỉ cho `ADMIN`, `MANAGER`, `STAFF` ở cả bước đăng nhập (`Login.jsx`) và khôi phục phiên (`App.jsx`, `ALLOWED_ROLES`).

**Kiểm thử lại:** 10/12/2026, `develop` `ae89154`: tài khoản khách hàng bị từ chối khi đăng nhập web quản trị, phiên khách cũ bị loại khi tải lại. Pass, Ninh. Đóng lỗi.

---

<a id="bug-trp-002"></a>
### BUG-TRP-002 – Kiện báo thiếu/hỏng lúc xếp hàng làm chuyến không xuất bến được, chỉ còn cách hủy chuyến

| Mục | Nội dung |
|---|---|
| Case liên quan | TRP-00-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | MANAGER, STAFF |
| Mức độ / Ưu tiên | Cao – P1 (chặn cả chuyến, các đơn khác trên chuyến cũng không đi được) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** chuyến HN → HCM có 2 đơn đã tiếp nhận, đã thêm vào phiếu kê.

**Các bước tái hiện:**
1. MANAGER chuyển chuyến sang "Đang xếp hàng" (BOARDING).
2. STAFF đánh dấu kiện của đơn 1 là MISSING, kiện của đơn 2 là LOADED.
3. MANAGER bấm xuất bến (DISPATCHED).
4. Tìm cách gỡ đơn 1 khỏi phiếu kê (`DELETE /manifest/items/:id`).
5. MANAGER đóng sự cố tự sinh với RESUME (đã tìm thấy kiện), STAFF quét lại kiện là LOADED, rồi xuất bến lần nữa.

**Kết quả mong đợi:** Có cách đi tiếp: gỡ đơn có kiện thiếu khỏi phiếu kê, hoặc xuất bến với các đơn còn lại.

**Kết quả thực tế:** Xuất bến 409 `MANIFEST_NOT_READY`. Không có API gỡ kiện (404). Kiện MISSING không chuyển lại LOADED được (409 `INVALID_MANIFEST_ITEM_TRANSITION`), xuất bến lần 2 vẫn 409. Chỉ còn cách hủy chuyến và lập chuyến mới.

**Minh chứng:** TRP-00-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `backend/src/trips/trips.service.ts`, nhánh `DISPATCHED`, đòi mọi kiện trong phiếu kê là `LOADED`; `MISSING`/`DAMAGED` là trạng thái cuối trong `manifest.service.ts` (`updateItem`), và không có API gỡ kiện khỏi phiếu kê.

**Ghi chú sửa lỗi:** thêm API gỡ đơn khỏi phiếu kê khi chuyến còn PLANNED/BOARDING, hoặc khi xuất bến bỏ qua đơn đang `INCIDENT_HOLD`. Sau khi sửa chạy lại TRP-00-R1.

**Kiểm thử lại:** —

---

<a id="bug-inc-002"></a>
### BUG-INC-002 – Đóng sự cố bằng RESUME đưa đơn về IN_TRANSIT dù kiện đã dỡ ở bến nhận; đơn không trả hàng được

| Mục | Nội dung |
|---|---|
| Case liên quan | INC-37-R1, INC-37-R2 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | MANAGER, STAFF |
| Mức độ / Ưu tiên | Cao – P1 (đơn kẹt vĩnh viễn, không trả được cho người nhận) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** đơn 1 kiện (INC-37-R1) hoặc 2 kiện (INC-37-R2) trên chuyến đang chạy (IN_TRANSIT).

**Các bước tái hiện:**
1. INC-37-R1: MANAGER tạo sự cố DELAY gắn đơn và chuyến (đơn sang `INCIDENT_HOLD`). Chuyến đến bến, STAFF dỡ hết kiện. MANAGER đóng sự cố, chọn RESUME. STAFF bắt đầu trả hàng.
2. INC-37-R2: STAFF đánh dấu 1 kiện MISSING lúc chuyến đang chạy. Chuyến đến bến, STAFF dỡ kiện còn lại. MANAGER đóng sự cố (tìm thấy kiện), chọn RESUME. STAFF dỡ lại kiện thiếu rồi bắt đầu trả hàng.

**Kết quả mong đợi:** Đơn về `AT_DESTINATION` và STAFF trả hàng được; hoặc hệ thống chặn RESUME khi còn kiện thiếu/hỏng và yêu cầu chọn RETURN.

**Kết quả thực tế:** Cả 2 case: đơn về `IN_TRANSIT` dù chuyến đã đến và kiện đã dỡ; bắt đầu trả hàng 409 `ORDER_NOT_AT_DESTINATION`. Ở INC-37-R2, kiện MISSING không dỡ lại được (409 `INVALID_MANIFEST_ITEM_TRANSITION`). Không còn thao tác nào đưa đơn tới `AT_DESTINATION`.

**Minh chứng:** INC-37-R1, INC-37-R2 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `backend/src/incidents/incidents.service.ts` (`update`) trả đơn về `orderPreviousStatus` lúc tạo sự cố; bước chuyển sang `AT_DESTINATION` chỉ chạy trong `manifest.service.ts` khi dỡ kiện cuối mà đơn đang `IN_TRANSIT`, nên bị bỏ lỡ khi đơn đang tạm giữ.

**Ghi chú sửa lỗi:** khi RESUME, tính lại trạng thái theo phiếu kê (dỡ đủ thì `AT_DESTINATION`); nếu đơn còn kiện MISSING/DAMAGED thì chỉ cho RETURN. Chạy lại INC-37-R1, INC-37-R2.

**Kiểm thử lại:** —

---

<a id="bug-inc-003"></a>
### BUG-INC-003 – Đóng cùng lúc 2 sự cố của một đơn làm đơn kẹt ở INCIDENT_HOLD

| Mục | Nội dung |
|---|---|
| Case liên quan | INC-37-R3 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | MANAGER, ADMIN |
| Mức độ / Ưu tiên | Trung bình – P2 (tái hiện 8/8 lần khi 2 người đóng cùng lúc) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** đơn đã tiếp nhận (RECEIVED) có 2 sự cố đang mở.

**Các bước tái hiện:**
1. MANAGER và ADMIN cùng lúc đóng mỗi người một sự cố, chọn RESUME.
2. Xem trạng thái đơn.

**Kết quả mong đợi:** Đơn về `RECEIVED` (trạng thái trước sự cố).

**Kết quả thực tế:** Cả 2 yêu cầu 200 nhưng 8/8 lần đơn vẫn `INCIDENT_HOLD` dù không còn sự cố mở nào. Không còn thao tác nào gỡ tạm giữ.

**Minh chứng:** INC-37-R3 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `incidents.service.ts` (`update`) chạy transaction mức mặc định; mỗi bên đếm thấy sự cố kia còn mở nên không bên nào trả đơn về.

**Ghi chú sửa lỗi:** chạy transaction mức Serializable (như các luồng khác) và trả 409 khi xung đột. Chạy lại INC-37-R3.

**Kiểm thử lại:** —

---

<a id="bug-trp-003"></a>
### BUG-TRP-003 – Bấm đổi trạng thái chuyến nhiều lần cùng lúc trả 500 "Lỗi hệ thống"

| Mục | Nội dung |
|---|---|
| Case liên quan | TRP-22-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (dữ liệu vẫn đúng, chỉ sai mã lỗi) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** chuyến ở trạng thái PLANNED.

**Các bước tái hiện:**
1. Gửi 4 yêu cầu `PATCH /trips/:id/status` (BOARDING) cùng lúc.

**Kết quả mong đợi:** Một yêu cầu 200, các yêu cầu còn lại 409.

**Kết quả thực tế:** 5 lần thử, 15 phản hồi 500 "Lỗi hệ thống". Log backend: "Transaction failed due to a write conflict or a deadlock".

**Minh chứng:** TRP-22-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** lỗi Prisma `P2034` (xung đột Serializable) không được chuyển thành 409 trong `backend/src/common/filters/all-exceptions.filter.ts`.

**Ghi chú sửa lỗi:** map `P2034` thành 409 `CONCURRENT_MODIFICATION`. Chạy lại TRP-22-R1.

**Kiểm thử lại:** —

---

<a id="bug-auth-002"></a>
### BUG-AUTH-002 – Không giới hạn số lần thử đăng nhập và tra cứu mã vận đơn

| Mục | Nội dung |
|---|---|
| Case liên quan | AUTH-02-R1, TRK-38-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | Khách vãng lai |
| Mức độ / Ưu tiên | Trung bình – P2 (dò được mật khẩu và mã vận đơn khi chạy trên server công khai) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** tài khoản STAFF mẫu.

**Các bước tái hiện:**
1. Gửi 30 lần đăng nhập sai liên tiếp rồi 1 lần đúng.
2. Gửi 30 lần tra cứu công khai với mã vận đơn liên tiếp.

**Kết quả mong đợi:** Bị chặn tạm (429) sau một số lần thử.

**Kết quả thực tế:** 30 lần đăng nhập sai đều 401, lần đúng ngay sau đó 200. 30 lần tra cứu đều 404. Không có 429. Mã vận đơn chỉ có 6 số ngẫu nhiên mỗi ngày.

**Minh chứng:** AUTH-02-R1, TRK-38-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** backend chưa dùng rate limit (`@nestjs/throttler`) ở `/auth/login`, `/auth/register`, `/public/tracking/:trackingCode`.

**Ghi chú sửa lỗi:** thêm `@nestjs/throttler` cho 3 đường dẫn trên. Chạy lại AUTH-02-R1, TRK-38-R1.

**Kiểm thử lại:** —

---

<a id="bug-auth-003"></a>
### BUG-AUTH-003 – Trang đăng nhập web quản trị in sẵn email và mật khẩu của ADMIN, MANAGER, STAFF

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT01-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | Khách vãng lai |
| Mức độ / Ưu tiên | Trung bình – P2 (ai mở trang cũng đăng nhập được quyền ADMIN nếu server dùng dữ liệu seed) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** web-admin chạy bản dev hoặc bản build.

**Các bước tái hiện:**
1. Mở trang đăng nhập web quản trị.

**Kết quả mong đợi:** Không hiện tài khoản và mật khẩu nội bộ, ít nhất ở bản build production.

**Kết quả thực tế:** Trang hiện "ADMIN: admin@example.com / Password123!" cùng MANAGER, STAFF. Bản `vite build` cũng chứa chuỗi mật khẩu.

**Minh chứng:** [UI-QT01-R1_20261210_tai-khoan-demo.png](artifacts/RUN-20261210-01/UI-QT01-R1_20261210_tai-khoan-demo.png)

**Nguyên nhân:** khối "Tài khoản chạy thử" trong `web-admin/src/Login.jsx` luôn hiển thị.

**Ghi chú sửa lỗi:** chỉ hiện khối này khi `import.meta.env.DEV`; đổi mật khẩu seed khi lên server. Chạy lại UI-QT01-R1.

**Kiểm thử lại:** —

---

<a id="bug-auth-004"></a>
### BUG-AUTH-004 – Socket.IO nhận kết nối từ mọi origin, bỏ qua CORS_ORIGINS; Swagger luôn bật

| Mục | Nội dung |
|---|---|
| Case liên quan | AUTH-00-R1, AUTH-00-R2 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | — |
| Mức độ / Ưu tiên | Thấp – P3 (chỉ ảnh hưởng khi chạy trên server công khai) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** backend chạy với `CORS_ORIGINS` chỉ gồm 2 web của nhóm.

**Các bước tái hiện:**
1. Gọi REST và handshake Socket.IO với header `Origin: http://evil.example`.
2. Mở `/api/docs` trên bản build.

**Kết quả mong đợi:** Cả REST và Socket.IO không trả `Access-Control-Allow-Origin` cho origin lạ; Swagger tắt được khi chạy production.

**Kết quả thực tế:** REST chặn đúng. Socket.IO trả `Access-Control-Allow-Origin: http://evil.example`. `/api/docs` trả 200, không có biến nào để tắt.

**Minh chứng:** AUTH-00-R1, AUTH-00-R2 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `backend/src/realtime/realtime.gateway.ts` đặt cứng `cors: { origin: true }`; `backend/src/main.ts` luôn gọi `SwaggerModule.setup`.

**Ghi chú sửa lỗi:** cho gateway đọc `CORS_ORIGINS`; tắt Swagger khi `NODE_ENV=production`. Chạy lại AUTH-00-R1, AUTH-00-R2.

**Kiểm thử lại:** —

---

<a id="bug-auth-005"></a>
### BUG-AUTH-005 – Tài khoản đã xóa vẫn giữ số điện thoại, khách không đăng ký lại được bằng số đó

| Mục | Nội dung |
|---|---|
| Case liên quan | AUTH-01-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | ADMIN, khách |
| Mức độ / Ưu tiên | Thấp – P3 (cần nhóm chốt quy tắc trong SRS) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** ADMIN tạo tài khoản STAFF rồi xóa tài khoản đó.

**Các bước tái hiện:**
1. Khách đăng ký tài khoản mới bằng số điện thoại của tài khoản đã xóa.

**Kết quả mong đợi:** Đăng ký được, hoặc SRS ghi rõ số đã dùng thì không dùng lại.

**Kết quả thực tế:** 409 `DUPLICATE` "Số điện thoại đã được sử dụng".

**Minh chứng:** AUTH-01-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** xóa mềm chỉ đặt `deletedAt`; `ensureUnique` trong `backend/src/auth/auth.service.ts` và ràng buộc unique của `users.phone` vẫn tính tài khoản đã xóa.

**Ghi chú sửa lỗi:** nhóm chọn: ghi quy tắc vào SRS, hoặc đổi số/email của tài khoản khi xóa. Chạy lại AUTH-01-R1.

**Kiểm thử lại:** —

---

<a id="bug-sta-001"></a>
### BUG-STA-001 – Thống kê cắt ngày theo giờ UTC: đơn tạo từ 0h đến 7h sáng bị tính sang ngày hôm trước

| Mục | Nội dung |
|---|---|
| Case liên quan | STA-42-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Trung bình – P2 (số liệu báo cáo theo ngày sai) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** một đơn tạo lúc 01:00 ngày 05/12/2026 giờ Việt Nam (script đặt `created_at` bằng psql).

**Các bước tái hiện:**
1. MANAGER xem thống kê tổng quan từ 05/12 đến 05/12.
2. Xem lại từ 04/12 đến 04/12.

**Kết quả mong đợi:** Đơn được tính vào ngày 05/12.

**Kết quả thực tế:** Ngày 05/12: 0 đơn; ngày 04/12: 1 đơn.

**Minh chứng:** STA-42-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `toRange` trong `backend/src/statistics/statistics.service.ts` dùng mốc `T00:00:00.000Z` (UTC).

**Ghi chú sửa lỗi:** dùng mốc `T00:00:00+07:00`. Chạy lại STA-42-R1.

**Kiểm thử lại:** —

---

<a id="bug-trk-004"></a>
### BUG-TRK-004 – Web khách mất realtime hẳn sau khi access token hết hạn và socket bị ngắt

| Mục | Nội dung |
|---|---|
| Case liên quan | TRK-40-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | CUSTOMER |
| Mức độ / Ưu tiên | Trung bình – P2 (khách không nhận thông báo mới cho tới khi tải lại trang) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** backend chạy với `JWT_ACCESS_EXPIRES_IN=5s` để không phải chờ 15 phút; socket tạo giống `web-customer/src/api.js` (token lấy một lần).

**Các bước tái hiện:**
1. Khách kết nối socket.
2. Chờ access token hết hạn.
3. Ngắt kết nối (giả lập mạng chập chờn) và chờ 8 giây.

**Kết quả mong đợi:** Socket tự kết nối lại với token mới.

**Kết quả thực tế:** Kết nối lại bị từ chối `connect_error: UNAUTHENTICATED`; sau 8 giây `connected=false`, socket không thử lại nữa.

**Minh chứng:** TRK-40-R1 trong [results-socket.json](artifacts/RUN-20261210-01/results-socket.json)

**Nguyên nhân:** `connectRealtime` trong `web-customer/src/api.js` truyền `auth: { token }` cố định; Socket.IO không tự thử lại sau lỗi từ middleware xác thực.

**Ghi chú sửa lỗi:** dùng `auth: (cb) => cb({ token: localStorage.getItem("c_accessToken") })`, bắt `connect_error` để refresh token rồi gọi `socket.connect()`. Chạy lại TRK-40-R1.

**Kiểm thử lại:** —

---

<a id="bug-cat-002"></a>
### BUG-CAT-002 – Cột Xe/Tài xế trang Chuyến xe hiện "—" khi đổi tài khoản trong cùng tab hoặc khi có hơn 100 xe

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT10-R1, UI-QT10-R2 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | STAFF, MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (chỉ sai hiển thị, tải lại trang (R1) thì hết) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** có chuyến xe đã lập.

**Các bước tái hiện:**
1. UI-QT10-R1: STAFF đăng nhập, mở Chuyến xe, đăng xuất; MANAGER đăng nhập cùng tab, mở Chuyến xe.
2. UI-QT10-R2: danh mục có hơn 100 xe; MANAGER mở Chuyến xe có xe nằm ngoài 100 xe đầu (sắp theo biển số).

**Kết quả mong đợi:** Cột Xe hiện biển số, cột Tài xế hiện tên.

**Kết quả thực tế:** R1: cả cột Xe và Tài xế hiện "—". R2: cột Xe hiện "—".

**Minh chứng:** [UI-QT10-R1_20261210_doi-tai-khoan-mat-nhan.png](artifacts/RUN-20261210-01/UI-QT10-R1_20261210_doi-tai-khoan-mat-nhan.png), [UI-QT10-R2_20261210_hon-100-xe.png](artifacts/RUN-20261210-01/UI-QT10-R2_20261210_hon-100-xe.png)

**Nguyên nhân:** `web-admin/src/components/crud/RefLabel.jsx` giữ bộ nhớ đệm cho cả phiên tab (lúc STAFF bị 403 thì nhớ danh sách rỗng) và chỉ nạp 100 bản ghi đầu.

**Ghi chú sửa lỗi:** xóa bộ nhớ đệm khi đăng xuất; nạp theo id thay vì 100 bản ghi đầu. Chạy lại UI-QT10-R1, UI-QT10-R2.

**Kiểm thử lại:** —

---

<a id="bug-rcv-001"></a>
### BUG-RCV-001 – ADMIN không tiếp nhận đơn tại quầy được, trong khi làm được các thao tác quầy khác

| Mục | Nội dung |
|---|---|
| Case liên quan | RCV-18-R1 (script [review-probe.mjs](scripts/review-probe.mjs)) |
| Build | `develop` `ae89154` + PR #12 (backend giống `develop`) |
| Môi trường | Local; backend :3000 (`node dist/main`); PostgreSQL 16 vừa seed; web-admin :5173; Chromium (Playwright) |
| Vai trò | ADMIN |
| Mức độ / Ưu tiên | Thấp – P3 (cần nhóm xác nhận đây có phải ý đồ) |
| Người báo / Ngày | Ninh, 10/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** đơn ở trạng thái PENDING_RECEIPT.

**Các bước tái hiện:**
1. ADMIN gửi `POST /orders/:id/receipt` tại đúng bến gửi.

**Kết quả mong đợi:** 200, giống trả hàng tại quầy (ADMIN làm được).

**Kết quả thực tế:** 403 `FORBIDDEN`. Cùng ADMIN đó đổi trạng thái chuyến, trả hàng tại quầy đều được.

**Minh chứng:** RCV-18-R1 trong [results-api.json](artifacts/RUN-20261210-01/results-api.json)

**Nguyên nhân:** `backend/src/orders/orders.controller.ts` (`receive`) chỉ cho `STAFF, MANAGER`; web admin (`OrdersPage.jsx`, `canReceive`) cũng ẩn nút với ADMIN.

**Ghi chú sửa lỗi:** nhóm chốt quyền trong SRS rồi sửa cả backend và web admin cho thống nhất. Chạy lại RCV-18-R1.

**Kiểm thử lại:** —
