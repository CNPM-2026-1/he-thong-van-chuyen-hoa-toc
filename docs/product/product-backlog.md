# Product Backlog

Backlog sắp theo độ ưu tiên (MoSCoW). Điểm ước lượng (SP) theo thang Fibonacci 1–2–3–5–8, quy ước nhóm: 1 SP ≈ nửa ngày làm của một người. Mỗi mục liên kết tới user story trong [user-stories.md](user-stories.md).

**Definition of Done** chung cho mọi mục:

1. API đúng hợp đồng `docs/openapi.yaml`, kiểm tra quyền ở backend.
2. Thao tác ghi quan trọng có `Idempotency-Key` và ghi lịch sử trạng thái.
3. Có giao diện tương ứng (nếu mục có màn hình) và chạy được với API thật.
4. `npm run build` đạt; unit test liên quan đạt trong CI.
5. Được review và merge vào `develop`.

## Sprint 1 — Nền tảng (05/11 – 17/11/2026)

Mục tiêu: đăng nhập được theo vai trò, khai báo đủ danh mục để vận hành, chốt thiết kế hệ thống và CSDL.

| Mã | Hạng mục | User story | Ưu tiên | SP | Phụ trách | Trạng thái |
|---|---|---|---|---|---|---|
| PB-01 | Thiết kế kiến trúc, use case, sequence, OpenAPI, Postman, mock server | — | Must | 8 | TV7, TV8 | Xong |
| PB-02 | Thiết kế CSDL: ERD, từ điển dữ liệu, script SQL | — | Must | 5 | TV5 | Xong |
| PB-03 | Thiết kế UI Figma và prototype bấm thử | — | Must | 5 | TV6 | Xong |
| PB-04 | Khởi tạo backend NestJS + Prisma, Docker PostgreSQL | — | Must | 3 | TV1 | Xong |
| PB-05 | Đăng ký, đăng nhập, refresh token, đăng xuất | US-01, 02, 03 | Must | 5 | TV1 | Xong |
| PB-06 | Quản lý tài khoản và phân quyền theo vai trò | US-04, 05, 06 | Must | 5 | TV1 | Xong |
| PB-07 | API danh mục bến, tuyến, xe, tài xế, bảng giá | US-07 – 11 | Must | 5 | TV1 | Xong |
| PB-08 | Web quản trị: khung dự án, trang CRUD 5 danh mục | US-07 – 11 | Must | 5 | TV4 | Xong |

Tổng Sprint 1: **41 SP**, hoàn thành 41 SP.

## Sprint 2 — Nghiệp vụ vận chuyển (18/11 – 03/12/2026)

Mục tiêu: chạy được trọn luồng bến → bến từ lúc khách đặt đơn tới lúc người nhận lấy hàng.

| Mã | Hạng mục | User story | Ưu tiên | SP | Phụ trách | Trạng thái |
|---|---|---|---|---|---|---|
| PB-09 | Chuyến xe: lập chuyến, chống trùng lịch, chuyển trạng thái | US-21, 24 | Must | 5 | TV7 | Xong |
| PB-10 | Phiếu kê: thêm đơn, xếp kiện, dỡ kiện, kiện thiếu/hỏng | US-22, 23, 25, 26 | Must | 8 | TV7 | Xong |
| PB-11 | Idempotency cho thao tác ghi | US-20 | Must | 3 | TV7 | Xong |
| PB-12 | Tạo đơn, tự sinh mã vận đơn và mã kiện, danh sách, chi tiết, hủy | US-13, 15, 16, 17 | Must | 5 | TV1 (+ Claude Code) | Xong |
| PB-13 | Tính cước theo bảng giá hiệu lực, báo giá công khai | US-12, 14 | Must | 3 | TV1 (+ Claude Code) | Xong |
| PB-14 | Tiếp nhận tại quầy, cân lại, tính lại cước | US-18, 19 | Must | 3 | TV1 (+ Claude Code) | Xong |
| PB-15 | Trả hàng tại quầy bằng OTP + thu COD | US-27, 28, 29, 41 | Must | 8 | TV7, TV8 | Xong |
| PB-16 | Trả hàng không thành, trả lại, hoàn hàng | US-30, 31, 32 | Should | 5 | TV7, TV8 | Xong |
| PB-17 | Giao dịch và đối soát COD | US-33, 34 | Should | 3 | TV7, TV8 | Xong |
| PB-18 | Sự cố: báo, xử lý, tạm giữ và khôi phục đơn | US-35, 36, 37 | Should | 5 | TV7, TV8 | Xong |
| PB-19 | Thông báo + realtime Socket.IO | US-39, 40 | Should | 3 | TV7 | Xong |
| PB-20 | Tra cứu công khai theo mã vận đơn (che thông tin cá nhân) | US-38 | Must | 2 | TV1 (+ Claude Code) | Xong |
| PB-21 | Thống kê tổng quan, đơn, COD | US-42, 43 | Should | 3 | TV7, TV8 | Xong |
| PB-22 | Web khách hàng: trang chủ, tra cứu, đăng ký, tạo đơn, đơn của tôi, chi tiết, thông báo | US-01, 12 – 17, 38 – 40 | Must | 8 | TV1 (+ Claude Code) | Xong |
| PB-23 | Web quản trị: Đơn hàng, Chuyến xe + phiếu kê, Tài khoản, Dashboard | US-04, 18 – 32, 42 | Must | 8 | TV1, TV4 (+ Claude Code) | Xong |
| PB-24 | Unit test Jest cho giao hàng, COD, sự cố, thống kê, thông báo, media + CI | — | Should | 5 | TV8 | Xong |
| PB-25 | Bỏ GPS, bỏ mobile, chuyển sang mô hình trả hàng tại quầy | — | Must | 3 | TV7, TV1 | Xong |
| PB-26 | Tích hợp mọi nhánh vào `develop`, tài liệu chạy local | — | Must | 3 | TV1 | Xong |

Tổng Sprint 2: **83 SP**, hoàn thành 83 SP.

## Backlog còn lại (chưa xếp sprint)

| Mã | Hạng mục | User story | Ưu tiên | SP |
|---|---|---|---|---|
| PB-27 | Giao diện cho tài xế: chuyến được giao, phiếu kê | US-44 | Could | 5 |
| PB-28 | In tem QR và quét QR khi xếp/dỡ kiện | US-45 | Could | 5 |
| PB-29 | Phân công nhân viên theo bến, giới hạn thao tác tại bến | US-46 | Should | 3 |
| PB-30 | Thanh toán cước trực tuyến | US-47 | Won't (đợt này) | 8 |
| PB-31 | Kiểm thử end-to-end tự động cho hai web | — | Should | 5 |
| PB-32 | Triển khai lên server có link demo công khai | — | Could | 3 |

## Ghi chú phạm vi

- Ngày sprint lấy theo lịch sử commit trên GitHub.
- Các mục ghi "+ Claude Code" được làm cùng trợ lý AI; commit tương ứng có dòng `Co-Authored-By`.
- GPS theo dõi xe và ứng dụng mobile đã bỏ theo quyết định của nhóm; khách hàng dùng web.
