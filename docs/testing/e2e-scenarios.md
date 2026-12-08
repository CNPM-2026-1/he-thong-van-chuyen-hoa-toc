# Kịch bản kiểm thử đầu-cuối (E2E)

PB-40. Bốn kịch bản đi trọn luồng bến → bến trên **hai web**, mỗi vai trò thao tác trong một cửa sổ trình duyệt riêng: khách hàng (web-customer :5174), nhân viên quầy và quản lý (web-admin :5173). Phạm vi Sprint 3: trả hàng không OTP, tài xế là dữ liệu danh mục, quản lý xác nhận trạng thái chuyến.

Kết quả lượt **RUN-20261207-02** trên `develop` `9ee6169` (07/12/2026, CSDL tạo mới + seed): **4/4 kịch bản Pass, 46/46 bước Pass**. Người soạn và chạy: Mạnh.

## Tổng hợp

| Mã | Kịch bản | User story | Số bước | Kết quả |
|---|---|---|---|---|
| [E2E-01](#e2e-01) | Luồng chuẩn bến → bến có thu hộ, đối soát khớp | US-01, 13, 14, 15, 19, 21, 22, 23, 24, 25, 27, 29, 33, 34, 38, 39, 40 | 22 | **Pass** (22/22) |
| [E2E-02](#e2e-02) | Người nhận không đến lấy → cho trả lại → hoàn hàng về bến gửi | US-29, 30, 31, 32, 39 | 8 | **Pass** (8/8) |
| [E2E-03](#e2e-03) | Sự cố hàng hư hỏng khi đang chạy → xử lý → tiếp tục giao | US-35, 36, 37, 25, 27, 29, 39 | 10 | **Pass** (10/10) |
| [E2E-04](#e2e-04) | Đối soát tiền thu hộ bị lệch và phân quyền theo vai trò | US-33, 34, 06, 04 | 6 | **Pass** (6/6) |

## Cách chạy

- **Thủ công** (theo [kế hoạch kiểm thử](test-plan.md#4-mức-và-loại-kiểm-thử)): mở 3 cửa sổ Chrome (một cửa sổ ẩn danh cho khách), đăng nhập `staff@example.com` và `manager@example.com`, làm lần lượt từng bước trong bảng. Cột "Kết quả mong đợi" là điều phải thấy trên màn hình.
- **Tự động** (cách đã dùng ở lượt này): `node docs/testing/scripts/e2e-cases.mjs <thư-mục-kết-quả>`. Playwright bấm đúng các nút như người dùng, chụp ảnh sau mỗi bước, rồi đối chiếu trạng thái đơn/chuyến qua API. Bước nào Fail thì các bước sau của kịch bản ghi Blocked.
- Điều kiện trước của E2E-02 – 04 (đơn đã tới bến, chuyến đang chạy…) do script tạo bằng API theo đúng các bước của E2E-01, để mỗi kịch bản tập trung vào phần riêng của nó.

<a id="e2e-01"></a>
## E2E-01 – Luồng chuẩn bến → bến có thu hộ, đối soát khớp

| Mục | Nội dung |
|---|---|
| Mục tiêu | Một đơn đi trọn từ lúc khách đăng ký, đặt đơn trên web đến khi người nhận lấy hàng tại bến nhận, tiền thu hộ được đối soát khớp. |
| User story | US-01, 13, 14, 15, 19, 21, 22, 23, 24, 25, 27, 29, 33, 34, 38, 39, 40 |
| Điều kiện trước | CSDL đã seed (bến HN-01, HCM-01, tuyến HN-HCM, bảng giá). Có một xe sẵn sàng và một tài xế đang hoạt động, thêm qua Danh mục. |
| Dữ liệu lượt chạy | vehicle: `51C-803.05`; driver: `Pham Van Lai 80305`; tripCode: `E2E-HN-HCM-80307`; trackingCode: `HT20261207891017` |
| Thời gian | 18:41:20 – 18:42:40 UTC, 07/12/2026 |
| Kết quả | **Pass** – 22/22 bước |

| Bước | Vai trò | Web | Thao tác | Kết quả mong đợi | Kết quả thực tế | Ảnh | Trạng thái |
|---|---|---|---|---|---|---|---|
| <a id="e2e-01s01"></a>S01 | Khách hàng | web-customer | Mở #/dang-ky, nhập họ tên, SĐT mới, mật khẩu, nhập lại mật khẩu; bấm Đăng ký | Tạo tài khoản và tự đăng nhập; menu hiện tên khách | Đăng ký xong, chuyển sang #/don-hang, hiện tên "Nguyen Thi Gui" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S01_20261207_dang-ky.png) | **Pass** |
| <a id="e2e-01s02"></a>S02 | Khách hàng | web-customer | Mở Gửi hàng: bến gửi Bến xe Hà Nội → bến nhận Miền Đông; người nhận Tran Van Nhan; 1 kiện 2 kg; COD 250.000; Hỏa tốc; bấm Tạo đơn | Khung cước hiện 81.000 đ (30.000 + 12.000 × 2 = 54.000; × 1,5 = 81.000) + phí COD 10.000 = 91.000 đ; tạo xong hiện mã vận đơn HT… | Khung cước hiện 91.000 đ; tạo đơn HT20261207891017, trạng thái PENDING_RECEIPT, cước 91000 | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S02_20261207_tao-don.png) | **Pass** |
| <a id="e2e-01s03"></a>S03 | Khách hàng | web-customer | Bấm Xem đơn | Chi tiết đơn: "Chờ mang hàng ra bến", thanh hành trình ở chặng Tạo đơn | Hiện "Chờ mang hàng ra bến" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S03_20261207_cho-mang-ra-ben.png) | **Pass** |
| <a id="e2e-01s04"></a>S04 | Nhân viên quầy (bến HN) | web-admin | Khách mang hàng ra quầy. Quản lý đơn hàng → tìm mã vận đơn → Tiếp nhận; nhập khối lượng thực tế 2,5 kg; Xác nhận tiếp nhận | Thông báo cước chính thức; đơn "Đã tiếp nhận" (RECEIVED); cước tính lại theo 2,5 kg | "Đã tiếp nhận. Cước chính thức: 109.000 đ"; đơn RECEIVED, 2500 g, cước 91000 → 109000 | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S04_20261207_tiep-nhan.png) | **Pass** |
| <a id="e2e-01s05"></a>S05 | Khách hàng | web-customer | Tải lại chi tiết đơn | "Bến gửi đã nhận hàng"; có thông báo mới trên menu | Hiện "Bến gửi đã nhận hàng" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S05_20261207_ben-gui-da-nhan.png) | **Pass** |
| <a id="e2e-01s06"></a>S06 | Quản lý | web-admin | Chuyến xe → Tạo chuyến: tuyến HN-HCM, mã E2E-HN-HCM-80307, xe 51C-803.05, tài xế Pham Van Lai 80305, giờ khởi hành/đến dự kiến; bấm Tạo | Chuyến mới "Đã lên kế hoạch" (PLANNED) trong danh sách, đúng tuyến, xe, tài xế | Chuyến E2E-HN-HCM-80307 PLANNED, xe 51C-803.05, tài xế Pham Van Lai 80305 | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S06_20261207_tao-chuyen.png) | **Pass** |
| <a id="e2e-01s07"></a>S07 | Quản lý | web-admin | Mở phiếu kê của chuyến → chọn đơn vừa tiếp nhận trong ô "Chọn đơn đã tiếp nhận, cùng tuyến" → Thêm | Phiếu kê có 1 kiện "Chờ xếp"; đơn chuyển WAITING_FOR_DISPATCH | Phiếu kê có kiện "Chờ xếp"; đơn WAITING_FOR_DISPATCH | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S07_20261207_gan-don-phieu-ke.png) | **Pass** |
| <a id="e2e-01s08"></a>S08 | Khách hàng | web-customer | Tải lại chi tiết đơn | "Chờ xuất bến" | Hiện "Chờ xuất bến" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S08_20261207_cho-xuat-ben.png) | **Pass** |
| <a id="e2e-01s09"></a>S09 | Quản lý | web-admin | Đóng phiếu kê; ở dòng chuyến bấm "Bắt đầu xếp hàng" → Đồng ý | Chuyến "Đang xếp hàng" (BOARDING); nút kế tiếp là "Xuất bến" | Chuyến BOARDING | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S09_20261207_bat-dau-xep-hang.png) | **Pass** |
| <a id="e2e-01s10"></a>S10 | Quản lý | web-admin | Thử bấm "Xuất bến" khi chưa xếp kiện nào | Bị từ chối: phiếu kê chưa xếp đủ (MANIFEST_NOT_READY); chuyến vẫn BOARDING | Thông báo "Tất cả kiện trong manifest phải được xác nhận LOADED trước khi xuất bến"; chuyến BOARDING | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S10_20261207_xuat-ben-khi-chua-xep.png) | **Pass** |
| <a id="e2e-01s11"></a>S11 | Nhân viên quầy (bến HN) | web-admin | Chuyến xe → mở phiếu kê → bấm "Xếp lên xe" ở kiện | Kiện "Đã xếp", tiến độ Đã xếp 1/1 | Tiến độ 1/1, kiện "Đã xếp" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S11_20261207_xep-kien.png) | **Pass** |
| <a id="e2e-01s12"></a>S12 | Quản lý | web-admin | Bấm "Xuất bến" → Đồng ý | Chuyến "Đã xuất bến" (DISPATCHED); theo US-24 đơn chỉ sang "Đang vận chuyển" khi xe bắt đầu chạy, nên đơn vẫn WAITING_FOR_DISPATCH | Chuyến DISPATCHED; đơn WAITING_FOR_DISPATCH | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S12_20261207_xuat-ben.png) | **Pass** |
| <a id="e2e-01s13"></a>S13 | Quản lý | web-admin | Xe lăn bánh: bấm "Bắt đầu chạy" → Đồng ý | Chuyến "Đang chạy" (IN_TRANSIT), ghi giờ xuất bến thực tế; đơn IN_TRANSIT | Chuyến IN_TRANSIT, xuất bến thực tế 2026-12-07T18:42:05.517Z; đơn IN_TRANSIT | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S13_20261207_bat-dau-chay.png) | **Pass** |
| <a id="e2e-01s14"></a>S14 | Khách hàng | web-customer | Tải lại chi tiết đơn | "Đang vận chuyển"; hành trình ở chặng Vận chuyển | Hiện "Đang vận chuyển" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S14_20261207_dang-van-chuyen.png) | **Pass** |
| <a id="e2e-01s15"></a>S15 | Quản lý | web-admin | Xe tới bến HCM: bấm "Xác nhận đến bến" → Đồng ý | Chuyến "Đã đến bến" (ARRIVED) | Chuyến ARRIVED | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S15_20261207_den-ben.png) | **Pass** |
| <a id="e2e-01s16"></a>S16 | Nhân viên quầy (bến HCM) | web-admin | Mở phiếu kê → bấm "Dỡ xuống" ở kiện | Kiện "Đã dỡ"; đơn AT_DESTINATION | Kiện "Đã dỡ"; đơn AT_DESTINATION | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S16_20261207_do-kien.png) | **Pass** |
| <a id="e2e-01s17"></a>S17 | Khách hàng | web-customer | Tải lại chi tiết đơn | "Đã đến bến nhận" | Hiện "Đã đến bến nhận" | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S17_20261207_da-den-ben-nhan.png) | **Pass** |
| <a id="e2e-01s18"></a>S18 | Nhân viên quầy (bến HCM) | web-admin | Người nhận tới quầy. Quản lý đơn hàng → tìm đơn → Trả hàng → Bắt đầu trả hàng; nhập tên người nhận, COD 250.000 → Xác nhận đã trả hàng | Hộp thoại 2 bước, không có OTP; đơn DELIVERED; sinh giao dịch COD 250.000 "Chờ đối soát" | Đơn DELIVERED; không có chữ OTP; giao dịch COD 250000 PENDING_REMITTANCE | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S18_20261207_tra-hang.png) | **Pass** |
| <a id="e2e-01s19"></a>S19 | Khách hàng | web-customer | Tải lại chi tiết đơn; mở Thông báo | "Người nhận đã lấy hàng", hành trình đủ 5 chặng; có thông báo về đơn | Hiện "Người nhận đã lấy hàng"; trang Thông báo có 3 thông báo nhắc mã HT20261207891017 | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S19_20261207_nguoi-nhan-da-lay.png) | **Pass** |
| <a id="e2e-01s20"></a>S20 | Quản lý | web-admin | Tiền thu hộ (COD) → Đối soát theo chuyến → chọn chuyến; nhập số tiền đếm được 250.000 → Đối soát | "Đối soát khớp"; giao dịch chuyển "Đã đối soát" | Phiếu đối soát MATCHED, chênh lệch 0 | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S20_20261207_doi-soat-khop.png) | **Pass** |
| <a id="e2e-01s21"></a>S21 | Quản lý | web-admin | Chuyến xe → bấm "Hoàn thành chuyến" → Đồng ý | Chuyến "Hoàn thành" (COMPLETED); xe trở lại "Sẵn sàng" | Chuyến COMPLETED; xe AVAILABLE | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S21_20261207_hoan-thanh-chuyen.png) | **Pass** |
| <a id="e2e-01s22"></a>S22 | Người bất kỳ (không đăng nhập) | web-customer | Trang chủ → nhập mã vận đơn → Tra cứu | "Người nhận đã lấy hàng"; tên người nhận bị che; không lộ SĐT | Hiện "Người nhận đã lấy hàng"; tên người nhận đã che; không lộ SĐT | [Ảnh](artifacts/RUN-20261207-02/E2E-01.S22_20261207_tra-cuu-cong-khai.png) | **Pass** |

<a id="e2e-02"></a>
## E2E-02 – Người nhận không đến lấy → cho trả lại → hoàn hàng về bến gửi

| Mục | Nội dung |
|---|---|
| Mục tiêu | Trả hàng không thành công hai lần; quản lý cho trả lại lần đầu, lần sau quyết định hoàn hàng; đơn kết thúc ở "Đã hoàn", không phát sinh tiền thu hộ. |
| User story | US-29, 30, 31, 32, 39 |
| Điều kiện trước | Đơn COD 300.000 đã đến bến nhận (AT_DESTINATION), đi qua các bước như E2E-01 S04–S15 (script tạo sẵn). |
| Dữ liệu lượt chạy | trackingCode: `HT20261207284183`; tripCode: `E2E-HN-HCM-80310` |
| Thời gian | 18:42:40 – 18:43:03 UTC, 07/12/2026 |
| Kết quả | **Pass** – 8/8 bước |

| Bước | Vai trò | Web | Thao tác | Kết quả mong đợi | Kết quả thực tế | Ảnh | Trạng thái |
|---|---|---|---|---|---|---|---|
| <a id="e2e-02s01"></a>S01 | Nhân viên quầy (bến HCM) | web-admin | Tìm đơn → Trả hàng → Bắt đầu trả hàng → bấm "Người nhận không nhận được hàng?" → chọn "Người nhận không đến lấy / không liên lạc được" → Ghi nhận không trả được | Đơn "Trả hàng thất bại" (DELIVERY_FAILED); nhân viên không thấy nút Cho trả lại / Hoàn hàng | Đơn DELIVERY_FAILED; dòng đơn của nhân viên không có nút Cho trả lại/Hoàn hàng | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S01_20261207_tra-hang-that-bai.png) | **Pass** |
| <a id="e2e-02s02"></a>S02 | Khách hàng | web-customer | Mở chi tiết đơn | "Chưa trả được hàng" | Hiện "Chưa trả được hàng" | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S02_20261207_chua-tra-duoc.png) | **Pass** |
| <a id="e2e-02s03"></a>S03 | Quản lý | web-admin | Tìm đơn → bấm "Cho trả lại" → ghi chú "Da goi lai nguoi nhan, hen chieu nay" → Cho trả lại | Đơn về "Đang trả tại quầy" (OUT_FOR_DELIVERY) | Đơn OUT_FOR_DELIVERY | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S03_20261207_cho-tra-lai.png) | **Pass** |
| <a id="e2e-02s04"></a>S04 | Nhân viên quầy (bến HCM) | web-admin | Hết giờ hẹn người nhận vẫn không đến. Trả hàng → "Người nhận không nhận được hàng?" → "Người nhận từ chối nhận hàng" → Ghi nhận không trả được | Đơn lại DELIVERY_FAILED | Đơn DELIVERY_FAILED | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S04_20261207_that-bai-lan-2.png) | **Pass** |
| <a id="e2e-02s05"></a>S05 | Quản lý | web-admin | Tìm đơn → "Hoàn hàng" → lý do "Nguoi nhan tu choi" → Hoàn hàng | Đơn "Đang hoàn" (RETURNING) | Đơn RETURNING | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S05_20261207_hoan-hang.png) | **Pass** |
| <a id="e2e-02s06"></a>S06 | Khách hàng | web-customer | Mở chi tiết đơn | "Đang hoàn về bến gửi" | Hiện "Đang hoàn về bến gửi" | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S06_20261207_dang-hoan.png) | **Pass** |
| <a id="e2e-02s07"></a>S07 | Quản lý | web-admin | Hàng về bến gửi, người gửi nhận lại. Tìm đơn → "Đã hoàn về" → ghi chú xác nhận → Xác nhận | Đơn "Đã hoàn" (RETURNED); không có giao dịch COD nào của đơn | Đơn RETURNED; 0 giao dịch COD | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S07_20261207_da-hoan-ve.png) | **Pass** |
| <a id="e2e-02s08"></a>S08 | Khách hàng | web-customer | Mở chi tiết đơn | "Đã hoàn về bến gửi"; dòng thời gian có 2 lần không trả được, cho trả lại, hoàn hàng | Hiện "Đã hoàn về bến gửi"; 11 mốc trong lịch sử đơn | [Ảnh](artifacts/RUN-20261207-02/E2E-02.S08_20261207_da-hoan.png) | **Pass** |

<a id="e2e-03"></a>
## E2E-03 – Sự cố hàng hư hỏng khi đang chạy → xử lý → tiếp tục giao

| Mục | Nội dung |
|---|---|
| Mục tiêu | Quản lý báo sự cố cho một đơn trên chuyến đang chạy; đơn bị tạm giữ, khách thấy trạng thái; xử lý xong đơn tiếp tục và người nhận lấy được hàng. |
| User story | US-35, 36, 37, 25, 27, 29, 39 |
| Điều kiện trước | Chuyến có 2 đơn đang chạy (IN_TRANSIT), không thu hộ (script tạo sẵn như E2E-01 S04–S13). |
| Dữ liệu lượt chạy | trackingCode: `HT20261207328538 (sự cố), HT20261207996963`; tripCode: `E2E-HN-HCM-80313` |
| Thời gian | 18:43:03 – 18:43:38 UTC, 07/12/2026 |
| Kết quả | **Pass** – 10/10 bước |

| Bước | Vai trò | Web | Thao tác | Kết quả mong đợi | Kết quả thực tế | Ảnh | Trạng thái |
|---|---|---|---|---|---|---|---|
| <a id="e2e-03s01"></a>S01 | Quản lý | web-admin | Sự cố → Báo sự cố: loại "Hàng hư hỏng", mức độ mặc định, chuyến E2E-HN-HCM-80313, đơn HT20261207328538, mô tả "Thung hang bi bep do xe phanh gap" → Báo sự cố | Thông báo đơn chuyển "Tạm giữ do sự cố"; sự cố "Mới báo" đầu bảng; đơn INCIDENT_HOLD, đơn kia vẫn IN_TRANSIT | "Đăng nhập thành công"; đơn sự cố INCIDENT_HOLD, đơn còn lại IN_TRANSIT; sự cố OPEN | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S01_20261207_bao-su-co.png) | **Pass** |
| <a id="e2e-03s02"></a>S02 | Hệ thống | API | Kiểm tra thông báo của quản lý (GET /notifications; web quản trị chưa có màn hình thông báo) | Có thông báo "Có sự cố vận hành mới" gắn với sự cố vừa báo | Thông báo "Có sự cố vận hành mới", nội dung "Thung hang bi bep do xe phanh gap", gắn với sự cố vừa báo | — | **Pass** |
| <a id="e2e-03s03"></a>S03 | Khách hàng | web-customer | Mở chi tiết đơn HT20261207328538 | "Tạm giữ để kiểm tra" | Hiện "Tạm giữ để kiểm tra" | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S03_20261207_tam-giu.png) | **Pass** |
| <a id="e2e-03s04"></a>S04 | Quản lý | web-admin | Bấm vào sự cố → Trạng thái mới "Đang xử lý" → Lưu | Sự cố "Đang xử lý"; đơn vẫn tạm giữ | Sự cố IN_PROGRESS | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S04_20261207_dang-xu-ly.png) | **Pass** |
| <a id="e2e-03s05"></a>S05 | Quản lý | web-admin | Thử lưu "Đã xử lý" mà không ghi cách xử lý | Báo "Ghi cách đã xử lý"; sự cố không đổi | Lỗi "Ghi cách đã xử lý"; sự cố IN_PROGRESS | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S05_20261207_thieu-cach-xu-ly.png) | **Pass** |
| <a id="e2e-03s06"></a>S06 | Quản lý | web-admin | Nhập cách xử lý "Dong goi lai, hang con dung duoc", chọn "Tiếp tục vận chuyển" → Lưu | Sự cố "Đã xử lý"; đơn trở lại IN_TRANSIT (trạng thái trước sự cố) | Sự cố RESOLVED; đơn IN_TRANSIT | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S06_20261207_da-xu-ly.png) | **Pass** |
| <a id="e2e-03s07"></a>S07 | Quản lý | web-admin | Chuyến xe → "Xác nhận đến bến" → Đồng ý | Chuyến ARRIVED | Chuyến ARRIVED | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S07_20261207_den-ben.png) | **Pass** |
| <a id="e2e-03s08"></a>S08 | Nhân viên quầy (bến HCM) | web-admin | Mở phiếu kê → "Dỡ xuống" cả 2 kiện | Đã dỡ 2/2; cả 2 đơn AT_DESTINATION | Tiến độ dỡ 2/2, 2/2; đơn AT_DESTINATION, AT_DESTINATION | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S08_20261207_do-2-kien.png) | **Pass** |
| <a id="e2e-03s09"></a>S09 | Nhân viên quầy (bến HCM) | web-admin | Trả hàng đơn HT20261207328538: Bắt đầu trả hàng → tên người nhận → Xác nhận đã trả hàng | Đơn DELIVERED | Đơn DELIVERED | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S09_20261207_tra-hang.png) | **Pass** |
| <a id="e2e-03s10"></a>S10 | Khách hàng | web-customer | Mở chi tiết đơn HT20261207328538 | "Người nhận đã lấy hàng"; dòng thời gian có mốc tạm giữ và tiếp tục | Hiện "Người nhận đã lấy hàng"; lịch sử có mốc INCIDENT_HOLD (9 mốc) | [Ảnh](artifacts/RUN-20261207-02/E2E-03.S10_20261207_da-lay-hang.png) | **Pass** |

<a id="e2e-04"></a>
## E2E-04 – Đối soát tiền thu hộ bị lệch và phân quyền theo vai trò

| Mục | Nội dung |
|---|---|
| Mục tiêu | Chuyến có 2 đơn thu hộ đã giao; quản lý đếm tiền thiếu, hệ thống bắt ghi lý do và lập phiếu lệch chờ xem xét. Nhân viên quầy không xem được tiền thu hộ, khách không vào được web quản trị. |
| User story | US-33, 34, 06, 04 |
| Điều kiện trước | Chuyến đã đến bến với 2 đơn đã giao: COD 300.000 và 200.000 (script tạo sẵn như E2E-01 S04–S17). |
| Dữ liệu lượt chạy | trackingCode: `HT20261207842610, HT20261207917799`; tripCode: `E2E-HN-HCM-80316` |
| Thời gian | 18:43:38 – 18:43:51 UTC, 07/12/2026 |
| Kết quả | **Pass** – 6/6 bước |

| Bước | Vai trò | Web | Thao tác | Kết quả mong đợi | Kết quả thực tế | Ảnh | Trạng thái |
|---|---|---|---|---|---|---|---|
| <a id="e2e-04s01"></a>S01 | Quản lý | web-admin | Tiền thu hộ (COD) → tab Giao dịch, lọc theo chuyến | 2 giao dịch 300.000 và 200.000, trạng thái "Chờ đối soát" | Bảng có HT20261207842610, HT20261207917799; 200000 PENDING_REMITTANCE, 300000 PENDING_REMITTANCE | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S01_20261207_giao-dich-cod.png) | **Pass** |
| <a id="e2e-04s02"></a>S02 | Quản lý | web-admin | Tab Đối soát theo chuyến → chọn chuyến → nhập số tiền đếm được 480.000, để trống ghi chú → Đối soát | Tổng dự kiến 500.000 đ; báo phải ghi lý do khi lệch; chưa có phiếu | Tổng dự kiến 500.000 đ; lỗi "Số tiền lệch: ghi lý do"; 0 phiếu | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S02_20261207_lech-chua-ghi-ly-do.png) | **Pass** |
| <a id="e2e-04s03"></a>S03 | Quản lý | web-admin | Ghi chú "Thieu 20.000, tai xe tra lai tien thoi cho khach" → Đối soát | Cảnh báo "Lệch: phiếu chờ quản lý xem xét"; phiếu MISMATCH_PENDING_REVIEW, chênh lệch −20.000; giao dịch vẫn "Chờ đối soát" | Phiếu MISMATCH_PENDING_REVIEW, chênh lệch -20000; giao dịch PENDING_REMITTANCE | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S03_20261207_phieu-lech.png) | **Pass** |
| <a id="e2e-04s04"></a>S04 | Quản lý | web-admin | Kéo xuống bảng "Lịch sử đối soát của chuyến" ngay dưới form | Có phiếu của chuyến, nhãn "Lệch – chờ xem xét", ghi chú vừa nhập | Lịch sử có phiếu "Lệch – chờ xem xét", kèm ghi chú | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S04_20261207_lich-su-doi-soat.png) | **Pass** |
| <a id="e2e-04s05"></a>S05 | Nhân viên quầy | web-admin | Đăng nhập nhân viên, xem menu; gọi thử GET /cod/transactions bằng token nhân viên | Menu không có Tiền thu hộ (COD), Sự cố; API trả 403 | Menu: Trang chủ, Vận hành, Quản lý đơn hàng, Chuyến xe; API 403 FORBIDDEN | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S05_20261207_nhan-vien-khong-co-cod.png) | **Pass** |
| <a id="e2e-04s06"></a>S06 | Khách hàng | web-admin | Đăng nhập web quản trị bằng tài khoản khách | Bị từ chối, vẫn ở trang đăng nhập | Không vào được; thông báo "Trang này dành cho nhân viên bến và quản lý. Khách hàng vui lòng dùng web đặt hàng." | [Ảnh](artifacts/RUN-20261207-02/E2E-04.S06_20261207_khach-vao-quan-tri.png) | **Pass** |

## Ghi nhận khi chạy

| Bước | Ghi nhận | Xử lý |
|---|---|---|
| E2E-01.S10 | Thông báo lỗi khi xuất bến sớm hiện nguyên văn "Tất cả kiện trong manifest phải được xác nhận LOADED…", lộ từ kỹ thuật | Ghi lỗi [BUG-TRP-001](bug-log.md#bug-trp-001); bước vẫn Pass vì hệ thống chặn đúng |
| E2E-01.S07, S11, S16 | Ngăn phiếu kê ghi "Manifest", nút "Thêm vào manifest" | Thuộc [BUG-UI-001](bug-log.md#bug-ui-001) |
| E2E-01.S12 | Bấm "Xuất bến" thì chuyến sang *Đã xuất bến* nhưng đơn vẫn *Chờ xuất bến* tới khi bấm "Bắt đầu chạy" | Đúng tiêu chí US-24 ("khi xe chạy, mọi đơn sang Đang vận chuyển"), không phải lỗi. Khi demo nên bấm liền hai nút |
| E2E-03.S02 | Web quản trị chưa có màn hình thông báo; thông báo sự cố cho quản lý chỉ kiểm được qua API | Ghi vào mục "Chưa kiểm" của báo cáo; đề xuất cho phiên bản sau |
