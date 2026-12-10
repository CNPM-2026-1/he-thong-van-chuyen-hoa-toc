# Database Design – Hệ thống vận chuyển hàng hóa hỏa tốc

## Nội dung
Thư mục này lưu trữ tài liệu thiết kế cơ sở dữ liệu của hệ thống.

## Các tài liệu
- **ERD-HeThong.pdf**: ERD của CSDL PostgreSQL theo phạm vi Sprint 3 (tổng quan, 4 nhóm bảng, enum, quy ước). Bản để nộp và xem nhanh.
- **erd.md**: cùng nội dung, xem trực tiếp trên GitHub (ảnh PNG + Mermaid).
- **erd/**: mã nguồn PlantUML của ERD (`*.puml`) và ảnh xuất sẵn (`png/`).
- doi-chieu-postgresql.md: đối chiếu từng bảng ERD SQL Server (Sprint 1) với bảng PostgreSQL/Prisma.
- ERD_HeThongGiaoHangHoaToc.pdf, TuDienDuLieu_ERD_GiaoHangHoaToc.docx, HeThongGiaoHangHoaToc_SQLServer.sql: thiết kế ban đầu ở Sprint 1 (SQL Server), giữ để tham khảo. Thiết kế này còn bảng vị trí xe (GPS), cột xác thực OTP và tài xế gắn tài khoản, những phần đã bỏ ở các sprint sau.

## Phạm vi công việc
- Xác định các thực thể và thuộc tính.
- Xác định khóa chính, khóa ngoại và mối quan hệ.
- Xây dựng từ điển dữ liệu.
- Chuyển đổi thiết kế sang câu lệnh SQL.
