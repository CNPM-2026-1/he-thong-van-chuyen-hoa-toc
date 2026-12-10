# Checklist kiểm tra giao diện trên điện thoại – web khách hàng

Người phụ trách: Ninh (UI test). Áp dụng cho `web-customer` (khách dùng trên điện thoại, nhóm đã bỏ app mobile, xem [Product Vision](../product/product-vision.md#6-phạm-vi)). `web-admin` dùng ở quầy trên máy tính, không nằm trong checklist này.

Case tương ứng: `UI-KH00-01` (07/12) và `UI-KH00-02` … `UI-KH00-09` (09/12) trong [UI-test-cases.md](cases/UI-test-cases.md#hiển-thị-web-khách-trên-điện-thoại). Mẫu case: [ui-test-case-template.md](templates/ui-test-case-template.md).

## 1. Thiết bị / khổ màn hình

| Mã khổ | Thiết bị đại diện | Khung nhìn (CSS px) | Ghi chú |
|---|---|---|---|
| 360 | Android phổ thông (Samsung A, Redmi) | 360 × 800 | Khổ hẹp nhất cần hỗ trợ |
| 390 | iPhone 12/13/14 | 390 × 844 | Safari: ô nhập < 16 px sẽ tự phóng to |
| 412 | Pixel 7, Android lớn | 412 × 915 | |

Cách chạy: Playwright Chromium bật `isMobile`, `hasTouch`, tỉ lệ điểm ảnh 2 ([`scripts/trk-ui-cases.mjs`](scripts/trk-ui-cases.mjs)). Khi kiểm tay: Chrome DevTools → Toggle device toolbar (Ctrl+Shift+M) → chọn khổ ở trên.

## 2. Tiêu chí (mỗi màn hình × mỗi khổ)

| # | Tiêu chí | Cách đo | Đạt khi |
|---|---|---|---|
| M1 | Không cuộn ngang | `document.documentElement.scrollWidth - innerWidth` | = 0 |
| M2 | Không phần tử nào vượt mép màn hình | Duyệt phần tử hiển thị, `getBoundingClientRect()` (bỏ qua hình trang trí SVG, menu thả xuống) | 0 phần tử |
| M3 | Menu trên ẩn, thanh menu dưới hiện | `.nav` ẩn, `.bottomnav` hiện | Đúng |
| M4 | Chữ đủ lớn | Cỡ chữ của mọi đoạn chữ | ≥ 12 px |
| M5 | Ô nhập không làm iOS phóng to | Cỡ chữ `input`, `textarea`, ô chọn | ≥ 16 px |
| M6 | Vùng bấm đủ lớn cho ngón tay | Nút, liên kết trong trang, thanh menu dưới | Rộng và cao ≥ 32 px |
| M7 | Mã vận đơn không bị ngắt giữa dòng | Chiều cao `.code-badge` so với 1 dòng | 1 dòng |
| M8 | Thanh menu dưới không che nội dung cuối trang | Xem ảnh, cuộn xuống cuối | Thấy hết nút cuối (đệm dưới 76 px) |
| M9 | Form dễ nhập | Xem ảnh | Ô chọn không bị cắt chữ quan trọng; các cặp ô xếp 1 cột khi hẹp |

## 3. Kết quả

Ký hiệu: ✓ đạt; ✗ không đạt (kèm số phần tử). M8, M9 kiểm bằng mắt trên ảnh.

### RUN-20261209-01 – trước khi sửa (`develop` `4ff725e`)

| Màn hình | Case | 360 | 390 | 412 | Lỗi |
|---|---|---|---|---|---|
| KH-01 Trang chủ | UI-KH00-02 | ✗ M5 (4 ô 15 px) | ✗ M5 (4) | ✗ M5 (4) | BUG-UI-003 |
| KH-02 Tra cứu | UI-KH00-03 | ✗ M7 | ✓ | ✓ | BUG-UI-004 |
| KH-03 Đăng nhập | UI-KH00-04 | ✗ M6 (liên kết "Đăng ký" 60 × 19) | ✗ M6 | ✗ M6 | BUG-UI-005 |
| KH-04 Đăng ký | UI-KH00-05 | ✗ M6 (liên kết "Đăng nhập" 80 × 19) | ✗ M6 | ✗ M6 | BUG-UI-005 |
| KH-05, 06 Gửi hàng | UI-KH00-06 | ✗ M5 (13 ô), M9 (ô "Chọn bến" bị cắt chữ) | ✗ M5 (13) | ✗ M5 (13) | BUG-UI-003, BUG-UI-004 |
| KH-07 Đơn của tôi | UI-KH00-07 | ✗ M5 (1 ô tìm kiếm) | ✗ M5 (1) | ✗ M5 (1) | BUG-UI-003 |
| KH-08 Chi tiết đơn | UI-KH00-08 | ✗ M7 | ✓ | ✓ | BUG-UI-004 |
| KH-09 Thông báo | UI-KH00-09 | ✓ | ✓ | ✓ | |

M1, M2, M3, M4 đạt ở mọi màn hình, mọi khổ.

### RUN-20261209-02 – sau khi sửa (nhánh `test/trk-ui-ninh` `6f88f83`)

| Màn hình | Case | 360 | 390 | 412 | Ảnh |
|---|---|---|---|---|---|
| KH-01 Trang chủ | UI-KH00-02 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-02_20261209_trang-chu-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-02_20261209_trang-chu-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-02_20261209_trang-chu-412px.png) |
| KH-02 Tra cứu | UI-KH00-03 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-03_20261209_tra-cuu-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-03_20261209_tra-cuu-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-03_20261209_tra-cuu-412px.png) |
| KH-03 Đăng nhập | UI-KH00-04 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-04_20261209_dang-nhap-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-04_20261209_dang-nhap-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-04_20261209_dang-nhap-412px.png) |
| KH-04 Đăng ký | UI-KH00-05 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-05_20261209_dang-ky-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-05_20261209_dang-ky-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-05_20261209_dang-ky-412px.png) |
| KH-05, 06 Gửi hàng | UI-KH00-06 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-06_20261209_gui-hang-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-06_20261209_gui-hang-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-06_20261209_gui-hang-412px.png) |
| KH-07 Đơn của tôi | UI-KH00-07 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-07_20261209_don-cua-toi-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-07_20261209_don-cua-toi-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-07_20261209_don-cua-toi-412px.png) |
| KH-08 Chi tiết đơn | UI-KH00-08 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-08_20261209_chi-tiet-don-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-08_20261209_chi-tiet-don-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-08_20261209_chi-tiet-don-412px.png) |
| KH-09 Thông báo | UI-KH00-09 | ✓ | ✓ | ✓ | [360](artifacts/RUN-20261209-02/UI-KH00-09_20261209_thong-bao-360px.png) · [390](artifacts/RUN-20261209-02/UI-KH00-09_20261209_thong-bao-390px.png) · [412](artifacts/RUN-20261209-02/UI-KH00-09_20261209_thong-bao-412px.png) |

Tổng: 8 màn hình × 3 khổ = 24 lần đo, **24/24 đạt** M1 – M7; M8, M9 đạt khi xem ảnh.

## 4. Giới hạn

- Đo trên Chromium giả lập điện thoại, chưa chạy trên máy thật. Lỗi phóng to ô nhập (M5) là hành vi của Safari iOS, kết luận dựa trên cỡ chữ đo được (< 16 px), chưa quan sát trực tiếp trên iPhone. Đề nghị trước buổi demo: mở web khách trên 1 iPhone và 1 Android thật trong cùng mạng LAN (`npm run dev -- --host`), đi lại 8 màn hình theo bảng trên.
- Ảnh chụp cả trang nên thanh menu dưới (cố định) xuất hiện ở giữa ảnh; đó là cách công cụ chụp, không phải lỗi.
