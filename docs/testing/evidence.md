# Minh chứng kiểm thử giao diện – RUN-20261207-01

Ngày chụp: 07/12/2026. Bản chạy: `develop` `9ee6169` (sau PR #6, phạm vi Sprint 3: không OTP, 4 vai trò). Người chụp: phụ trách từng module theo [kế hoạch kiểm thử](test-plan.md#31-trong-phạm-vi). Người tổng hợp minh chứng: Hùng, Vinh.

Ảnh từng bước của 4 kịch bản E2E (45 ảnh, lượt RUN-20261207-02) nằm trong [e2e-scenarios.md](e2e-scenarios.md), cột Ảnh, file ở `artifacts/RUN-20261207-02/`.

## Nguồn và môi trường

| Mục | Giá trị |
|---|---|
| Cách chụp | Playwright tự thao tác và chụp màn hình theo từng case ([`scripts/ui-cases.mjs`](scripts/ui-cases.mjs)), không chỉnh sửa ảnh |
| Trình duyệt | Chromium (Playwright 1.63), khung 1366 × 820, tỉ lệ điểm ảnh 2; ảnh điện thoại 390 × 844 |
| Backend | NestJS build từ `9ee6169`, PostgreSQL 16, CSDL tạo mới + seed ngay trước lượt chạy |
| Web | `web-admin` :5173, `web-customer` :5174 (`npm run dev`, gọi backend thật, `VITE_USE_MOCK=false`) |
| Dữ liệu | Dữ liệu giả do seed và script tạo; tài khoản mẫu `@example.com`. Không có thông tin cá nhân thật |

## Danh sách ảnh

| Ảnh | Màn hình | Vai trò | Thao tác | Kết quả thấy trong ảnh | Mã case |
|---|---|---|---|---|---|
| [UI-KH01-01_20261207_tinh-cuoc.png](artifacts/RUN-20261207-01/UI-KH01-01_20261207_tinh-cuoc.png) | KH-01 Trang chủ | Không đăng nhập | 1. Mở trang chủ<br>2. Chọn bến gửi Hà Nội, bến nhận Miền Đông<br>3. Cân nặng 2 kg, COD 500.000, Hỏa tốc | Khung cước hiện "Cước dự kiến · 30 giờ 91.000 đ" | [UI-KH01-01](cases/UI-test-cases.md#ui-kh01-01) |
| [UI-KH02-01_20261207_tra-cuu-cho-xuat-ben.png](artifacts/RUN-20261207-01/UI-KH02-01_20261207_tra-cuu-cho-xuat-ben.png) | KH-02 Tra cứu đơn | Không đăng nhập | Mở trang tra cứu với mã vận đơn của đơn đã xếp chuyến | Hiện "Chờ xuất bến"; không hiện SĐT; tên người nhận đã che | [UI-KH02-01](cases/UI-test-cases.md#ui-kh02-01) |
| [UI-KH03-01_20261207_sai-mat-khau.png](artifacts/RUN-20261207-01/UI-KH03-01_20261207_sai-mat-khau.png) | KH-03 Đăng nhập | Khách hàng | Nhập SĐT đúng, mật khẩu sai, bấm Đăng nhập | Hiện "Sai tài khoản hoặc mật khẩu", vẫn ở trang đăng nhập | [UI-KH03-01](cases/UI-test-cases.md#ui-kh03-01) |
| [UI-KH04-01_20261207_nhap-lai-mat-khau-sai.png](artifacts/RUN-20261207-01/UI-KH04-01_20261207_nhap-lai-mat-khau-sai.png) | KH-04 Đăng ký | Khách hàng | Điền họ tên, SĐT, mật khẩu, nhập lại khác, bấm Đăng ký | Lỗi: "Mật khẩu không khớp"; không gọi API đăng ký | [UI-KH04-01](cases/UI-test-cases.md#ui-kh04-01) |
| [UI-KH05-01_20261207_tao-don-thanh-cong.png](artifacts/RUN-20261207-01/UI-KH05-01_20261207_tao-don-thanh-cong.png) | KH-05, KH-06 Gửi hàng | Khách hàng | 1. Đăng nhập, mở Gửi hàng<br>2. Chọn bến, nhập người nhận, hàng 1 kiện 2 kg, Hỏa tốc<br>3. Bấm Tạo đơn | Hiện mã HT20261207941179 và nút Xem đơn | [UI-KH05-01](cases/UI-test-cases.md#ui-kh05-01) |
| [UI-KH07-01_20261207_loc-da-huy.png](artifacts/RUN-20261207-01/UI-KH07-01_20261207_loc-da-huy.png) | KH-07 Đơn của tôi | Khách hàng | 1. Mở Đơn của tôi<br>2. Bấm bộ lọc "Đã hủy" | Còn HT20261207314344; không hiện đơn chưa hủy | [UI-KH07-01](cases/UI-test-cases.md#ui-kh07-01) |
| [UI-KH08-01_20261207_chi-tiet-cho-xuat-ben.png](artifacts/RUN-20261207-01/UI-KH08-01_20261207_chi-tiet-cho-xuat-ben.png) | KH-08 Chi tiết đơn | Khách hàng | Mở chi tiết đơn WAITING_FOR_DISPATCH | Hiện "Chờ xuất bến"; không có chữ OTP | [UI-KH08-01](cases/UI-test-cases.md#ui-kh08-01) |
| [UI-KH08-02_20261207_huy-don.png](artifacts/RUN-20261207-01/UI-KH08-02_20261207_huy-don.png) | KH-08 Chi tiết đơn | Khách hàng | 1. Mở chi tiết đơn Chờ mang hàng ra bến<br>2. Bấm Hủy đơn, nhập lý do, xác nhận | Hiện "Đã hủy"; nút Hủy đơn đã ẩn | [UI-KH08-02](cases/UI-test-cases.md#ui-kh08-02) |
| [UI-KH09-01_20261207_thong-bao.png](artifacts/RUN-20261207-01/UI-KH09-01_20261207_thong-bao.png) | KH-09 Thông báo | Khách hàng | Mở trang Thông báo sau khi đơn được tiếp nhận, xếp chuyến, giao | Có thông báo tiếp nhận của HT20261207135193, có thông báo đã giao | [UI-KH09-01](cases/UI-test-cases.md#ui-kh09-01) |
| [UI-KH00-01_20261207_trang-chu-390px.png](artifacts/RUN-20261207-01/UI-KH00-01_20261207_trang-chu-390px.png) | KH-01 trên điện thoại | Không đăng nhập | Mở trang chủ ở khổ iPhone 12 (390 × 844) | Chiều rộng tràn 0px | [UI-KH00-01](cases/UI-test-cases.md#ui-kh00-01) |
| [UI-QT01-01_20261207_khach-bi-tu-choi.png](artifacts/RUN-20261207-01/UI-QT01-01_20261207_khach-bi-tu-choi.png) | QT-01 Đăng nhập | Khách hàng | Đăng nhập web quản trị bằng tài khoản khách | Vẫn ở trang đăng nhập; thông báo "" | [UI-QT01-01](cases/UI-test-cases.md#ui-qt01-01) |
| [UI-QT02-01_20261207_trang-chu-nhan-vien.png](artifacts/RUN-20261207-01/UI-QT02-01_20261207_trang-chu-nhan-vien.png) | QT-02 Trang chủ nhân viên | STAFF | Đăng nhập staff@example.com | Menu: Trang chủ, Vận hành, Quản lý đơn hàng, Chuyến xe | [UI-QT02-01](cases/UI-test-cases.md#ui-qt02-01) |
| [UI-QT02-02_20261207_dashboard-quan-ly.png](artifacts/RUN-20261207-01/UI-QT02-02_20261207_dashboard-quan-ly.png) | QT-02 Dashboard | MANAGER | Đăng nhập manager@example.com | 6 thẻ số liệu; menu có Sự cố, COD | [UI-QT02-02](cases/UI-test-cases.md#ui-qt02-02) |
| [UI-QT03-01_20261207_tim-don.png](artifacts/RUN-20261207-01/UI-QT03-01_20261207_tim-don.png) | QT-03 Quản lý đơn hàng | STAFF | Gõ mã vận đơn của đơn đã xếp chuyến vào ô tìm | 1 dòng; trạng thái "Chờ xuất bến" | [UI-QT03-01](cases/UI-test-cases.md#ui-qt03-01) |
| [UI-QT05-01_20261207_da-tiep-nhan.png](artifacts/RUN-20261207-01/UI-QT05-01_20261207_da-tiep-nhan.png) | QT-05 Tiếp nhận tại quầy | STAFF | 1. Tìm đơn Chờ mang hàng ra bến<br>2. Bấm Tiếp nhận, nhập 3,5 kg<br>3. Xác nhận | Dòng hiện "Đã tiếp nhận"; cước 109000 → 127000 (3,5 kg) | [UI-QT05-01](cases/UI-test-cases.md#ui-qt05-01) |
| [UI-QT05-01_20261207_hop-thoai-tiep-nhan.png](artifacts/RUN-20261207-01/UI-QT05-01_20261207_hop-thoai-tiep-nhan.png) | QT-05 Tiếp nhận tại quầy | STAFF | 1. Tìm đơn Chờ mang hàng ra bến<br>2. Bấm Tiếp nhận, nhập 3,5 kg<br>3. Xác nhận<br>*(Trước khi xác nhận)* | Trạng thái trước khi bấm xác nhận | [UI-QT05-01](cases/UI-test-cases.md#ui-qt05-01) |
| [UI-QT06-01_20261207_da-giao.png](artifacts/RUN-20261207-01/UI-QT06-01_20261207_da-giao.png) | QT-06 Trả hàng tại quầy | STAFF | 1. Tìm đơn Đã đến bến nhận, bấm Trả hàng<br>2. Bắt đầu trả hàng<br>3. Nhập tên người nhận, COD 400.000, Xác nhận đã trả hàng | 2 bước; không có chữ OTP; đơn DELIVERED | [UI-QT06-01](cases/UI-test-cases.md#ui-qt06-01) |
| [UI-QT06-01_20261207_hop-thoai-tra-hang.png](artifacts/RUN-20261207-01/UI-QT06-01_20261207_hop-thoai-tra-hang.png) | QT-06 Trả hàng tại quầy | STAFF | 1. Tìm đơn Đã đến bến nhận, bấm Trả hàng<br>2. Bắt đầu trả hàng<br>3. Nhập tên người nhận, COD 400.000, Xác nhận đã trả hàng<br>*(Bước 2, trước khi xác nhận)* | Trạng thái trước khi bấm xác nhận | [UI-QT06-01](cases/UI-test-cases.md#ui-qt06-01) |
| [UI-QT06-02_20261207_cod-sai.png](artifacts/RUN-20261207-01/UI-QT06-02_20261207_cod-sai.png) | QT-06 Trả hàng tại quầy | STAFF | Bắt đầu trả hàng, nhập COD 350.000 (đơn COD 400.000), xác nhận | Thông báo "Đã bắt đầu trả hàng Phải bằng 400.000 đ"; đơn OUT_FOR_DELIVERY | [UI-QT06-02](cases/UI-test-cases.md#ui-qt06-02) |
| [UI-QT10-01_20261207_chuyen-xe-nhan-vien.png](artifacts/RUN-20261207-01/UI-QT10-01_20261207_chuyen-xe-nhan-vien.png) | QT-10 Chuyến xe | STAFF | Đăng nhập nhân viên, mở Chuyến xe | Chỉ có nút mở phiếu kê (nhãn "Manifest") | [UI-QT10-01](cases/UI-test-cases.md#ui-qt10-01) |
| [UI-QT11-01_20261207_chuyen-xe-quan-ly.png](artifacts/RUN-20261207-01/UI-QT11-01_20261207_chuyen-xe-quan-ly.png) | QT-10, QT-11 Chuyến xe | MANAGER | Đăng nhập quản lý, mở Chuyến xe | Tạo chuyến, Bắt đầu xếp hàng, Xuất bến hiển thị | [UI-QT11-01](cases/UI-test-cases.md#ui-qt11-01) |
| [UI-QT12-01_20261207_xep-kien.png](artifacts/RUN-20261207-01/UI-QT12-01_20261207_xep-kien.png) | QT-12 Phiếu kê | STAFF | 1. Mở phiếu kê của chuyến Đang xếp hàng<br>2. Bấm Xếp lên xe ở kiện đầu | Tiến độ 7/12; có kiện "Đã xếp" | [UI-QT12-01](cases/UI-test-cases.md#ui-qt12-01) |
| [UI-QT12-02_20261207_nhan-manifest.png](artifacts/RUN-20261207-01/UI-QT12-02_20261207_nhan-manifest.png) | QT-10, QT-12 Phiếu kê | STAFF | Mở Chuyến xe, xem cột Thao tác | Nút ghi "Manifest" (tiếng Anh), khác wireframe | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02) |
| [UI-QT13-01_20261207_hop-thoai-bao-su-co.png](artifacts/RUN-20261207-01/UI-QT13-01_20261207_hop-thoai-bao-su-co.png) | QT-13 Sự cố | MANAGER | 1. Mở Sự cố, bấm Báo sự cố<br>2. Chọn loại Trễ chuyến, chọn chuyến, nhập mô tả<br>3. Bấm Báo sự cố<br>*(Hộp thoại đã điền)* | Trạng thái trước khi bấm xác nhận | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01) |
| [UI-QT13-01_20261207_su-co-moi.png](artifacts/RUN-20261207-01/UI-QT13-01_20261207_su-co-moi.png) | QT-13 Sự cố | MANAGER | 1. Mở Sự cố, bấm Báo sự cố<br>2. Chọn loại Trễ chuyến, chọn chuyến, nhập mô tả<br>3. Bấm Báo sự cố | Dòng đầu: 18:06:58 7/12/2026 Trễ chuyến Trung bình Mới báo HN-HCM-66798 — Xe den muon 2 gio do tac duong — Cập nhật xử lý | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01) |
| [UI-QT14-01_20261207_doi-soat-lech-thieu-ly-do.png](artifacts/RUN-20261207-01/UI-QT14-01_20261207_doi-soat-lech-thieu-ly-do.png) | QT-14 Tiền thu hộ COD | MANAGER | 1. Tab Đối soát theo chuyến, chọn chuyến có COD 400.000<br>2. Nhập số tiền đếm được 380.000, để trống ghi chú, bấm Đối soát | Lỗi "Số tiền lệch: ghi lý do"; 0 phiếu đối soát | [UI-QT14-01](cases/UI-test-cases.md#ui-qt14-01) |
| [UI-QT15-01_20261207_form-tai-xe.png](artifacts/RUN-20261207-01/UI-QT15-01_20261207_form-tai-xe.png) | QT-15 Danh mục – Tài xế | MANAGER | Mở Danh mục > Tài xế, bấm Thêm | Các ô: Họ tên tài xế, Điện thoại liên hệ, Số GPLX, Hạng GPLX, Xe mặc định, Trạng thái | [UI-QT15-01](cases/UI-test-cases.md#ui-qt15-01) |
| [UI-QT16-01_20261207_vai-tro-tao-tai-khoan.png](artifacts/RUN-20261207-01/UI-QT16-01_20261207_vai-tro-tao-tai-khoan.png) | QT-16 Tài khoản | MANAGER | Mở Quản lý tài khoản, bấm Tạo tài khoản, mở ô Vai trò | Lựa chọn: Khách hàng, Nhân viên bến, Quản lý, Quản trị; chọn được: Nhân viên bến | [UI-QT16-01](cases/UI-test-cases.md#ui-qt16-01) |

## Chỗ người xem có thể hiểu nhầm

| Ảnh | Hiện tượng | Giải thích |
|---|---|---|
| Các ảnh web quản trị | Góc trên còn thông báo "Đăng nhập thành công" | Script chụp ngay sau khi đăng nhập; thông báo tự tắt sau vài giây, không phải lỗi |
| `UI-QT06-01…hop-thoai-tra-hang` | Dòng "Phải đúng 400.000 đ" dưới ô COD | Là gợi ý cố định của ô nhập, không phải thông báo lỗi. Lỗi thật khi nhập sai xem ảnh `UI-QT06-02` |
| `UI-QT12-02…nhan-manifest` | Nút ghi "Manifest" | Lỗi giao diện đã ghi nhận: [BUG-UI-001](bug-log.md#bug-ui-001) |
| `UI-KH09-01…thong-bao` | Có nhiều thông báo của các đơn khác | Khách kiểm thử có nhiều đơn do script tạo cho các case khác trong cùng lượt |

---

# Minh chứng lượt RUN-20261209-01/02 (Ninh, 09/12/2026)

| Thư mục | Build | Nội dung |
|---|---|---|
| [`artifacts/RUN-20261209-01/`](artifacts/RUN-20261209-01/) | `develop` `4ff725e` (+ sửa BUG-UI-001) | Trước khi sửa lỗi điện thoại: 32 ảnh, `trk-ui-results.json`, `mobile-measure.json`. Dùng làm minh chứng cho BUG-UI-002 – 005 |
| [`artifacts/RUN-20261209-02/`](artifacts/RUN-20261209-02/) | `test/trk-ui-ninh` `6f88f83` | Sau khi sửa: 32 ảnh, `trk-ui-results.json`, `mobile-measure.json`, `api-trk-results.json` (5 case TRK cũ), `realtime-probe.txt` |

- Cách chụp: Playwright ([`scripts/trk-ui-cases.mjs`](scripts/trk-ui-cases.mjs)), không chỉnh sửa nội dung ảnh. Ảnh được thu nhỏ về tỉ lệ 1× và giảm bảng màu để nhẹ repo (mỗi thư mục ~1,7 MB).
- Tên file theo quy ước `<MÃ>_<YYYYMMDD>_<mo-ta>.png`. Ảnh điện thoại có hậu tố khổ màn hình: `-360px`, `-390px`, `-412px`.
- Danh sách ảnh và kết quả từng case: bảng lượt 09/12 trong [UI-test-cases.md](cases/UI-test-cases.md#lượt-run-20261209-0102--bổ-sung-của-ninh-09122026) và [mobile-ui-checklist.md](mobile-ui-checklist.md).

| Ảnh | Hiện tượng | Giải thích |
|---|---|---|
| `UI-KH00-xx…-360px/390px/412px` | Thanh menu dưới nằm giữa ảnh, đè lên nội dung | Ảnh chụp cả trang; thanh menu cố định ở đáy màn hình nên công cụ chụp vẽ nó tại vị trí màn hình đầu. Trên điện thoại thật không che nội dung |
| `UI-QT01-01_20261209_khach-vao-quan-tri` | Khách hàng thấy menu quản trị | Lỗi thật: [BUG-UI-002](bug-log.md#bug-ui-002) |
