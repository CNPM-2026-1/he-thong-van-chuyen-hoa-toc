# Wireframe và Prototype

Tài liệu mô tả giao diện hai ứng dụng web theo phạm vi trong [Product Vision](../product/product-vision.md): mô hình bến → bến, 4 vai trò có tài khoản, **không** xác nhận người nhận bằng OTP, tài xế chỉ là dữ liệu danh mục.

- **Prototype bấm thử:** [`prototype/index.html`](prototype/index.html). Mở bằng trình duyệt (bấm đúp vào file), không cần cài đặt hay chạy backend. Dữ liệu giả lập nằm trong trình duyệt: thao tác ở web quản trị làm đổi trạng thái đơn bên web khách hàng, nên chạy được trọn 3 luồng ở mục 5.
- **Mức độ trung thực:** wireframe trung bình. Bố cục, trường nhập, nút và luồng điều hướng giống ứng dụng thật; màu sắc, hình ảnh và số liệu chỉ để minh họa. Cước trong prototype tính theo công thức mẫu, không lấy từ bảng giá thật.
- **Quy ước mã màn hình:** `KH-xx` là web khách hàng (`web-customer`), `QT-xx` là web quản trị (`web-admin`). Trên prototype, mỗi màn hình có nhãn vàng ghi mã ở góc trên. Ma trận truy vết và test case giao diện dùng chung các mã này.

## 1. Thay đổi so với bản Figma cũ

Bản Figma cũ ([`../figma-ui-spec.md`](../figma-ui-spec.md)) thiết kế cho app mobile ở Sprint 1. Bản này thay thế bản cũ.

| Bản Figma cũ (Sprint 1) | Bản hiện tại | Lý do |
|---|---|---|
| App mobile, thanh tab dưới | Web khách hàng tối ưu điện thoại + web quản trị | Nhóm bỏ app mobile |
| Bản đồ GPS, vị trí xe | Dòng thời gian trạng thái, cập nhật realtime | Bỏ GPS |
| App tài xế: chuyến của tôi, quét xếp xe, giao hàng | Không có; tài xế là dữ liệu danh mục | Tài xế không dùng hệ thống |
| Màn nhập OTP (khách và tài xế) | Nhân viên quầy xác nhận đã giao và nhập COD | Bỏ OTP |
| Quét QR tem kiện | Bấm "Xếp lên xe" / "Dỡ xuống" từng kiện trên phiếu kê | QR để phiên bản sau |
| Chưa có | Sự cố (QT-13), COD và đối soát (QT-14) | Bổ sung ở Sprint 3 (PB-42, PB-43) |

## 2. Web khách hàng (`web-customer`)

Thanh điều hướng: **Trang chủ · Gửi hàng · Đơn của tôi · Thông báo** (trên điện thoại chuyển thành thanh dưới màn hình). Góc phải là nút Đăng nhập/Đăng ký, hoặc tên khách hàng kèm Đăng xuất. Màn hình đánh dấu 🔒 bắt đăng nhập; chưa đăng nhập thì chuyển sang KH-03.

| Mã | Màn hình | Người dùng | Thành phần chính | API | User story |
|---|---|---|---|---|---|
| KH-01 | Trang chủ | Người dùng bất kỳ | Ô tra cứu mã vận đơn; khung **Tính cước** (bến gửi, bến nhận, cân nặng, COD, dịch vụ → cước và từng khoản); 4 bước gửi hàng; danh sách bến | `GET /stations`, `GET /routes`, `POST /pricing/quotes` | US-07, 12 |
| KH-02 | Tra cứu đơn | Người dùng bất kỳ | Ô nhập mã; trạng thái, 5 bước hành trình, dòng thời gian; tên người nhận bị che, không hiện SĐT | `GET /public/tracking/:code` | US-38 |
| KH-03 | Đăng nhập | Khách hàng | SĐT hoặc email, mật khẩu; link sang Đăng ký | `POST /auth/login` | US-02 |
| KH-04 | Đăng ký | Khách hàng | Họ tên, SĐT, email (không bắt buộc), mật khẩu, nhập lại mật khẩu | `POST /auth/register` | US-01 |
| KH-05 🔒 | Gửi hàng | Khách hàng | Người gửi (điền sẵn), người nhận, hàng hóa (mô tả, số kiện, ghi chú); khung cước bên phải cập nhật khi đổi tuyến, cân nặng, COD, dịch vụ; nút **Tạo đơn** | `POST /pricing/quotes`, `POST /orders` | US-13, 14 |
| KH-06 🔒 | Tạo đơn thành công | Khách hàng | Mã vận đơn; địa chỉ bến gửi để mang hàng tới; nút Xem đơn, Tạo đơn khác | — | US-15 |
| KH-07 🔒 | Đơn của tôi | Khách hàng | Bộ lọc nhanh (Tất cả, Chờ gửi, Đang chuyển, Chờ lấy, Đã nhận, Đã hủy/hoàn); ô tìm kiếm; thẻ đơn: mã, trạng thái, tuyến, người nhận, cước | `GET /orders` | US-16 |
| KH-08 🔒 | Chi tiết đơn | Khách hàng | Mã, trạng thái; nhắc việc theo trạng thái (mang hàng ra bến / báo người nhận ra lấy); 5 bước hành trình, dòng thời gian; thông tin đơn; nút **Hủy đơn** khi đơn còn *Chờ mang hàng ra bến* | `GET /orders/:id`, `GET /orders/:id/tracking`, `POST /orders/:id/cancel`, Socket `order:status_changed` | US-17, 39 |
| KH-09 🔒 | Thông báo | Khách hàng | Danh sách thông báo, chấm đỏ chưa đọc, Đánh dấu đã đọc hết; bấm vào thì mở KH-08; số chưa đọc hiện trên menu | `GET /notifications`, `PATCH /notifications/:id/read`, Socket `notification:new` | US-40 |

5 bước hành trình hiển thị cho khách: **Tạo đơn → Bến gửi nhận hàng → Đang vận chuyển → Đến bến nhận → Người nhận lấy hàng** (hoặc *Đã hoàn về* nếu đơn bị hoàn).

## 3. Web quản trị (`web-admin`)

Bố cục: menu trái, thanh trên ghi tên người dùng, vai trò và nút Đăng xuất. Menu đổi theo vai trò:

| Nhóm menu | Màn hình | Nhân viên quầy | Quản lý | Admin |
|---|---|---|---|---|
| — | Trang chủ (QT-02) | Hướng dẫn công việc tại quầy | Dashboard | Dashboard |
| Vận hành | Quản lý đơn hàng (QT-03) | ✓ | ✓ | ✓ |
| Vận hành | Chuyến xe (QT-10) | ✓ (xem, xếp/dỡ kiện) | ✓ | ✓ |
| Vận hành | Sự cố (QT-13) | — | ✓ | ✓ |
| Vận hành | Tiền thu hộ COD (QT-14) | — | ✓ | ✓ |
| Danh mục | Bến, Tuyến, Xe, Tài xế, Bảng giá (QT-15) | — | ✓ | ✓ |
| Hệ thống | Tài khoản (QT-16) | — | ✓ (chỉ tạo/khóa nhân viên quầy, khách hàng) | ✓ |

Vào trang không có quyền thì hiện thông báo lỗi 403. Backend vẫn kiểm tra quyền, menu ẩn chỉ để tiện dùng.

### 3.1. Danh sách màn hình

| Mã | Màn hình | Thành phần chính | API | User story |
|---|---|---|---|---|
| QT-01 | Đăng nhập | SĐT hoặc email, mật khẩu; tài khoản khách hàng bị từ chối | `POST /auth/login` | US-02 |
| QT-02 | Trang chủ / Dashboard | **Nhân viên:** 4 thẻ hướng dẫn (nhận hàng, xếp xe, dỡ hàng, trả hàng). **Quản lý/Admin:** 6 thẻ số liệu (tổng đơn, đang vận chuyển, đã giao, đang hoàn/đã hoàn, sự cố đang mở, COD đã thu), chọn khoảng thời gian, biểu đồ đơn theo trạng thái và COD | `GET /statistics/overview`, `/statistics/orders`, `/statistics/cod` | US-42, 43 |
| QT-03 | Quản lý đơn hàng | Ô tìm (mã vận đơn, tên/SĐT người nhận), lọc trạng thái, Tải lại; bảng: mã, người nhận, tuyến, dịch vụ, kiện/kg, cước, COD, trạng thái, **thao tác theo trạng thái** (bảng 3.2) | `GET /orders` | US-18 |
| QT-04 | Chi tiết đơn (ngăn kéo bên phải) | Thông tin người gửi, người nhận, tuyến, hàng, cước, COD; lịch sử trạng thái (ai, lúc nào) | `GET /orders/:id`, `GET /orders/:id/tracking` | US-18 |
| QT-05 | Tiếp nhận tại quầy (hộp thoại) | Khối lượng khách khai; ô **khối lượng thực tế**; ghi chú; nút Xác nhận tiếp nhận | `POST /orders/:id/receipt` | US-19 |
| QT-06 | Trả hàng tại quầy (hộp thoại) | 2 bước: **Bắt đầu trả hàng** → **Xác nhận đã giao** (tên người nhận thực tế, số tiền COD đã thu). Link "Người nhận không nhận được hàng?" mở phần chọn lý do + ghi chú | `POST /orders/:id/delivery/start`, `/delivery/confirm`, `/delivery/failed` | US-27, 29, 30 |
| QT-07 | Xử lý tiếp (hộp thoại) | Cho trả lại (ghi chú); Hoàn hàng (lý do, bắt buộc); Xác nhận đã hoàn về (ghi chú xác nhận, bắt buộc) | `POST /orders/:id/delivery/retry`, `/return`, `/return/complete` | US-31, 32 |
| QT-08 | Hủy đơn (hộp thoại) | Lý do hủy (bắt buộc) | `POST /orders/:id/cancel` | US-17 |
| QT-10 | Chuyến xe | Ô tìm mã chuyến; bảng: mã, tuyến, xe, tài xế, giờ đi/đến, trạng thái; thao tác **Phiếu kê**, nút trạng thái kế tiếp, Hủy chuyến (chỉ quản lý) | `GET /trips`, `PATCH /trips/:id/status` | US-24 |
| QT-11 | Tạo chuyến (hộp thoại) | Tuyến, mã chuyến, xe (chỉ xe sẵn sàng), tài xế (chọn từ danh mục), giờ khởi hành, giờ đến dự kiến | `POST /trips` | US-21 |
| QT-12 | Phiếu kê (ngăn kéo bên phải) | Thông tin chuyến; **Thêm đơn vào phiếu kê** (chỉ đơn *Đã tiếp nhận* cùng tuyến, quản lý); bảng kiện: mã kiện, đơn, trạng thái; nút **Xếp lên xe**, **Dỡ xuống**, **Thất lạc**, **Hư hỏng**; tiến độ đã xếp / tổng kiện | `GET /trips/:id/manifest`, `POST /trips/:id/manifest/items`, `PATCH /manifest/items/:id` | US-22, 23, 25, 26 |
| QT-13 | Sự cố **(mới)** | Lọc trạng thái, loại, mức độ; bảng: mã, loại, mức độ, chuyến/đơn, mô tả, trạng thái; nút **Báo sự cố** (loại, mức độ, chuyến, đơn liên quan, mô tả) và **Cập nhật xử lý** (trạng thái, cách xử lý, với đơn: tiếp tục vận chuyển hoặc hoàn hàng) | `GET /incidents`, `POST /incidents`, `PATCH /incidents/:id` | US-35, 36, 37 |
| QT-14 | Tiền thu hộ COD **(mới)** | Tab **Giao dịch COD**: lọc chuyến, trạng thái; bảng mã GD, đơn, chuyến, số tiền, trạng thái. Tab **Đối soát theo chuyến**: chọn chuyến, tổng dự kiến, nhập số tiền đếm được, ghi chú → Khớp / Chờ xem xét; lịch sử đối soát | `GET /cod/transactions`, `GET /cod/reconciliations`, `POST /cod/reconciliations` | US-33, 34 |
| QT-15 | Danh mục | 5 tab: Bến, Tuyến, Xe, Tài xế, Bảng giá; bảng + Thêm / Sửa / Ngừng hoạt động. Tab Tài xế nhập họ tên, SĐT, số và hạng GPLX, xe mặc định; **không chọn tài khoản** | `/stations`, `/routes`, `/vehicles`, `/drivers`, `/price-rules` | US-07 – 11 |
| QT-16 | Tài khoản | Tìm, lọc vai trò; bảng: họ tên, email, SĐT, vai trò, trạng thái; Khóa/Mở khóa; **Tạo tài khoản** (họ tên, SĐT, email, mật khẩu ban đầu, vai trò `STAFF` / `MANAGER` / `ADMIN`) | `GET /users`, `POST /users`, `PATCH /users/:id/status` | US-04, 05 |

### 3.2. Thao tác trên dòng đơn hàng (QT-03)

| Trạng thái đơn | Nhân viên quầy | Quản lý / Admin |
|---|---|---|
| Chờ gửi tại bến | Tiếp nhận | Tiếp nhận, Hủy |
| Đã tiếp nhận | — | Hủy |
| Chờ người nhận lấy / Đang trả tại quầy | Trả hàng | Trả hàng |
| Trả hàng thất bại | — | Cho trả lại, Hoàn hàng |
| Đang hoàn | — | Đã hoàn về |
| Mọi trạng thái | Chi tiết | Chi tiết |

### 3.3. Nút trạng thái chuyến (QT-10, chỉ quản lý)

**Đã lên kế hoạch** →(Bắt đầu xếp hàng)→ **Đang xếp hàng** →(Xuất bến)→ **Đã xuất bến** →(Bắt đầu chạy)→ **Đang chạy** →(Xác nhận đến bến)→ **Đã đến bến** →(Hoàn thành chuyến)→ **Hoàn thành**.

Nút **Xuất bến** báo lỗi nếu còn kiện chưa *Đã xếp*. Khi bấm **Bắt đầu chạy**, mọi đơn trên xe sang *Đang vận chuyển*.

## 4. Sơ đồ điều hướng

```mermaid
flowchart LR
  subgraph KH[Web khách hàng]
    K1[KH-01 Trang chủ] --> K2[KH-02 Tra cứu]
    K1 --> K5[KH-05 Gửi hàng]
    K1 --> K3[KH-03 Đăng nhập] <--> K4[KH-04 Đăng ký]
    K5 --> K6[KH-06 Tạo đơn thành công] --> K8[KH-08 Chi tiết đơn]
    K7[KH-07 Đơn của tôi] --> K8
    K9[KH-09 Thông báo] --> K8
  end
  subgraph QT[Web quản trị]
    Q1[QT-01 Đăng nhập] --> Q2[QT-02 Trang chủ / Dashboard]
    Q2 --> Q3[QT-03 Đơn hàng]
    Q3 --> Q4[QT-04 Chi tiết] & Q5[QT-05 Tiếp nhận] & Q6[QT-06 Trả hàng] & Q7[QT-07 Xử lý tiếp] & Q8[QT-08 Hủy]
    Q2 --> Q10[QT-10 Chuyến xe]
    Q10 --> Q11[QT-11 Tạo chuyến] & Q12[QT-12 Phiếu kê]
    Q2 --> Q13[QT-13 Sự cố] & Q14[QT-14 COD] & Q15[QT-15 Danh mục] & Q16[QT-16 Tài khoản]
  end
```

## 5. Ba luồng bấm thử trên prototype

**Luồng 1 – Gửi hàng (khách hàng → nhân viên quầy)**

1. KH-01: tính thử cước giữa hai bến.
2. KH-05: điền người nhận, mô tả hàng, bấm **Tạo đơn** → KH-06 hiện mã vận đơn.
3. Chuyển sang web quản trị, chọn vai trò **Nhân viên quầy**. QT-03: dòng đơn vừa tạo, bấm **Tiếp nhận**, nhập khối lượng thực tế (QT-05).
4. Quay lại KH-07 → KH-08: đơn sang *Bến gửi đã nhận hàng*; KH-09 có thông báo mới.

**Luồng 2 – Vận chuyển (quản lý điều phối, nhân viên xếp/dỡ)**

1. Vai trò **Quản lý**, QT-10: mở **Phiếu kê** của chuyến `TRIP-GB-NN-001`.
2. QT-12: thêm đơn đã tiếp nhận; đơn sang *Chờ xuất bến*, mỗi kiện thành một dòng *Chờ xếp*.
3. Bấm **Xếp lên xe** từng kiện (nhân viên hoặc quản lý). Chuyến tự sang *Đang xếp hàng*.
4. Quản lý bấm lần lượt **Xuất bến → Bắt đầu chạy → Xác nhận đến bến**.
5. Mở lại phiếu kê, bấm **Dỡ xuống** từng kiện; dỡ đủ kiện thì đơn sang *Chờ người nhận lấy*.
6. Nhánh ngoại lệ: bấm **Thất lạc** hoặc **Hư hỏng** → hệ thống tự tạo sự cố ở QT-13, đơn sang *Tạm giữ do sự cố*.

**Luồng 3 – Trả hàng và ngoại lệ**

1. QT-03: đơn *Chờ người nhận lấy*, bấm **Trả hàng** (QT-06) → **Bắt đầu trả hàng** → nhập tên người nhận thực tế và COD → **Xác nhận đã trả hàng**. Đơn sang *Đã nhận hàng*, phát sinh giao dịch COD.
2. Nhánh không trả được: trong QT-06 bấm **Người nhận không nhận được hàng?**, chọn lý do → đơn *Trả hàng thất bại*.
3. Quản lý: **Cho trả lại** (đơn về *Đang trả tại quầy*) hoặc **Hoàn hàng** → *Đang hoàn* → **Đã hoàn về**.
4. QT-13: **Báo sự cố**, rồi **Cập nhật xử lý** đến *Đã giải quyết*; đơn liên quan về trạng thái trước sự cố hoặc chuyển hoàn hàng.
5. QT-14: tab **Đối soát theo chuyến**, nhập số tiền đếm được → *Khớp* hoặc *Chờ xem xét*.

## 6. Nhãn trạng thái đơn

Cùng một trạng thái, hai web dùng nhãn khác nhau cho hợp người đọc. Riêng `WAITING_FOR_DISPATCH` dùng chung nhãn *Chờ xuất bến*, vì lúc này kiện mới được gán vào phiếu kê, chưa lên xe.

| Mã trạng thái | Web quản trị | Web khách hàng |
|---|---|---|
| `PENDING_RECEIPT` | Chờ gửi tại bến | Chờ mang hàng ra bến |
| `RECEIVED` | Đã tiếp nhận | Bến gửi đã nhận hàng |
| `WAITING_FOR_DISPATCH` | Chờ xuất bến | Chờ xuất bến |
| `IN_TRANSIT` | Đang vận chuyển | Đang vận chuyển |
| `AT_DESTINATION` | Chờ người nhận lấy | Đã đến bến nhận |
| `OUT_FOR_DELIVERY` | Đang trả tại quầy | Đang trả hàng tại quầy |
| `DELIVERY_FAILED` | Trả hàng thất bại | Chưa trả được hàng |
| `INCIDENT_HOLD` | Tạm giữ do sự cố | Tạm giữ để kiểm tra |
| `RETURNING` | Đang hoàn | Đang hoàn về bến gửi |
| `DELIVERED` | Đã nhận hàng | Người nhận đã lấy hàng |
| `RETURNED` | Đã hoàn | Đã hoàn về bến gửi |
| `CANCELLED` | Đã hủy | Đã hủy |
