# Web khách hàng – Hệ thống vận chuyển hỏa tốc

Web cho khách gửi hàng và người nhận, giao diện ưu tiên điện thoại (có thanh điều hướng dưới đáy màn hình).

## Chức năng

| Trang | Đường dẫn | Cần đăng nhập |
|---|---|---|
| Trang chủ: tra cứu theo mã vận đơn, tính cước, mạng lưới bến | `#/` | Không |
| Kết quả tra cứu (tên người nhận được che, không lộ SĐT/địa chỉ) | `#/tra-cuu/:maVanDon` | Không |
| Đăng nhập / đăng ký (chỉ tài khoản khách hàng) | `#/dang-nhap`, `#/dang-ky` | Không |
| Gửi hàng: chọn bến gửi/bến nhận, người gửi/nhận, kiện, COD; cước hiện ngay | `#/dat-hang` | Có |
| Đơn của tôi: lọc theo trạng thái, tìm kiếm | `#/don-hang` | Có |
| Chi tiết đơn: hành trình cập nhật realtime, hủy đơn khi chưa gửi | `#/don-hang/:id` | Có |
| Thông báo | `#/thong-bao` | Có |

## Chạy

```bash
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:3000/api/v1
npm run dev            # http://localhost:5174
npm run build          # build production vào dist/
```

Tài khoản mẫu: `customer@example.com` / `Password123!`, hoặc tự đăng ký bằng số điện thoại.

## Cấu trúc

```text
src/
├── main.jsx, App.jsx     # cấu hình Ant Design, điều hướng
├── api.js                # gọi API, tự refresh token, Socket.IO
├── auth.jsx              # trạng thái đăng nhập
├── router.js             # router bằng hash (#/...), không cần thư viện
├── catalog.js            # nạp bến/tuyến, tìm tuyến giữa 2 bến
├── status.jsx            # nhãn trạng thái theo góc nhìn khách
├── components/           # Layout, Journey (tiến trình + dòng thời gian), QuoteBreakdown, HeroArt
└── pages/                # Home, TrackPage, AuthPages, CreateOrder, MyOrders, OrderDetail, Notifications
```

Token lưu trong localStorage với tiền tố `c_` nên không lẫn với phiên đăng nhập web-admin trên cùng trình duyệt.
