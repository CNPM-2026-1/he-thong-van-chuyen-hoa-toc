# Sơ đồ thiết kế hệ thống

Các sơ đồ theo phạm vi trong [Product Vision](../product/product-vision.md): không xác nhận người nhận bằng OTP, tài xế là dữ liệu danh mục và không phải tác nhân.

- **Xem nhanh / nộp / in:** [SoDo-HeThong.pdf](SoDo-HeThong.pdf) gộp đủ 22 sơ đồ, mỗi trang một sơ đồ, có mục lục.
- **Ảnh từng sơ đồ:** thư mục [`png/`](png/), hiển thị trực tiếp bên dưới.
- **Mã nguồn:** các file `.puml` cùng thư mục, dùng để sửa sơ đồ và để CI kiểm tra cú pháp.

## Mục lục

- **Sơ đồ use case:** [Use case tổng quát](#use-cases-general), [Chức năng công khai](#use-cases-public), [Khách hàng](#use-cases-customer), [Nhân viên quầy](#use-cases-staff), [Quản lý nhà xe](#use-cases-manager), [Quản trị hệ thống](#use-cases-admin)
- **Sơ đồ hoạt động (activity):** [Khách báo giá và đặt đơn trên web](#activity-create-order), [Tiếp nhận hàng tại quầy bến gửi](#activity-counter-receive), [Lập chuyến, xếp phiếu kê, vận chuyển, dỡ hàng](#activity-dispatch-trip), [Trả hàng tại quầy bến nhận và thu COD](#activity-delivery), [Trả không thành, trả lại, hoàn hàng](#activity-failed-return)
- **Sơ đồ tuần tự (sequence):** [Đăng nhập](#sequence-login), [Báo giá và tạo đơn](#sequence-create-order), [Tiếp nhận tại quầy](#sequence-counter-receive), [Lập chuyến, phiếu kê và xuất bến](#sequence-dispatch-trip), [Trả hàng tại quầy và thu COD](#sequence-delivery)
- **Sơ đồ trạng thái:** [Vòng đời đơn hàng](#order-state)
- **Sơ đồ lớp (class):** [Mô hình miền](#class-domain), [Controller/service chính của backend](#class-backend)
- **Kiến trúc và triển khai:** [Thành phần và kết nối hệ thống](#architecture), [Chạy local](#deployment-local), [Triển khai server đề xuất](#deployment-server)

## Sơ đồ use case

<a id="use-cases-general"></a>

### Use case tổng quát (4 vai trò + người dùng không đăng nhập)

Nguồn: [`use-cases-general.puml`](use-cases-general.puml)

![Use case tổng quát (4 vai trò + người dùng không đăng nhập)](png/use-cases-general.png)

<a id="use-cases-public"></a>

### Chức năng công khai: xem bến/tuyến, tính cước, tra cứu, đăng ký

Nguồn: [`use-cases-public.puml`](use-cases-public.puml)

![Chức năng công khai: xem bến/tuyến, tính cước, tra cứu, đăng ký](png/use-cases-public.png)

<a id="use-cases-customer"></a>

### Khách hàng (CUSTOMER)

Nguồn: [`use-cases-customer.puml`](use-cases-customer.puml)

![Khách hàng (CUSTOMER)](png/use-cases-customer.png)

<a id="use-cases-staff"></a>

### Nhân viên quầy (STAFF)

Nguồn: [`use-cases-staff.puml`](use-cases-staff.puml)

![Nhân viên quầy (STAFF)](png/use-cases-staff.png)

<a id="use-cases-manager"></a>

### Quản lý nhà xe (MANAGER)

Nguồn: [`use-cases-manager.puml`](use-cases-manager.puml)

![Quản lý nhà xe (MANAGER)](png/use-cases-manager.png)

<a id="use-cases-admin"></a>

### Quản trị hệ thống (ADMIN)

Nguồn: [`use-cases-admin.puml`](use-cases-admin.puml)

![Quản trị hệ thống (ADMIN)](png/use-cases-admin.png)

## Sơ đồ hoạt động (activity)

<a id="activity-create-order"></a>

### Khách báo giá và đặt đơn trên web

Nguồn: [`activity-create-order.puml`](activity-create-order.puml)

![Khách báo giá và đặt đơn trên web](png/activity-create-order.png)

<a id="activity-counter-receive"></a>

### Tiếp nhận hàng tại quầy bến gửi

Nguồn: [`activity-counter-receive.puml`](activity-counter-receive.puml)

![Tiếp nhận hàng tại quầy bến gửi](png/activity-counter-receive.png)

<a id="activity-dispatch-trip"></a>

### Lập chuyến, xếp phiếu kê, vận chuyển, dỡ hàng

Nguồn: [`activity-dispatch-trip.puml`](activity-dispatch-trip.puml)

![Lập chuyến, xếp phiếu kê, vận chuyển, dỡ hàng](png/activity-dispatch-trip.png)

<a id="activity-delivery"></a>

### Trả hàng tại quầy bến nhận và thu COD

Nguồn: [`activity-delivery.puml`](activity-delivery.puml)

![Trả hàng tại quầy bến nhận và thu COD](png/activity-delivery.png)

<a id="activity-failed-return"></a>

### Trả không thành, trả lại, hoàn hàng

Nguồn: [`activity-failed-return.puml`](activity-failed-return.puml)

![Trả không thành, trả lại, hoàn hàng](png/activity-failed-return.png)

## Sơ đồ tuần tự (sequence)

<a id="sequence-login"></a>

### Đăng nhập

Nguồn: [`sequence-login.puml`](sequence-login.puml)

![Đăng nhập](png/sequence-login.png)

<a id="sequence-create-order"></a>

### Báo giá và tạo đơn

Nguồn: [`sequence-create-order.puml`](sequence-create-order.puml)

![Báo giá và tạo đơn](png/sequence-create-order.png)

<a id="sequence-counter-receive"></a>

### Tiếp nhận tại quầy

Nguồn: [`sequence-counter-receive.puml`](sequence-counter-receive.puml)

![Tiếp nhận tại quầy](png/sequence-counter-receive.png)

<a id="sequence-dispatch-trip"></a>

### Lập chuyến, phiếu kê và xuất bến

Nguồn: [`sequence-dispatch-trip.puml`](sequence-dispatch-trip.puml)

![Lập chuyến, phiếu kê và xuất bến](png/sequence-dispatch-trip.png)

<a id="sequence-delivery"></a>

### Trả hàng tại quầy và thu COD

Nguồn: [`sequence-delivery.puml`](sequence-delivery.puml)

![Trả hàng tại quầy và thu COD](png/sequence-delivery.png)

## Sơ đồ trạng thái

<a id="order-state"></a>

### Vòng đời đơn hàng: hủy, sự cố, hoàn hàng

Nguồn: [`order-state.puml`](order-state.puml)

![Vòng đời đơn hàng: hủy, sự cố, hoàn hàng](png/order-state.png)

## Sơ đồ lớp (class)

<a id="class-domain"></a>

### Mô hình miền (khớp Prisma schema)

Nguồn: [`class-domain.puml`](class-domain.puml)

![Mô hình miền (khớp Prisma schema)](png/class-domain.png)

<a id="class-backend"></a>

### Controller/service chính của backend

Nguồn: [`class-backend.puml`](class-backend.puml)

![Controller/service chính của backend](png/class-backend.png)

## Kiến trúc và triển khai

<a id="architecture"></a>

### Thành phần và kết nối hệ thống

Nguồn: [`architecture.puml`](architecture.puml)

![Thành phần và kết nối hệ thống](png/architecture.png)

<a id="deployment-local"></a>

### Chạy local: 2 web Vite, backend NestJS, PostgreSQL trong Docker

Nguồn: [`deployment-local.puml`](deployment-local.puml)

![Chạy local: 2 web Vite, backend NestJS, PostgreSQL trong Docker](png/deployment-local.png)

<a id="deployment-server"></a>

### Triển khai server đề xuất

Nguồn: [`deployment-server.puml`](deployment-server.puml)

![Triển khai server đề xuất](png/deployment-server.png)

## Cập nhật sơ đồ

1. Sửa file `.puml` (có thể dùng extension PlantUML trong VS Code, lệnh **PlantUML: Preview Current Diagram**).
2. Xuất lại ảnh vào thư mục `png/`:

```bash
java -DPLANTUML_LIMIT_SIZE=16384 -jar plantuml.jar -tpng -Sdpi=150 -o png docs/diagrams/*.puml
```

3. Giữ cả file `.puml` và ảnh `.png` trong repository để ảnh luôn khớp với mã nguồn.
