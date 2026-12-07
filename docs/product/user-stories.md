# User Stories

Hệ thống quản lý đơn hàng vận chuyển hỏa tốc theo mô hình **bến → bến**: khách tạo đơn trên web, mang hàng ra bến gửi; nhà xe chở tới bến nhận; người nhận ra quầy bến nhận lấy hàng, nhân viên quầy xác nhận đã giao và thu tiền COD.

Mỗi story viết theo mẫu *"Là … tôi muốn … để …"*, kèm tiêu chí chấp nhận (AC) và API/màn hình hiện thực. Cột **Trạng thái** phản ánh nhánh `develop` sau Sprint 3. Mục tiêu và phạm vi xem [product-vision.md](product-vision.md); thứ tự ưu tiên và sprint xem [product-backlog.md](product-backlog.md).

Tác nhân:

| Mã | Tác nhân | Giao diện |
|---|---|---|
| KH | Khách hàng (`CUSTOMER`) | web-customer |
| NV | Nhân viên quầy (`STAFF`) | web-admin |
| QL | Quản lý nhà xe (`MANAGER`) | web-admin |
| AD | Quản trị hệ thống (`ADMIN`) | web-admin |

Các chức năng công khai (xem bến, tính cước, tra cứu theo mã vận đơn) không cần đăng nhập, ai cũng dùng được; trong bảng ghi là **người dùng bất kỳ**. Tài xế là dữ liệu danh mục do quản lý khai báo, không trực tiếp sử dụng hệ thống.

## Tổng quan

| Epic | Nội dung | Số story | Đã xong |
|---|---|---|---|
| E1 | Tài khoản và phân quyền | 6 | 6 |
| E2 | Danh mục vận hành | 5 | 5 |
| E3 | Đặt đơn và tính cước | 6 | 6 |
| E4 | Tiếp nhận tại bến gửi | 3 | 3 |
| E5 | Chuyến xe và phiếu kê | 6 | 6 |
| E6 | Trả hàng tại bến nhận | 5 | 5 |
| E7 | Tiền thu hộ (COD) | 2 | 2 |
| E8 | Sự cố | 3 | 3 |
| E9 | Theo dõi, thông báo | 3 | 3 |
| E10 | Báo cáo thống kê | 2 | 2 |
| E11 | Đề xuất cho phiên bản sau | 3 | 0 |
| | **Tổng** | **44** | **41** |

Ba story US-28, US-41, US-44 đã loại khỏi phạm vi ở Sprint 3, xem mục [Story đã loại khỏi phạm vi](#story-đã-loại-khỏi-phạm-vi). Mã story giữ nguyên, không đánh số lại, để ma trận truy vết và test case không bị lệch.

## E1. Tài khoản và phân quyền

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-01 | Là **KH**, tôi muốn tự đăng ký tài khoản bằng số điện thoại để đặt đơn trực tuyến. | Số điện thoại và email không trùng; mật khẩu được băm; tài khoản mới có vai trò `CUSTOMER`. | `POST /auth/register`; trang Đăng ký | Xong |
| US-02 | Là **người dùng có tài khoản**, tôi muốn đăng nhập bằng số điện thoại hoặc email để dùng chức năng theo vai trò. | Sai mật khẩu trả 401; tài khoản bị khóa không đăng nhập được; trả access token và refresh token. | `POST /auth/login`; trang Đăng nhập (2 web) | Xong |
| US-03 | Là **người dùng có tài khoản**, tôi muốn phiên đăng nhập tự gia hạn để không bị đăng xuất giữa chừng. | Access token hết hạn thì client tự gọi refresh; refresh token dùng một lần, bị thu hồi khi đăng xuất. | `POST /auth/refresh`, `POST /auth/logout`; interceptor axios | Xong |
| US-04 | Là **AD/QL**, tôi muốn tạo tài khoản nhân viên, quản lý để giao việc. | Chọn vai trò `STAFF`, `MANAGER`, `ADMIN`; quản lý chỉ quản lý được `STAFF` và `CUSTOMER`. | `POST /users`; trang Tài khoản | Xong |
| US-05 | Là **AD/QL**, tôi muốn khóa / mở khóa tài khoản để chặn người nghỉ việc. | Khóa thì thu hồi toàn bộ refresh token; người bị khóa không đăng nhập lại được. | `PATCH /users/:id/status` | Xong |
| US-06 | Là **người dùng có tài khoản**, tôi chỉ thấy menu và dữ liệu đúng vai trò của mình. | Kiểm tra quyền ở backend (RolesGuard), không chỉ ẩn nút; truy cập sai quyền trả 403. | Guard toàn cục; menu theo vai trò | Xong |

## E2. Danh mục vận hành

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-07 | Là **QL**, tôi muốn quản lý danh sách bến (thêm, sửa, ngừng hoạt động). | Mã bến duy nhất; xóa là xóa mềm; người dùng bất kỳ xem được danh sách bến không cần đăng nhập. | `/stations`; trang Bến | Xong |
| US-08 | Là **QL**, tôi muốn khai báo tuyến giữa hai bến kèm quãng đường, thời gian dự kiến. | Bến đi khác bến đến; mã tuyến duy nhất. | `/routes`; trang Tuyến | Xong |
| US-09 | Là **QL**, tôi muốn quản lý xe (biển số, loại, tải trọng, tình trạng). | Biển số duy nhất; xe bảo dưỡng không gán vào chuyến. | `/vehicles`; trang Xe | Xong |
| US-10 | Là **QL**, tôi muốn quản lý danh sách tài xế (họ tên, số điện thoại, bằng lái) để phân công khi lập chuyến. | Số bằng lái duy nhất; tài xế ngừng hoạt động không gán vào chuyến; tài xế không cần tài khoản đăng nhập. | `/drivers`; trang Tài xế | Xong |
| US-11 | Là **QL**, tôi muốn đặt bảng giá theo tuyến có thời gian hiệu lực. | Gồm phí cơ bản, giá mỗi kg, hệ số hỏa tốc, phí COD; hệ thống dùng bảng giá đang hiệu lực. | `/price-rules`; trang Bảng giá | Xong |

## E3. Đặt đơn và tính cước

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-12 | Là **người dùng bất kỳ**, tôi muốn tính thử cước giữa hai bến trước khi đăng ký. | Không cần đăng nhập; hiện từng khoản: phí cơ bản, phí cân nặng, phụ phí hỏa tốc, phí COD, tổng. | `POST /pricing/quotes`; trang chủ | Xong |
| US-13 | Là **KH**, tôi muốn tạo đơn: chọn bến gửi, bến nhận, người nhận, số kiện, cân nặng, mức dịch vụ, tiền thu hộ. | Phải có tuyến giữa hai bến và bảng giá hiệu lực, nếu không báo lỗi rõ ràng; đơn mới ở trạng thái *Chờ mang hàng ra bến*. | `POST /orders`; trang Tạo đơn | Xong |
| US-14 | Là **KH**, tôi muốn thấy cước ngay khi nhập để quyết định gửi Tiêu chuẩn hay Hỏa tốc. | Cước cập nhật khi đổi cân nặng, dịch vụ, COD. | Trang Tạo đơn (gọi báo giá) | Xong |
| US-15 | Là **KH**, tôi muốn nhận mã vận đơn sau khi tạo đơn để gửi cho người nhận. | Mã vận đơn duy nhất; hệ thống tự sinh mã kiện cho từng kiện. | `POST /orders` | Xong |
| US-16 | Là **KH**, tôi muốn xem danh sách đơn của mình, lọc theo trạng thái. | Chỉ thấy đơn của mình; có phân trang. | `GET /orders`; trang Đơn của tôi | Xong |
| US-17 | Là **KH**, tôi muốn hủy đơn khi chưa mang hàng ra bến. | Chỉ hủy được ở *Chờ mang hàng ra bến*; sau khi bến nhận hàng trả 409. QL hủy được tới khi đơn chưa lên phiếu kê. | `POST /orders/:id/cancel` | Xong |

## E4. Tiếp nhận tại bến gửi

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-18 | Là **NV**, tôi muốn tìm đơn theo mã vận đơn khi khách mang hàng tới quầy. | Lọc theo mã vận đơn, số điện thoại, trạng thái. | `GET /orders`; trang Đơn hàng | Xong |
| US-19 | Là **NV**, tôi muốn cân lại hàng và xác nhận đã nhận hàng để cước đúng thực tế. | Chỉ nhận tại đúng bến gửi của đơn (sai bến trả 422); cước được tính lại theo cân thực tế; đơn sang *Bến gửi đã nhận hàng*. | `POST /orders/:id/receipt`; nút Tiếp nhận | Xong |
| US-20 | Là **NV**, tôi muốn thao tác lặp (bấm hai lần, mạng chập chờn) không tạo dữ liệu trùng. | Mọi thao tác ghi quan trọng nhận `Idempotency-Key`; gửi lại cùng khóa trả cùng kết quả. | `IdempotencyService` | Xong |

## E5. Chuyến xe và phiếu kê

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-21 | Là **QL**, tôi muốn lập chuyến xe: chọn tuyến, xe, tài xế, giờ xuất bến. | Xe và tài xế không bị trùng lịch; chuyến mới ở trạng thái *Đã lên kế hoạch*. | `POST /trips`; trang Chuyến xe | Xong |
| US-22 | Là **QL**, tôi muốn gán đơn đã tiếp nhận vào phiếu kê của chuyến để lên kế hoạch chở. | Đơn phải cùng tuyến và đã được tiếp nhận; mỗi kiện thành một dòng phiếu kê ở trạng thái *Chờ xếp*; đơn sang *Chờ xuất bến*. | `POST /trips/:id/manifest/items`; ngăn Phiếu kê | Xong |
| US-23 | Là **NV**, tôi muốn đánh dấu từng kiện đã thực sự xếp lên xe để không bỏ sót kiện. | Chỉ xếp khi chuyến đang lên kế hoạch / nhận hàng; hiển thị tiến độ đã xếp / tổng kiện; kiện không tìm thấy thì đánh dấu thiếu (US-26); chuyến chỉ xuất bến khi mọi kiện đã xếp (US-24). | `PATCH /manifest/items/:id` | Xong |
| US-24 | Là **QL**, tôi muốn điều phối và xác nhận trạng thái chuyến (nhận hàng → xuất bến → đang chạy → đã đến → hoàn tất). | Chỉ QL/AD đổi được trạng thái chuyến; không cho xuất bến khi còn kiện chưa xếp (409); khi xe chạy, mọi đơn trên xe sang *Đang vận chuyển*. | `PATCH /trips/:id/status`; nút Xuất bến, Bắt đầu chạy… | Xong |
| US-25 | Là **NV bến nhận**, tôi muốn dỡ và đối chiếu từng kiện khi xe đến. | Chỉ dỡ khi chuyến *Đã đến*; dỡ đủ kiện thì đơn sang *Đã đến bến nhận*. | `PATCH /manifest/items/:id` | Xong |
| US-26 | Là **NV**, tôi muốn đánh dấu kiện thiếu hoặc hư hỏng khi xếp/dỡ. | Tự tạo sự cố, đơn sang *Tạm giữ*, báo cho quản lý. | `PATCH /manifest/items/:id` (MISSING / DAMAGED) | Xong |

## E6. Trả hàng tại bến nhận

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-27 | Là **NV bến nhận**, tôi muốn bắt đầu trả hàng khi người nhận tới quầy. | Đơn phải *Đã đến bến nhận* và nằm trên chuyến đã đến; khách hàng không được làm (403). | `POST /orders/:id/delivery/start`; hộp thoại Trả hàng | Xong |
| US-29 | Là **NV**, tôi muốn xác nhận đã giao và nhập số tiền COD đã thu để hoàn tất đơn. | Đơn phải *Đang trả hàng*; COD nhập khác COD của đơn trả 409; đúng thì đơn *Đã giao*, ghi giao dịch COD. | `POST /orders/:id/delivery/confirm` | Xong |
| US-30 | Là **NV**, tôi muốn ghi nhận trả hàng không thành (người nhận không tới, từ chối…). | Chọn lý do; đơn sang *Chưa trả được hàng*. | `POST /orders/:id/delivery/failed` | Xong |
| US-31 | Là **QL**, tôi muốn cho trả lại lần nữa khi người nhận hẹn tới sau. | Chỉ áp dụng cho đơn *Chưa trả được hàng*; đơn quay về *Đang trả hàng*. | `POST /orders/:id/delivery/retry`; hộp thoại Xử lý tiếp | Xong |
| US-32 | Là **QL**, tôi muốn quyết định hoàn hàng về bến gửi và xác nhận khi hoàn xong. | *Chưa trả được* → *Đang hoàn hàng* → *Đã hoàn về bến gửi*; mỗi bước ghi lịch sử. | `POST /orders/:id/return`, `/return/complete` | Xong |

## E7. Tiền thu hộ (COD)

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-33 | Là **QL**, tôi muốn xem các giao dịch COD đã thu theo chuyến. | Lọc theo chuyến, trạng thái. | `GET /cod/transactions`; trang COD | Xong |
| US-34 | Là **QL**, tôi muốn đối soát tiền COD của một chuyến. | So số tiền đếm được với tổng dự kiến; lệch thì đánh dấu *Chờ xem xét*. | `POST /cod/reconciliations`; trang COD | Xong |

## E8. Sự cố

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-35 | Là **QL**, tôi muốn báo sự cố (trễ, tai nạn, hỏng xe, hỏng/mất kiện) cho chuyến hoặc đơn. | Đơn liên quan phải thuộc phiếu kê của chuyến; đơn sang *Tạm giữ*, lưu trạng thái trước đó. | `POST /incidents`; trang Sự cố | Xong |
| US-36 | Là **QL**, tôi muốn cập nhật cách xử lý và đóng sự cố. | Khi sự cố cuối cùng của đơn được giải quyết, đơn trở về trạng thái trước đó. | `PATCH /incidents/:id`; trang Sự cố | Xong |
| US-37 | Là **QL**, tôi muốn nhận thông báo ngay khi có sự cố. | Gửi thông báo cho mọi quản lý; hiển thị realtime. | `NotificationsService.notifyManagers` | Xong |

## E9. Theo dõi và thông báo

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-38 | Là **người dùng bất kỳ**, tôi muốn tra cứu đơn bằng mã vận đơn mà không cần đăng nhập. | Hiện trạng thái, dòng thời gian, bến; tên người nhận được che, không lộ số điện thoại, địa chỉ. | `GET /public/tracking/:code`; trang Tra cứu | Xong |
| US-39 | Là **KH**, tôi muốn xem chi tiết đơn và dòng thời gian cập nhật tức thì. | Trạng thái tự đổi không cần tải lại trang (Socket.IO). | `GET /orders/:id/tracking`; trang Chi tiết đơn | Xong |
| US-40 | Là **KH**, tôi muốn nhận thông báo khi đơn có mốc quan trọng. | Có thông báo khi bến gửi nhận hàng, đơn bị hủy, bắt đầu trả hàng, đã giao, trả không thành, cho trả lại, hoàn hàng; chặng vận chuyển cập nhật qua realtime trên trang chi tiết. Danh sách thông báo, đánh dấu đã đọc, số chưa đọc trên menu. | `/notifications`; trang Thông báo | Xong |

## E10. Báo cáo thống kê

| Mã | User story | Tiêu chí chấp nhận | Hiện thực | Trạng thái |
|---|---|---|---|---|
| US-42 | Là **QL**, tôi muốn xem tổng quan: tổng đơn, đơn đang vận chuyển, đã giao, đã hoàn, đang hoàn, tổng COD, sự cố đang mở. | Số liệu lấy từ CSDL thật, lọc theo khoảng thời gian (from/to). | `GET /statistics/overview`; Dashboard | Xong |
| US-43 | Là **QL**, tôi muốn xem thống kê đơn và COD trong một khoảng thời gian. | Số đơn theo trạng thái và theo mức dịch vụ; tiền COD đã thu, đã đối soát, chưa đối soát. | `GET /statistics/orders`, `/statistics/cod` | Xong |

## E11. Đề xuất cho phiên bản sau (chưa làm)

| Mã | User story | Ghi chú |
|---|---|---|
| US-45 | Là **NV**, tôi muốn quét QR trên tem kiện thay vì bấm tay. | Mỗi kiện đã có `qrCode`, cần thêm in tem và quét bằng camera. |
| US-46 | Là **QL**, tôi muốn giới hạn nhân viên chỉ thao tác tại bến được phân công. | Cần thêm bảng phân công nhân viên – bến. |
| US-47 | Là **KH**, tôi muốn thanh toán cước trực tuyến. | Hiện thu cước tại quầy. |

## Story đã loại khỏi phạm vi

Các story dưới đây đã làm ở Sprint 2 hoặc từng được đề xuất, sau đó loại khỏi phạm vi khi chốt Product Vision ở Sprint 3.

| Mã | User story | Lý do loại | Backlog |
|---|---|---|---|
| US-28 | Là **NV**, tôi muốn gửi mã OTP tới số điện thoại người nhận để xác minh đúng người. | Bỏ bước xác nhận người nhận bằng OTP; nhân viên quầy xác nhận đã giao (US-29). | PB-34 |
| US-41 | Là **người nhận**, tôi muốn nhận OTP qua SMS khi ra quầy lấy hàng. | Không còn OTP nên không gửi SMS. | PB-34 |
| US-44 | Là **tài xế**, tôi muốn có giao diện riêng xem chuyến được giao và phiếu kê. | Tài xế không còn là người dùng hệ thống; quản lý điều phối chuyến (US-24). | PB-27, PB-35 |

GPS theo dõi vị trí xe và ứng dụng mobile đã được nhóm quyết định bỏ khỏi phạm vi.
