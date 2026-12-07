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

## 9. Tài liệu liên quan

- User story: [user-stories.md](user-stories.md)
- Product backlog: [product-backlog.md](product-backlog.md)
- Kiến trúc: [../architecture.md](../architecture.md)
- Sơ đồ: [../diagrams/](../diagrams/)
- CSDL: [../database-design/erd.md](../database-design/erd.md)
