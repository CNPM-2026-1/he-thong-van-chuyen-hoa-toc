# PlantUML diagrams

Mỗi file `.puml` là source diagram có thể review bằng Git diff.

| File | Nội dung |
|---|---|
| `architecture.puml` | Sơ đồ thành phần và kết nối hệ thống |
| `deployment-local.puml` | Chạy local trên máy dev + Docker |
| `deployment-server.puml` | Triển khai server đề xuất |
| `use-cases-general.puml` | Use case tổng quát |
| `use-cases-customer.puml` | Use case CUSTOMER |
| `use-cases-staff.puml` | Use case STAFF |
| `use-cases-driver.puml` | Use case DRIVER |
| `use-cases-manager.puml` | Use case MANAGER |
| `use-cases-admin.puml` | Use case ADMIN |
| `order-state.puml` | Vòng đời đơn hàng, hủy, sự cố và hoàn hàng |
| `sequence-login.puml` | Đăng nhập |
| `sequence-create-order.puml` | Báo giá và tạo đơn |
| `sequence-counter-receive.puml` | Tiếp nhận tại quầy |
| `sequence-dispatch-trip.puml` | Lập manifest và xuất bến |
| `sequence-delivery-otp.puml` | Trả hàng tại quầy bằng OTP |
| `activity-create-order.puml` | Activity: khách báo giá và đặt đơn trên web |
| `activity-counter-receive.puml` | Activity: tiếp nhận hàng tại quầy bến gửi |
| `activity-dispatch-trip.puml` | Activity: lập chuyến, xếp phiếu kê, vận chuyển, dỡ hàng |
| `activity-delivery-otp.puml` | Activity: trả hàng tại quầy bến nhận bằng OTP + COD |
| `activity-failed-return.puml` | Activity: trả không thành, trả lại, hoàn hàng |
| `class-domain.puml` | Class diagram mô hình miền (khớp Prisma schema) |
| `class-backend.puml` | Class diagram controller/service chính của backend |

Có thể cài extension PlantUML trong VS Code, mở file `.puml`, sau đó dùng lệnh **PlantUML: Preview Current Diagram**. Nếu export ảnh để đưa vào báo cáo, giữ cả file `.puml` trong repository để nhóm còn sửa được.
