# Product Vision

## 1. Bối cảnh và vấn đề

Nhiều nhà xe khách liên tỉnh nhận chở hàng gửi kèm theo chuyến (giấy tờ, linh kiện, hàng cần gấp trong ngày). Cách làm phổ biến hiện nay:

- Nhân viên quầy ghi phiếu giấy hoặc sổ tay; cước tính nhẩm theo cân nặng, mỗi người một kiểu.
- Người gửi muốn biết hàng đã đi tới đâu phải gọi điện cho quầy; quầy lại phải gọi tài xế.
- Ở bến nhận, việc trả hàng dựa vào lời khai tên và số điện thoại, dễ trả nhầm người.
- Tiền thu hộ (COD) ghi tay, cuối ngày đối chiếu thường lệch mà không biết lệch ở đơn nào.
- Khi kiện bị thiếu hoặc hỏng, không có ghi nhận ai phát hiện, lúc nào, xử lý ra sao.

Hệ quả: sai sót và thất thoát khó truy trách nhiệm, khách hàng thiếu thông tin, quản lý không có số liệu để điều hành.

## 2. Tuyên bố tầm nhìn

> **Dành cho** nhà xe nhận chở hàng hỏa tốc giữa các bến **và** khách hàng gửi hàng của họ,
> **những người cần** gửi – nhận hàng nhanh, đúng người, minh bạch về cước và tiền thu hộ,
> **Hệ thống quản lý đơn hàng vận chuyển hỏa tốc** là một **ứng dụng web**
> **giúp** số hóa toàn bộ vòng đời đơn hàng từ lúc đặt trên web, tiếp nhận tại bến gửi, xếp lên chuyến, tới lúc người nhận lấy hàng tại bến nhận.
> **Khác với** cách quản lý bằng sổ sách và điện thoại hiện nay,
> **sản phẩm của chúng tôi** tính cước tự động theo bảng giá, ghi lịch sử từng bước, thông báo tiến trình đơn cho khách theo thời gian thực và cho tra cứu mã vận đơn không cần đăng nhập.

## 3. Đối tượng sử dụng (tác nhân)

Hệ thống phân quyền theo 4 vai trò có tài khoản: `CUSTOMER`, `STAFF`, `MANAGER`, `ADMIN`.

| Tác nhân | Nhu cầu chính | Hệ thống đáp ứng |
|---|---|---|
| **Khách hàng** (`CUSTOMER`) | Đặt đơn nhanh; biết hàng đang ở đâu | Đặt đơn trên web, xem đơn của mình, theo dõi realtime, hủy đơn, thông báo |
| **Nhân viên quầy** (`STAFF`) | Tiếp nhận nhanh, cước đúng; trả hàng đúng người | Xác nhận đơn hàng, tìm đơn, cân lại và tính lại cước, xếp/dỡ kiện, trả hàng và thu COD |
| **Quản lý nhà xe** (`MANAGER`) | Điều phối chuyến; xử lý ngoại lệ; nắm số liệu | Lập chuyến và phiếu kê, xử lý trả không thành/hoàn hàng, sự cố, đối soát COD, dashboard |
| **Quản trị hệ thống** (`ADMIN`) | Quản lý tài khoản, phân quyền | Tạo/khóa tài khoản mọi vai trò, toàn quyền danh mục |

Tài xế là dữ liệu danh mục do quản lý khai báo để lập chuyến; trong phiên bản này tài xế không trực tiếp sử dụng hệ thống.

## 4. Mục tiêu sản phẩm

| # | Mục tiêu | Cách đo | Hiện trạng (bản demo trên `develop`) |
|---|---|---|---|
| G1 | Chạy trọn luồng bến → bến trên hệ thống | Một đơn đi đủ các bước: tạo đơn → tiếp nhận → phiếu kê → vận chuyển → trả hàng | Đạt (kiểm thử đầu-cuối 23 bước) |
| G2 | Cước minh bạch, nhất quán | Cước tính theo bảng giá đang hiệu lực, hiện chi tiết từng khoản; tính lại khi cân thực tế | Đạt |
| G3 | Truy vết được mọi thay đổi | 100% lần đổi trạng thái đơn có bản ghi lịch sử (ai, lúc nào, từ → đến) | Đạt |
| G4 | Khách tự theo dõi đơn | Trang chi tiết cập nhật không cần tải lại; tra cứu công khai che thông tin cá nhân | Đạt |
| G5 | Tiền thu hộ khớp | COD thu phải bằng COD của đơn; đối soát theo chuyến chỉ ra chênh lệch | Đạt ở backend; chưa có màn hình đối soát |
| G6 | Không phát sinh dữ liệu trùng khi thao tác lặp | Thao tác ghi quan trọng dùng Idempotency-Key | Đạt |

## 5. Tính năng chính

1. **Đặt đơn trực tuyến:** tính cước công khai, đăng ký/đăng nhập, tạo đơn, tự sinh mã vận đơn và mã kiện, hủy đơn khi chưa gửi.
2. **Tiếp nhận tại bến gửi:** tìm đơn, cân lại, tính lại cước, chặn tiếp nhận sai bến.
3. **Chuyến xe và phiếu kê:** lập chuyến chống trùng lịch xe, thêm đơn vào phiếu kê, xếp và dỡ từng kiện, ghi nhận kiện thiếu/hỏng.
4. **Trả hàng tại bến nhận:** xác nhận người nhận, thu COD, ghi nhận trả không thành, cho trả lại, hoàn hàng về bến gửi.
5. **Sự cố và COD:** báo sự cố, tạm giữ và khôi phục đơn, đối soát tiền thu hộ theo chuyến.
6. **Theo dõi và thông báo:** realtime qua Socket.IO, thông báo theo mốc, tra cứu công khai.
7. **Quản trị:** danh mục bến, tuyến, xe, tài xế, bảng giá; tài khoản và phân quyền; dashboard thống kê.

## 6. Phạm vi

**Trong phạm vi bản môn học**

- Mô hình **bến → bến**: khách mang hàng ra bến gửi, người nhận ra bến nhận lấy hàng.
- Hai ứng dụng web: web khách hàng và web quản trị cho nhân viên/quản lý/admin.
- Backend REST + realtime, CSDL PostgreSQL, chạy local bằng Docker.

**Ngoài phạm vi (quyết định của nhóm)**

| Hạng mục | Lý do |
|---|---|
| Theo dõi GPS vị trí xe | Không cần cho mô hình bến → bến; tốn công tích hợp thiết bị, không phù hợp quy mô môn học |
| Ứng dụng mobile | Web khách hàng đã tối ưu cho điện thoại; giảm số nền tảng phải bảo trì |
| Giao hàng tận nhà | Nhà xe chỉ giao tại quầy bến nhận |
| Thanh toán trực tuyến | Cước thu tại quầy; tích hợp cổng thanh toán cần nhiều quy trình phức tạp |

## 7. Giả định và ràng buộc

- Mỗi đơn đi một tuyến có sẵn giữa hai bến; tuyến phải có bảng giá đang hiệu lực.
- Mỗi kiện là một dòng trên phiếu kê; chuyến chỉ xuất bến khi mọi kiện đã xếp.
- Sản phẩm phục vụ demo môn học: chạy local, dữ liệu mẫu từ seed, chưa triển khai cho nhà xe thật.

## 8. Lộ trình

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| Sprint 1 (05–17/11/2026) | Thiết kế hệ thống, CSDL, UI; đăng nhập, tài khoản, danh mục; web quản trị danh mục | Hoàn thành |
| Sprint 2 (18/11–03/12/2026) | Đơn hàng, tính cước, chuyến xe, phiếu kê, COD, sự cố, thông báo, thống kê; web khách hàng | Hoàn thành |
| Hoàn thiện (04–17/12/2026) | Tài liệu kiểm thử, ma trận truy vết, màn hình sự cố và đối soát COD, video demo | Đang làm |

## 9. Người dùng và giao diện

> Bản nháp do Ninh (phụ trách UI test) soạn, Mạnh xem lại và chốt cùng phần Vision. Số liệu kiểm chứng lấy từ lượt kiểm thử RUN-20261209-02.

### 9.1. Chân dung người dùng

| Người dùng | Bối cảnh dùng | Thiết bị | Điều họ cần nhất ở giao diện | Màn hình chính |
|---|---|---|---|---|
| **Chị Lan – người gửi** (khách hàng, 30 – 45 tuổi, gửi linh kiện, giấy tờ cho đối tác ở tỉnh khác vài lần mỗi tháng) | Đặt đơn lúc rảnh, sau đó chờ tin hàng tới nơi | Điện thoại là chính, đôi khi máy tính văn phòng | Biết ngay cước bao nhiêu trước khi gửi; có mã vận đơn để gửi cho người nhận; không phải gọi điện hỏi hàng đã đi tới đâu | KH-01, KH-05, KH-07, KH-08, KH-09 |
| **Anh Tuấn – người nhận** (không cần tài khoản) | Nhận mã vận đơn qua tin nhắn, mở link xem hàng tới chưa rồi ra bến lấy | Điện thoại | Mở là thấy trạng thái, không phải đăng ký; biết hàng đang ở bến nào | KH-02 |
| **Nhân viên quầy bến** (`STAFF`) | Đứng quầy, khách xếp hàng; vừa cân hàng vừa thao tác | Máy tính để bàn ở quầy, màn hình 1366 px trở lên | Tìm đơn nhanh theo mã hoặc SĐT; mỗi việc (tiếp nhận, xếp xe, dỡ hàng, trả hàng) chỉ vài cú bấm; không nhập sai COD | QT-02, QT-03, QT-05, QT-06, QT-12 |
| **Quản lý nhà xe** (`MANAGER`) | Ngồi văn phòng bến, điều phối nhiều chuyến trong ngày | Máy tính | Nhìn tổng quan số liệu; lập chuyến, phiếu kê; xử lý ngoại lệ (trả không thành, sự cố, đối soát lệch) | QT-02 Dashboard, QT-10 – QT-14 |
| **Quản trị** (`ADMIN`) | Thỉnh thoảng, khi có nhân viên mới hoặc đổi bảng giá | Máy tính | Tạo/khóa tài khoản đúng vai trò; sửa danh mục | QT-15, QT-16 |

### 9.2. Hai giao diện cho hai nhóm người dùng

| | Web khách hàng (`web-customer`) | Web quản trị (`web-admin`) |
|---|---|---|
| Người dùng | Khách gửi, người nhận (không đăng nhập) | Nhân viên quầy, quản lý, quản trị |
| Ưu tiên thiết kế | Điện thoại trước (mobile-first), ít bước, chữ to, giải thích bằng lời thường | Máy tính, bảng dữ liệu dày, thao tác nhanh theo dòng |
| Bố cục | Thanh menu 4 mục (Trang chủ, Gửi hàng, Đơn của tôi, Thông báo); trên điện thoại chuyển xuống đáy màn hình | Menu trái theo vai trò; bảng + ngăn kéo bên phải + hộp thoại |
| Màu chủ đạo | Đỏ cam "hỏa tốc" `#d9381e` trên nền kem `#fff8f3` | Xanh Ant Design `#1677ff` trên nền xám nhạt |
| Thư viện | React 18 + Ant Design 5, phông Be Vietnam Pro | React 18 + Ant Design 5 |
| Nhãn trạng thái | Lời của khách ("Chờ mang hàng ra bến", "Đã đến bến nhận") | Lời nghiệp vụ ("Chờ gửi tại bến", "Chờ người nhận lấy") – bảng đối chiếu ở [wireframes.md](../ui/wireframes.md) |

### 9.3. Nguyên tắc giao diện

1. **Tiếng Việt toàn bộ, đúng thuật ngữ của nhà xe:** Phiếu kê, Mã vận đơn, Bến gửi/Bến nhận, Thu hộ (COD). Không để lộ mã kỹ thuật (`LOADED`, "manifest") ra màn hình.
2. **Mỗi trạng thái đơn chỉ hiện việc làm được tiếp:** dòng đơn ở QT-03 chỉ có nút hợp lệ với trạng thái hiện tại; nhân viên không thấy nút của quản lý.
3. **Cước minh bạch trước khi cam kết:** khung cước hiện từng khoản (cơ bản, cân nặng, phụ phí hỏa tốc, phí COD) và cập nhật ngay khi khách đổi thông tin.
4. **Tự cập nhật, không bắt người dùng tải lại:** chi tiết đơn và số thông báo chưa đọc cập nhật qua realtime; có thông báo nhỏ "Trạng thái đơn vừa được cập nhật".
5. **Chặn sai sót ngay tại chỗ:** báo lỗi dưới từng ô, không gửi khi còn lỗi; COD nhập phải đúng số tiền của đơn; đối soát lệch bắt buộc ghi lý do.
6. **Bảo vệ thông tin cá nhân:** tra cứu công khai che tên người nhận, không hiện số điện thoại, địa chỉ.
7. **Dùng tốt trên điện thoại phổ thông:** web khách không cuộn ngang ở khổ 360 px; chữ ≥ 12 px; ô nhập 16 px để iOS không tự phóng to; vùng bấm ≥ 32 px; mã vận đơn hiện trên một dòng.

### 9.4. Thiết bị hỗ trợ

| Web | Khổ màn hình đã kiểm | Trình duyệt mục tiêu |
|---|---|---|
| Web khách hàng | 360 × 800, 390 × 844, 412 × 915 (điện thoại); 1366 × 820 (máy tính) | Chrome Android, Safari iOS, Chrome/Edge máy tính |
| Web quản trị | 1366 × 820 trở lên | Chrome/Edge máy tính |

Không làm app mobile (xem [mục 6](#6-phạm-vi)); web khách thay thế app bằng giao diện tối ưu cho điện thoại.

### 9.5. Đo mức đạt về giao diện

| # | Mục tiêu giao diện | Cách đo | Kết quả (09/12/2026) |
|---|---|---|---|
| U1 | Khách đặt được đơn trên điện thoại không cần phóng to, cuộn ngang | 8 màn hình web khách × 3 khổ điện thoại, đo bằng script ([checklist điện thoại](../testing/mobile-ui-checklist.md)) | 24/24 lần đo đạt |
| U2 | Trạng thái đơn tự cập nhật | Case UI-KH08-03, UI-KH08-04 và `realtime-probe.mjs` cho 6 chặng | Đạt |
| U3 | Giao diện đúng wireframe, toàn tiếng Việt | [Test case UI](../testing/cases/UI-test-cases.md) theo từng màn hình | Đạt sau khi sửa BUG-UI-001 |
| U4 | Mỗi vai trò chỉ thấy đúng phần của mình | UI-QT01-01, UI-QT02-01, UI-QT10-01, UI-QT16-01 | Chưa đạt: khách vào được web quản trị ([BUG-UI-002](../testing/bug-log.md#bug-ui-002)) |

## 10. Tài liệu liên quan

- User story: [user-stories.md](user-stories.md)
- Product backlog: [product-backlog.md](product-backlog.md)
- Kiến trúc: [../architecture.md](../architecture.md)
- Sơ đồ: [../diagrams/](../diagrams/)
- CSDL: [../database-design/erd.md](../database-design/erd.md)
- Wireframe: [../ui/wireframes.md](../ui/wireframes.md)
- Kiểm thử giao diện: [../testing/cases/UI-test-cases.md](../testing/cases/UI-test-cases.md), [../testing/mobile-ui-checklist.md](../testing/mobile-ui-checklist.md)
