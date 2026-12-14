# SPRINT 3 – PHẦN CÔNG VIỆC CỦA HÙNG

## 1. Thông tin chung

- Thành viên phụ trách: Hùng
- Sprint: Sprint 3
- Phạm vi: Dashboard và thống kê
- User Story: US-42, US-43
- Module: STA (Statistics)

## 2. Mục tiêu

Xây dựng chức năng thống kê nhằm hỗ trợ người quản lý theo dõi tình hình hoạt động của hệ thống giao hàng hỏa tốc.

Phần công việc bao gồm:
- Hiển thị số liệu tổng quan trên Dashboard.
- Thống kê số lượng đơn hàng theo trạng thái.
- Thống kê đơn hàng theo loại dịch vụ.
- Theo dõi số tiền COD đã thu, đã đối soát và chưa đối soát.
- Giới hạn quyền truy cập chức năng thống kê theo vai trò người dùng.

## 3. Cấu trúc chức năng

### Backend
- `statistics.controller.ts`: tiếp nhận các yêu cầu thống kê từ phía frontend.
- `statistics.service.ts`: thực hiện truy vấn và tổng hợp dữ liệu.
- `statistics.dto.ts`: kiểm tra định dạng khoảng thời gian.
- `statistics.module.ts`: đăng ký các thành phần của module Statistics.
- `statistics.service.spec.ts`: chứa các unit test của StatisticsService.

### Frontend
- `DashboardHome.jsx`: hiển thị Dashboard tổng quan.
- `ordersApi.js`: cung cấp hàm gọi API thống kê.

## 4. Các API liên quan

| API | Chức năng |
|---|---|
| GET /statistics/overview | Thống kê tổng quan |
| GET /statistics/orders | Thống kê đơn theo trạng thái và dịch vụ |
| GET /statistics/cod | Thống kê COD |

Các API thống kê yêu cầu quyền MANAGER hoặc ADMIN.

## 5. Kết quả đã được nhóm ghi nhận

- Dashboard hiển thị các chỉ số tổng quan.
- Backend hỗ trợ thống kê theo khoảng thời gian.
- Có kiểm tra quyền truy cập.
- Có bộ test case STA cho US-42 và US-43.
- Báo cáo lịch sử ghi nhận 4/4 test case STA Pass trong lượt RUN-20261207-01.

## 6. Nguồn tham chiếu

Code và kết quả kiểm thử được đối chiếu từ repository nhóm:

https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc

Các file nguồn nằm trong:
- `backend/src/statistics/`
- `web-admin/src/pages/DashboardHome.jsx`
- `web-admin/src/services/ordersApi.js`
- `docs/testing/cases/STA-test-cases.md`

Tài liệu này là bản tổng hợp phạm vi công việc Hùng phụ trách trong Sprint 3.
