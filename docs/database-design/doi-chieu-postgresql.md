# Đối chiếu ERD (SQL Server) ↔ PostgreSQL/Prisma

Backend chạy trên **PostgreSQL**, cấu trúc bảng lấy từ `backend/prisma/schema.prisma` và các migration trong `backend/prisma/migrations/`.
File `HeThongGiaoHangHoaToc_SQLServer.sql` là thiết kế tham khảo, **không chạy trên PostgreSQL**.
Tài liệu này ghi lại từng bảng ERD tương ứng với bảng nào ở backend và chỗ nào khác nhau, để cập nhật ERD (PDF) và từ điển dữ liệu (DOCX) cho khớp.

Quy ước chung của backend: khóa chính UUID, tên cột `snake_case`, tiền là số nguyên VND (`*_vnd`, không dùng DECIMAL), khối lượng tính bằng gram, thời gian `timestamptz`, xóa mềm bằng `deleted_at`.

## Bảng tương ứng

| ERD (SQL Server) | PostgreSQL (Prisma model) | Ghi chú |
|---|---|---|
| TaiKhoan | `users` (User) | `VaiTro` → enum `Role` (CUSTOMER, STAFF, DRIVER, MANAGER, ADMIN). `TrangThaiHoatDong BIT` → enum `status` (ACTIVE, LOCKED, INACTIVE). `MatKhau` lưu bcrypt ở `password_hash`. Thêm bảng `refresh_tokens`. |
| BenXe | `stations` (Station) | Thêm `code` (mã bến, duy nhất), `type` (BUS_STATION, WAREHOUSE, OFFICE), `latitude`, `longitude`. |
| Xe | `vehicles` (Vehicle) | `LoaiXe` → enum `vehicle_type` (VAN, TRUCK, BUS). `TaiTrong` → `capacity_kg`. Thêm `capacity_volume_m3`. `TrangThai` → enum (AVAILABLE, IN_USE, MAINTENANCE). |
| TaiXe | `drivers` (Driver) | `SoGiayPhepLaiXe` → `license_number`, `HangBang` → `license_class`, `MaXeMacDinh` → `default_vehicle_id`. Họ tên/SĐT lấy từ `users`. |
| TuyenDuong | `routes` (Route) | Thêm `code`, `name`. `ThoiGianDuKien` → `estimated_duration_minutes` (phút), `KhoangCach` → `distance_km`. |
| BangGia | `price_rules` (PriceRule) | `PhiCoBan` → `base_fee_vnd`, `DonGiaMoiKg` → `price_per_kg_vnd`, `HeSoHoaToc` → `express_multiplier`, `PhiCOD` → `cod_fee_vnd`. `NgayApDungTu/Den` (DATE) → `effective_from/to` (timestamptz, `effective_to` NULL = không thời hạn). |
| DonHang | `orders` (Order) | Xem mục riêng bên dưới. |
| KienHang | `packages` (Package) | `MaKien` → `package_code`, `MaQR` → `qr_code`, `KhoiLuong` → `weight_grams` (gram). |
| ChuyenXe | `trips` (Trip) | Thêm `code`. `ThoiGianKhoiHanh/DenDuKien` → `planned_departure_at/planned_arrival_at`; thêm `actual_*`. Trạng thái: PLANNED, BOARDING, DISPATCHED, IN_TRANSIT, ARRIVED, COMPLETED, CANCELLED. Thêm `trip_status_history`. |
| PhieuKeHang | `manifests` (Manifest) | Một chuyến có đúng một phiếu kê (`trip_id` duy nhất). |
| ChiTietPhieuKe | `manifest_items` (ManifestItem) | Mỗi dòng là **một kiện**. `ThoiGianXep/Do` → `loaded_at/unloaded_at`. Thêm `status` (PENDING_LOAD, LOADED, UNLOADED, MISSING, DAMAGED). |
| LichSuTrangThai | `order_status_history` (OrderStatusHistory) | `TrangThaiCu/Moi` → `from_status/to_status`, `GhiChu` → `reason`. |
| ViTriXe | — (đã bỏ) | Nhóm bỏ tính năng GPS; bảng `trip_locations` bị xóa ở migration `20261130100000_remove_gps_tracking`. Cập nhật ERD: bỏ bảng ViTriXe. |
| GiaoHang | `delivery_attempts` (DeliveryAttempt) + `delivery_otps` (DeliveryOtp) | Mỗi lần giao là một dòng; OTP tách bảng riêng (lưu hash + bản mã hóa). `AnhMinhChung` → `media_objects`. |
| GiaoDichCOD | `cod_transactions` (CodTransaction) | Thêm bảng đối soát `cod_reconciliations`, `cod_reconciliation_items`. |
| SuCo | `incidents` (Incident) | Thêm `severity` (LOW…CRITICAL), `resolution` (ghi chú xử lý), `order_previous_status` (để khôi phục khi chọn RESUME), `photo_object_keys`. |
| ThongBao | `notifications` (Notification) | `DaDoc` → `read_at`. |
| — | `idempotency_records`, `media_objects` | Bảng kỹ thuật, không có trong ERD. |

## DonHang ↔ orders (đã đồng bộ ở migration `20261130090000_align_order_with_erd`)

Mô hình đã chốt: **bến → bến**. Khách mang hàng ra bến gửi, người nhận ra bến nhận lấy hàng. Địa chỉ chỉ dùng để tham khảo và liên hệ.

| DonHang | orders | Bắt buộc |
|---|---|---|
| MaDonHang | `id` | có |
| MaDon | `tracking_code` (HT + yyyyMMdd + 6 số) | có |
| MaKhachHang | `customer_id` | có |
| MaTuyenDuong | `route_id` | có |
| MaBangGia | `price_rule_id` (bảng giá dùng để tính cước gần nhất) | không |
| TenNguoiGui / SDTNguoiGui | `sender_name` / `sender_phone` (mặc định lấy từ tài khoản khách) | có |
| DiaChiNguoiGui | `sender_address` | không |
| TenNguoiNhan / SDTNguoiNhan | `recipient_name` / `recipient_phone` | có |
| DiaChiNguoiNhan | `recipient_address` | không |
| LoaiDichVu | `service_level` (STANDARD, EXPRESS) | có |
| TongCuoc | `shipping_fee_vnd` | có |
| TienCOD | `cod_amount_vnd` | có (0 = không thu hộ) |
| TrangThai | `status` (12 trạng thái, xem README gốc) | có |
| NgayTao | `created_at` | có |
| — | `origin_station_id`, `destination_station_id` | có — bến gửi/bến nhận (suy ra được từ tuyến, lưu riêng để lọc nhanh) |
| — | `description`, `package_count`, `weight_grams`, `note` | `weight_grams` là tổng khối lượng, từng kiện lưu ở `packages` |
| — | `delivered_at`, `returned_at`, `version` | thời điểm hoàn tất và khóa lạc quan |

## Việc còn lại cho nhóm

- Cập nhật ERD (PDF) và từ điển dữ liệu (DOCX) theo bảng trên, nhất là: tiền kiểu số nguyên VND, khối lượng kiểu gram, enum trạng thái, các bảng mới (lịch sử trạng thái chuyến, OTP, đối soát COD).
- Chưa có bảng phân công nhân viên theo bến (nhóm đã chọn để sau).
- Bước trả hàng do nhân viên quầy bến nhận thực hiện (`delivery_attempts.actor_id` là nhân viên; `driver_id` lưu tài xế đã chở chuyến để truy vết). Trong ERD, bảng GiaoHang nên đổi `MaTaiXe` thành người thực hiện.
