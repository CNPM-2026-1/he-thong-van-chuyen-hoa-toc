# Mẫu test case giao diện (UI)

Dùng cho mọi case kiểm thử trên 2 web (`web-customer`, `web-admin`). Case API dùng [mẫu test case chung](test-case-template.md). Quy ước mã, trạng thái, tên minh chứng theo [test-conventions.md](../test-conventions.md). Người soạn mẫu: Ninh (phụ trách UI test).

Case UI khác case API ở 3 điểm: gắn với **một màn hình** trong [wireframe](../../ui/wireframes.md), ghi **khổ màn hình / thiết bị** khi chạy, và **bắt buộc có ảnh chụp** làm minh chứng.

## 1. Phần đầu file

```markdown
# Test case giao diện – <web khách hàng | web quản trị>

- Người phụ trách: <tên>
- Màn hình: KH-01 – KH-09 | QT-01 – QT-16 (theo docs/ui/wireframes.md)
- Build kiểm thử: <nhánh> <SHA>
- Trình duyệt / công cụ: <Chrome 1xx | Chromium (Playwright 1.63)>
- Khổ màn hình: Máy tính 1366 × 820; điện thoại 360 × 800, 390 × 844, 412 × 915
- Người xem lại: <tên>, ngày <dd/mm/yyyy>
```

## 2. Bảng test case

| Mã | Màn hình | User story | Vai trò | Khổ màn hình | Tên case | Điều kiện trước | Các bước | Kết quả mong đợi | Loại kiểm tra | Ưu tiên | Kết quả thực tế | Ảnh | Trạng thái | Mã lỗi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| UI-KHxx-01 | | US-xx | | 1366 × 820 | | | 1. | | Chức năng | Must | | | Not Run | |

Ý nghĩa các cột:

| Cột | Ghi gì | Ví dụ |
|---|---|---|
| Mã | `UI-<màn hình>-<NN>`; màn hình bỏ gạch (KH-08 → KH08). Case điện thoại chung dùng `UI-KH00-<NN>` | `UI-KH08-03`, `UI-KH00-06` |
| Màn hình | Mã + tên theo wireframe | KH-08 Chi tiết đơn |
| User story | Story mà màn hình phục vụ; `—` nếu là kiểm tra hiển thị chung | US-39 |
| Vai trò | Không đăng nhập, Khách hàng, STAFF, MANAGER, ADMIN | Khách hàng |
| Khổ màn hình | Kích thước khung nhìn khi chạy | 390 × 844 (cảm ứng) |
| Tên case | Vai trò + hành động + điều phải thấy | Trạng thái tự đổi khi quản lý thêm đơn vào phiếu kê |
| Điều kiện trước | Dữ liệu cần có (tạo qua API hoặc seed), tài khoản đăng nhập | Đơn đã tiếp nhận của khách mới |
| Các bước | Mỗi bước 1 thao tác người dùng thấy được: mở trang, bấm nút (ghi đúng nhãn nút), gõ ô (ghi đúng nhãn ô) | 1. Mở Đơn của tôi<br>2. Bấm vào đơn |
| Kết quả mong đợi | Điều **nhìn thấy** trên màn hình: chữ, nhãn trạng thái, thông báo, nút hiện/ẩn, số liệu. Ghi đúng chữ tiếng Việt cần hiện | Nhãn đổi sang "Chờ xuất bến" trong 5 giây, không tải lại trang |
| Loại kiểm tra | Một trong: Chức năng, Hiển thị, Nội dung chữ, Phân quyền giao diện, Realtime, Điện thoại, Khả năng truy cập | Realtime |
| Ưu tiên | Must, Should, Could (theo backlog) | Must |
| Kết quả thực tế | Điền khi chạy: chữ thật thấy được, số đo | Trước "Đang vận chuyển" → sau "Đã đến bến nhận" |
| Ảnh | Link ảnh `<MÃ>_<YYYYMMDD>_<mo-ta>.png` trong `artifacts/<RUN>/` | `UI-KH08-04_20261209_sau-f5-van-realtime.png` |
| Trạng thái | Not Run, Pass, Fail, Blocked, N/A | Pass |
| Mã lỗi | `BUG-UI-<NNN>` (lỗi giao diện) hoặc `BUG-<MODULE>-<NNN>` nếu gốc ở backend | BUG-UI-003 |

## 3. Danh mục kiểm tra cho mỗi màn hình

Khi soạn case cho một màn hình, đi qua danh mục này để không sót. Không cần mỗi dòng một case; gộp vào case gần nhất hoặc vào [checklist điện thoại](../mobile-ui-checklist.md).

| Nhóm | Kiểm tra |
|---|---|
| Nội dung chữ | Toàn bộ chữ tiếng Việt có dấu, đúng thuật ngữ thống nhất (Phiếu kê, Mã vận đơn, Bến gửi/Bến nhận, Thu hộ COD); không lộ mã kỹ thuật (`LOADED`, `NOT_FOUND`, "manifest") |
| Nhãn trạng thái | Đúng bảng nhãn ở [wireframes.md](../../ui/wireframes.md) cho từng web; màu thẻ nhất quán |
| Form | Nhãn ô, ô bắt buộc có dấu \*, báo lỗi ngay dưới ô, không gửi request khi còn lỗi, nút bị khóa khi đang gửi |
| Trạng thái rỗng / đang tải / lỗi | Có chữ hướng dẫn khi danh sách trống; có khung chờ khi tải; lỗi mạng hiện thông báo dễ hiểu, không trắng trang |
| Phân quyền | Menu, nút chỉ hiện đúng vai trò; vào thẳng đường dẫn không đúng quyền thì bị chặn |
| Realtime | Trang tự cập nhật khi có thay đổi, cả sau khi tải lại trang (F5) |
| Điện thoại (web khách) | Không cuộn ngang; menu dưới hiện; chữ ≥ 12 px; ô nhập ≥ 16 px; vùng bấm ≥ 32 px; mã vận đơn không ngắt dòng |
| Bàn phím, truy cập | Tab đi đúng thứ tự, Enter gửi form, ảnh/biểu tượng có nhãn |

## 4. Ví dụ đã điền (kết quả thật, lượt RUN-20261209-02)

| Mã | Màn hình | User story | Vai trò | Khổ màn hình | Tên case | Điều kiện trước | Các bước | Kết quả mong đợi | Loại kiểm tra | Ưu tiên | Kết quả thực tế | Ảnh | Trạng thái | Mã lỗi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| UI-KH08-03 | KH-08 Chi tiết đơn | US-39 | Khách hàng | 1366 × 820 | Trạng thái tự đổi sang "Chờ xuất bến" khi quản lý thêm đơn vào phiếu kê | Đơn đã tiếp nhận của khách mới; có chuyến cùng tuyến | 1. Khách mở chi tiết đơn<br>2. Quản lý thêm đơn vào phiếu kê<br>3. Chờ 5 giây, không tải lại | Nhãn đổi "Chờ xuất bến"; hiện "Trạng thái đơn vừa được cập nhật" | Realtime | Must | Tự đổi sang "Chờ xuất bến"; có thông báo cập nhật | [ảnh](../artifacts/RUN-20261209-02/UI-KH08-03_20261209_realtime-cho-xuat-ben.png) | Pass | |
| UI-KH00-06 | KH-05, KH-06 Gửi hàng | — | Khách hàng | 360, 390, 412 px (cảm ứng) | Form Gửi hàng hiển thị đúng trên điện thoại | Đã đăng nhập | Mở `/#/dat-hang` ở 3 khổ, đo bằng script, chụp cả trang | Các tiêu chí điện thoại ở mục 3 | Điện thoại | Must | RUN-01: 13 ô nhập chữ 15 px (iOS sẽ phóng to) → RUN-02: đạt hết | [360](../artifacts/RUN-20261209-02/UI-KH00-06_20261209_gui-hang-360px.png) | Pass (RUN-01: Fail) | BUG-UI-003 |

## 5. Mẫu trống

```markdown
### KH-xx <tên màn hình>

| Mã | Màn hình | User story | Vai trò | Khổ màn hình | Tên case | Điều kiện trước | Các bước | Kết quả mong đợi | Loại kiểm tra | Ưu tiên | Kết quả thực tế | Ảnh | Trạng thái | Mã lỗi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| UI-KHxx-01 | | | | 1366 × 820 | | | 1. | | Chức năng | Must | | | Not Run | |
| UI-KHxx-02 | | | | 390 × 844 | | | 1. | | Điện thoại | Must | | | Not Run | |
```

## 6. Tổng hợp cuối lượt

```markdown
## Tổng hợp – RUN-<YYYYMMDD>-<NN>, build <SHA>

| Loại kiểm tra | Tổng | Pass | Fail | Blocked | Not Run | N/A |
|---|---|---|---|---|---|---|
| Chức năng | | | | | | |
| Điện thoại | | | | | | |
| **Tổng** | | | | | | |

Lỗi đã báo: BUG-UI-xxx, ...
```
