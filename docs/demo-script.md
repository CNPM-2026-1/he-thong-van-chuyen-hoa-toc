# Kịch bản demo sản phẩm (10 phút)

Kịch bản dùng cho buổi review cuối kỳ và để quay video demo (PB-44). Sản phẩm chạy trên máy local theo [deployment-guide.md](deployment-guide.md).

| Mục | Nội dung |
|---|---|
| Thời lượng | 10 phút, gồm 6 cảnh và phần mở đầu, kết thúc |
| Bản demo | `develop` tại commit `9ee6169` |
| Dữ liệu | Seed và script [tao-du-lieu-demo.mjs](demo/tao-du-lieu-demo.mjs) tạo sẵn chuyến và đơn |
| Diễn tập | Ngày 08/12/2026 đã chạy đủ 6 cảnh bằng trình duyệt tự động trên dữ liệu do script tạo: **23/23 bước đạt**, 5 lần khách nhận cập nhật realtime không cần tải lại. Ảnh trong [demo/anh/](demo/anh/) chụp từ lần diễn tập đó |

Thông điệp chính cần người xem nhớ: **một đơn hàng đi từ lúc khách tạo đến lúc người nhận lấy hàng ở bến bên kia, mỗi vai trò làm đúng phần việc của mình, khách theo dõi được ngay trên web.**

---

## 1. Phân vai

Gợi ý theo [phân công kiểm thử](testing/test-plan.md#31-trong-phạm-vi), nhóm đổi lại nếu cần.

| Vai | Người | Việc |
|---|---|---|
| Dẫn chuyện | Kiên | Mở đầu, nối các cảnh, kết thúc, điều phối phần hỏi đáp |
| Cầm máy – khách hàng, nhân viên | Mạnh | Cảnh 1 – 3 (luồng chính, đã chạy kịch bản E2E) |
| Cầm máy – quản lý | Vinh | Cảnh 4, 5 (sự cố, COD) |
| Giải thích giao diện, tra cứu | Ninh | Nói trong cảnh 1, 3, 6 |
| Dự phòng | Hùng | Giữ sẵn video và ảnh minh chứng, bấm giờ |

Nếu chỉ một người cầm máy thì vẫn làm theo thứ tự dưới đây, chỉ cần đổi cửa sổ.

---

## 2. Chuẩn bị (làm trước buổi demo 15 phút)

### 2.1. Chạy hệ thống và tạo dữ liệu

```powershell
cd backend
docker compose up -d
npm run db:reset            # DB sạch, có 4 tài khoản và danh mục mẫu
npm run start:dev
```

Mở terminal khác, đứng ở thư mục gốc repo:

```powershell
node docs/demo/tao-du-lieu-demo.mjs
```

Script in ra bảng mã. **Chép bảng này ra giấy hoặc Notepad**, ví dụ:

| Phần | Chuyến | Đơn |
|---|---|---|
| 2. Luồng chính | `DEMO-CHINH-…` | khách tạo trong buổi demo |
| 3. Sự cố | `DEMO-SUCO-…` | 2 đơn đang chạy, đơn đầu (người nhận *Le Van Su Co*) dùng để báo sự cố |
| 4. Đối soát COD | `DEMO-COD-…` | 2 đơn đã trả, COD 300.000 + 200.000 |
| Dự phòng | `DEMO-DUPHONG-…` | 1 đơn COD 250.000 đã đến bến nhận |

Chạy 2 web theo [deployment-guide.md](deployment-guide.md#14-chạy-web-quản-trị-terminal-2) (`npm run dev` trong `web-admin` và `web-customer`).

### 2.2. Mở sẵn 3 cửa sổ

Nhân viên và quản lý dùng chung web quản trị nên **phải ở hai trình duyệt khác nhau** (hoặc một cửa sổ thường, một cửa sổ ẩn danh), nếu không sẽ đăng xuất lẫn nhau.

| Cửa sổ | Trình duyệt | Địa chỉ | Đăng nhập |
|---|---|---|---|
| KH – khách hàng | Chrome thường | http://localhost:5174 | `customer@example.com` |
| QL – quản lý | Chrome thường, cửa sổ thứ hai | http://localhost:5173 | `manager@example.com` |
| NV – nhân viên | Chrome ẩn danh (Ctrl+Shift+N) | http://localhost:5173 | `staff@example.com` |

Mật khẩu chung `Password123!`. Phóng to chữ 110 – 125% (Ctrl + `+`) cho người xem dễ đọc. Tắt thông báo của máy, đóng các tab không liên quan.

### 2.3. Kiểm tra nhanh trước khi bắt đầu

- [ ] KH vào được "Gửi hàng", thấy danh sách bến.
- [ ] QL mở **Chuyến xe**, thấy chuyến `DEMO-CHINH-…` ở trạng thái "Đã lên kế hoạch".
- [ ] QL mở **Tiền thu hộ (COD)**, thấy 2 giao dịch của chuyến `DEMO-COD-…`.
- [ ] NV đăng nhập được, menu chỉ có Trang chủ, Quản lý đơn hàng, Chuyến xe.

---

## 3. Kịch bản chi tiết

Cột **Lời nói** là gợi ý, nói tự nhiên, không cần đọc nguyên văn.

### Mở đầu (0:00 – 0:45)

| Ai | Làm | Lời nói |
|---|---|---|
| Dẫn chuyện | Chiếu trang chủ web khách hàng | "Nhóm làm hệ thống gửi hàng hỏa tốc giữa các bến xe. Khách tạo đơn trên web rồi mang hàng ra bến; nhân viên bến nhận hàng, xếp lên chuyến xe; tới bến bên kia người nhận ra quầy lấy hàng và trả tiền thu hộ. Hệ thống có 4 vai trò: khách hàng, nhân viên bến, quản lý và quản trị viên." |
| Dẫn chuyện | | "Gồm 2 web React và một backend NestJS với PostgreSQL, trạng thái đơn được đẩy realtime qua Socket.IO. Bây giờ nhóm đi theo một đơn hàng từ đầu đến cuối." |

### Cảnh 1 – Khách tạo đơn, bến gửi nhận hàng (0:45 – 2:15)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 1.1 | KH | **Gửi hàng** → Bến gửi *Ben xe Ha Noi*, Bến nhận *Ben xe Mien Dong*; người nhận *Tran Van Nhan*, `0912345678`; mô tả *Linh kien dien tu*; cân nặng **2**; Thu hộ COD **250000**; dịch vụ Hỏa tốc | Khung cước tự tính **91.000 đ** (cước 81.000 + phí COD 10.000) ([ảnh](demo/anh/01-khach-bao-gia.jpg)) | "Giá tính ngay theo bảng giá của tuyến: phí cơ bản cộng theo cân, nhân hệ số hỏa tốc, cộng phí thu hộ." |
| 1.2 | KH | Bấm **Tạo đơn** → **Xem đơn** | Mã vận đơn `HT…`, trạng thái "Chờ mang hàng ra bến" | "Khách nhận mã vận đơn. **Cứ để trang này mở**, lát nữa sẽ thấy nó tự cập nhật." |
| 1.3 | NV | **Quản lý đơn hàng** → dán mã vận đơn vào ô tìm → **Tiếp nhận** → khối lượng thực tế **2.5** → **Xác nhận tiếp nhận** | Thông báo cước chính thức ([ảnh](demo/anh/02-nhan-vien-tiep-nhan.jpg)) | "Khách mang hàng ra quầy. Nhân viên cân lại: 2,5 kg, cước được tính lại theo cân thực tế." |
| 1.4 | KH | Không bấm gì | Hiện "Trạng thái đơn vừa được cập nhật", nhãn đổi thành **Bến gửi đã nhận hàng**, cước **109.000 đ**, góc dưới có thông báo mới ([ảnh](demo/anh/03-khach-realtime-da-nhan.jpg)) | "Phía khách tự cập nhật, không cần tải lại trang." |

### Cảnh 2 – Lên chuyến xe và vận chuyển (2:15 – 4:30)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 2.1 | QL | **Chuyến xe** → dòng `DEMO-CHINH-…` → nút **Manifest** (phiếu kê) → chọn đơn vừa tiếp nhận → **Thêm vào** | Phiếu kê có 1 kiện "Chờ xếp" ([ảnh](demo/anh/04-quan-ly-phieu-ke.jpg)) | "Chuyến xe Hà Nội – Miền Đông đã được lập sẵn với xe và tài xế. Quản lý đưa đơn vào phiếu kê của chuyến; hệ thống chỉ cho chọn đơn đã tiếp nhận và cùng tuyến." |
| 2.2 | QL | Đóng phiếu kê → **Bắt đầu xếp hàng** → Đồng ý | Chuyến "Đang xếp hàng" | |
| 2.3 | NV | **Chuyến xe** → **Manifest** của chuyến → **Xếp lên xe** | Kiện "Đã xếp", tiến độ 1/1 ([ảnh](demo/anh/05-nhan-vien-xep-len-xe.jpg)) | "Nhân viên xếp từng kiện. Chưa xếp đủ thì hệ thống không cho xuất bến." |
| 2.4 | QL | **Xuất bến** → Đồng ý, rồi **Bắt đầu chạy** → Đồng ý | Chuyến "Đang chạy" ([ảnh](demo/anh/06-chuyen-dang-chay.jpg)) | "Trạng thái chuyến đi theo đúng thứ tự, mỗi bước chỉ hiện nút của bước kế tiếp." |
| 2.5 | KH | Không bấm gì | Tự đổi thành **Đang vận chuyển** ([ảnh](demo/anh/07-khach-dang-van-chuyen.jpg)) | "Xe lăn bánh thì đơn của khách chuyển sang Đang vận chuyển." |
| 2.6 | QL | **Xác nhận đến bến** → Đồng ý | Chuyến "Đã đến bến" | "Xe tới bến Miền Đông." |
| 2.7 | NV | Mở **Manifest** → **Dỡ xuống** | Kiện "Đã dỡ" | "Nhân viên bến nhận dỡ hàng; nếu thiếu hoặc hỏng thì ghi nhận ngay tại đây." |

### Cảnh 3 – Trả hàng và thu hộ (4:30 – 5:30)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 3.1 | NV | **Quản lý đơn hàng** → tìm đơn → **Trả hàng** → **Bắt đầu trả hàng** → tên người nhận *Tran Van Nhan*, tiền thu **250000** → **Xác nhận đã trả hàng** | Hộp thoại 2 bước ([ảnh](demo/anh/08-nhan-vien-tra-hang.jpg)) | "Người nhận ra quầy, nhân viên đối chiếu giấy tờ, thu đủ tiền thu hộ rồi xác nhận." |
| 3.2 | KH | Không bấm gì | **Người nhận đã lấy hàng**, thanh hành trình đủ 5 chặng ([ảnh](demo/anh/09-khach-da-lay-hang.jpg)) | "Khách thấy đơn đã hoàn tất." |
| 3.3 | KH | Mở tab mới http://localhost:5174 (không đăng nhập) → nhập mã vận đơn → tra cứu | Trạng thái đơn, tên và SĐT người nhận đã được che ([ảnh](demo/anh/10-tra-cuu-cong-khai.jpg)) | "Ai có mã vận đơn cũng tra được, nhưng thông tin cá nhân được che." |

### Cảnh 4 – Sự cố trên đường (5:30 – 7:00)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 4.1 | KH | Bấm **Đơn của tôi** → mở đơn người nhận *Le Van Su Co* (đang vận chuyển) | Chi tiết đơn "Đang vận chuyển" | "Một chuyến khác đang chạy thì có hàng bị hỏng." |
| 4.2 | QL | **Sự cố** → **Báo sự cố**: loại *Hàng hư hỏng*, chuyến `DEMO-SUCO-…`, đơn của *Le Van Su Co*, mô tả *Thung hang bi bep do xe phanh gap* → **Báo sự cố** | Sự cố "Mới báo" đầu bảng ([ảnh](demo/anh/11-bao-su-co.jpg)) | "Quản lý ghi nhận sự cố gắn với chuyến và đơn." |
| 4.3 | KH | Không bấm gì | Tự đổi thành **Tạm giữ để kiểm tra** ([ảnh](demo/anh/12-khach-tam-giu.jpg)) | "Đơn bị tạm giữ, khách biết ngay. Đơn còn lại trên cùng chuyến vẫn chạy bình thường." |
| 4.4 | QL | Bấm vào sự cố → chọn **Đã xử lý** → cách xử lý *Dong goi lai, hang con dung duoc* → chọn **Tiếp tục vận chuyển** → **Lưu** | Sự cố "Đã xử lý" ([ảnh](demo/anh/13-xu-ly-su-co.jpg)) | "Đóng sự cố bắt buộc ghi cách xử lý. Chọn tiếp tục thì đơn trở lại trạng thái trước sự cố." |
| 4.5 | KH | Không bấm gì | Trở lại **Đang vận chuyển** | |

### Cảnh 5 – Đối soát tiền thu hộ và thống kê (7:00 – 8:30)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 5.1 | QL | **Tiền thu hộ (COD)** → tab **Giao dịch COD** | Các khoản tiền nhân viên đã thu, trạng thái "Chờ đối soát" | "Mỗi lần trả hàng có thu hộ sinh ra một giao dịch." |
| 5.2 | QL | Tab **Đối soát theo chuyến** → chọn `DEMO-COD-…` → số tiền đếm được **480000** → ghi chú *Thieu 20.000, tai xe tra lai tien thoi cho khach* → **Đối soát** | Tổng dự kiến 500.000 đ; cảnh báo **Lệch –20.000 đ, phiếu chờ quản lý xem xét**; bảng "Lịch sử đối soát của chuyến" có phiếu mới ([ảnh](demo/anh/14-doi-soat-lech.jpg)) | "Cuối chuyến quản lý đếm tiền. Lệch thì bắt buộc ghi lý do, giao dịch giữ nguyên Chờ đối soát để xem xét, không tự khớp." |
| 5.3 | QL | **Dashboard** | Tổng đơn, đang vận chuyển, đã lấy hàng, sự cố đang mở, COD đã thu ([ảnh](demo/anh/15-dashboard.jpg)) | "Quản lý theo dõi tình hình chung ở đây." |

### Cảnh 6 – Phân quyền (8:30 – 9:15)

| # | Cửa sổ | Làm | Người xem thấy | Lời nói |
|---|---|---|---|---|
| 6.1 | NV | Chỉ vào menu bên trái | Chỉ có Trang chủ, Quản lý đơn hàng, Chuyến xe; không có Sự cố, COD, Danh mục ([ảnh](demo/anh/16-menu-nhan-vien.jpg)) | "Mỗi vai trò chỉ thấy việc của mình; backend cũng chặn, gọi thẳng API vẫn bị từ chối 403." |
| 6.2 | QL | (Nếu còn thời gian) đăng xuất, đăng nhập `admin@example.com` → **Quản lý tài khoản** | Danh sách tài khoản, danh mục bến/tuyến/xe/tài xế/bảng giá | "Quản trị viên quản lý tài khoản và danh mục." |

### Kết thúc (9:15 – 10:00)

| Ai | Lời nói |
|---|---|
| Dẫn chuyện | "Đó là toàn bộ vòng đời một đơn hàng. Về kiểm thử: 105/105 case API đạt, 4/4 kịch bản đầu-cuối đạt, 61 unit test chạy trong CI; ma trận truy vết phủ 41/41 user story. Còn 5 lỗi đang mở: 3 lỗi mức thấp, chủ yếu là chữ hiển thị, và 2 lỗi realtime mức trung bình nhóm phát hiện khi diễn tập và đã ghi lại. Sản phẩm hiện chạy local, chưa đưa lên server. Nhóm xin cảm ơn và sẵn sàng nhận câu hỏi." |

Số liệu lấy từ [test-execution-report.md](testing/test-execution-report.md), [traceability-matrix.md](testing/traceability-matrix.md) và [bug-log.md](testing/bug-log.md).

---

## 4. Lưu ý để demo không bị vấp

| Lưu ý | Vì sao | Cách làm |
|---|---|---|
| Mở trang chi tiết đơn **bằng cách bấm trong web** (Đơn của tôi → bấm đơn), đợi 2 giây rồi mới thao tác ở cửa sổ khác. **Không bấm F5** trên trang chi tiết đơn | Khi tải lại trang, web có thể xin vào kênh realtime của đơn trước lúc server xác thực xong kết nối và bị từ chối, sau đó không thử lại, nên trang không tự cập nhật nữa | Nếu trang không tự đổi: bấm **Đơn của tôi** rồi bấm lại vào đơn. Lỗi đã ghi: [BUG-TRK-003](testing/bug-log.md#bug-trk-003) |
| Không cho khách xem ngay sau bước thêm vào phiếu kê (2.1) và dỡ xuống (2.7) | Hai thao tác này không gửi sự kiện cập nhật trạng thái đơn cho khách, nên trang khách không tự đổi sang "Chờ xuất bến" / "Đã đến bến nhận" | Kịch bản đã sắp xếp để chỉ xem trang khách ở các bước có realtime. Lỗi đã ghi: [BUG-TRK-002](testing/bug-log.md#bug-trk-002) |
| Nút mở phiếu kê ghi **Manifest** | Lỗi chữ hiển thị đã ghi nhận ([BUG-UI-001](testing/bug-log.md#bug-ui-001)) | Nói "nút Manifest, tức phiếu kê" |
| Không thử bấm Xuất bến khi chưa xếp kiện | Thông báo lỗi còn lộ từ kỹ thuật ([BUG-TRP-001](testing/bug-log.md#bug-trp-001)) | Nếu được hỏi, mô tả bằng lời |
| Đăng nhập nhân viên và quản lý ở hai trình duyệt khác nhau | Cùng địa chỉ thì dùng chung phiên đăng nhập | Xem [mục 2.2](#22-mở-sẵn-3-cửa-sổ) |
| Ô chọn đơn trong phiếu kê trống | Đơn chưa được tiếp nhận, hoặc khác tuyến | Kiểm tra lại bước 1.3; đơn phải đi Hà Nội → Miền Đông |

## 5. Khi có sự cố

| Tình huống | Xử lý |
|---|---|
| Một bước trong cảnh 1 – 3 bị lỗi | Bỏ qua phần còn lại của luồng chính, dùng đơn **Dự phòng** (`DEMO-DUPHONG-…`, đã đến bến nhận) để làm tiếp bước 3.1 |
| Dữ liệu bị rối | `npm run db:reset` rồi `node docs/demo/tao-du-lieu-demo.mjs` (mất khoảng 30 giây) |
| Backend hoặc DB không chạy | Xem [lỗi thường gặp](deployment-guide.md#18-lỗi-thường-gặp) |
| Máy không chạy được | Chiếu video demo; hoặc đi qua ảnh trong [demo/anh/](demo/anh/) và [minh chứng kiểm thử](testing/evidence.md) |
| Quá giờ | Bỏ 6.2 và 5.3, rồi đến cảnh 4 |

## 6. Câu hỏi có thể gặp

| Câu hỏi | Gợi ý trả lời |
|---|---|
| Sao không xác nhận người nhận bằng OTP? | Sprint 3 nhóm đổi phạm vi (PB-34): người nhận ra quầy, nhân viên đối chiếu giấy tờ trực tiếp, nên OTP qua SMS không cần thiết và tốn chi phí. |
| Tài xế có dùng hệ thống không? | Không (PB-35). Tài xế chỉ là dữ liệu danh mục gắn với chuyến; nhân viên bến thao tác thay. |
| Sao không triển khai lên server? | PB-32 có độ ưu tiên *Could*; thời gian Sprint 3 dành cho chức năng và kiểm thử. Sơ đồ triển khai server đã có trong [deployment-guide.md](deployment-guide.md#34-môi-trường-server-chưa-triển-khai). |
| Realtime làm thế nào? | Socket.IO. Mỗi đơn là một "phòng"; khách chỉ vào được phòng đơn của mình. Khi trạng thái đổi, backend gửi sự kiện vào phòng và web tải lại dữ liệu. |
| Làm sao đơn không chuyển sai trạng thái? | Chuyến xe đi theo một bảng chuyển trạng thái cố định ([design-patterns.md mục 7.4](design-patterns.md#74-máy-trạng-thái-dạng-bảng)); với đơn và kiện, backend kiểm tra trạng thái hiện tại trước mỗi thao tác. Thao tác sai thứ tự bị từ chối, giao diện cũng chỉ hiện nút của bước kế tiếp. |
| Bấm 2 lần có tạo 2 đơn không? | Không. Các thao tác ghi gửi kèm khóa `Idempotency-Key`; gửi lại cùng khóa trả về kết quả cũ. |
| Đối soát lệch thì sao? | Bắt buộc ghi lý do, phiếu ở trạng thái chờ xem xét, giao dịch chưa được tính là đã nộp. |
| Kiểm thử thế nào? | Test case theo từng module, chạy tự động qua API và giao diện; 4 kịch bản đầu-cuối; ma trận truy vết nối story với case. Xem [docs/testing](testing/). |
