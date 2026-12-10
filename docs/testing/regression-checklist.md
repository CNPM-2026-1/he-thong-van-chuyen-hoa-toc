# Checklist kiểm thử hồi quy

Danh sách những gì **phải chạy lại** sau mỗi lần sửa lỗi hoặc sửa code. Mỗi mục gom các case đã có (API, giao diện, bước E2E) theo vùng chức năng dễ bị ảnh hưởng. Mã theo [quy ước](test-conventions.md): `REG-<MODULE>-<NN>`.

## Cách dùng

1. Sửa lỗi ở module nào thì chạy lại các mục `REG-<MODULE>-xx` của module đó, cộng thêm mục ở cột "Chạy lại khi" có nhắc tới phần code vừa sửa.
2. Trước khi merge vào `develop` hoặc trước buổi demo: chạy **toàn bộ** checklist (các script tự động chạy hết trong khoảng 3 phút) và kịch bản [E2E-01](e2e-scenarios.md#e2e-01).
3. Ghi kết quả vào bảng "Lịch sử chạy hồi quy" ở cuối file; mục nào Fail thì mở lỗi mới hoặc mở lại lỗi cũ (Reopened) trong [danh sách lỗi](bug-log.md).
4. Lệnh chạy: `node docs/testing/scripts/api-cases.mjs <dir>`, `ui-cases.mjs <dir>`, `e2e-cases.mjs <dir>`; muốn chạy riêng thì đặt biến `ONLY`, ví dụ `ONLY="^DLV-" node docs/testing/scripts/api-cases.mjs <dir>`.

## Kết quả lượt RUN-20261207-02

Chạy ngày 07/12/2026 trên `develop` `9ee6169`, CSDL tạo mới + seed, chạy lại toàn bộ bộ API (105/105), giao diện (24/25) và E2E (4/4). Đây là vòng 2, chạy sau [RUN-20261207-01](test-execution-report.md), để lấy mốc cho các lần hồi quy sau.

**26/27 mục Pass.** Mục Fail duy nhất là lỗi giao diện đã biết, đang chờ sửa.

| Mã | Nội dung kiểm | Chạy lại khi | Case chạy lại | Kết quả |
|---|---|---|---|---|
| <a id="reg-auth-01"></a>REG-AUTH-01 | Đăng nhập đúng/sai; sai mật khẩu và tài khoản không tồn tại báo cùng một câu | Sửa `auth`, guard, cấu hình JWT | `AUTH-02-xx` (4 case), [UI-KH03-01](cases/UI-test-cases.md#ui-kh03-01) | **Pass** (5/5) |
| <a id="reg-auth-02"></a>REG-AUTH-02 | Tài khoản bị khóa và tài khoản tài xế cũ không đăng nhập được | Sửa `auth`, `users`, migration vai trò | `AUTH-05-xx` (2 case), [AUTH-02-04](cases/AUTH-test-cases.md#auth-02-04) | **Pass** (3/3) |
| <a id="reg-auth-03"></a>REG-AUTH-03 | Phân quyền tạo tài khoản: quản lý chỉ tạo STAFF, admin tạo mọi vai trò, không còn DRIVER | Sửa `users`, trang Tài khoản | `AUTH-04-xx` (3 case), [UI-QT16-01](cases/UI-test-cases.md#ui-qt16-01) | **Pass** (4/4) |
| <a id="reg-auth-04"></a>REG-AUTH-04 | Menu và quyền theo vai trò; khách không vào được web quản trị | Sửa menu web-admin, `RolesGuard` | `AUTH-06-xx` (2 case), [UI-QT01-01](cases/UI-test-cases.md#ui-qt01-01), [UI-QT02-01](cases/UI-test-cases.md#ui-qt02-01), [UI-QT02-02](cases/UI-test-cases.md#ui-qt02-02), [E2E-04.S05 – S06](e2e-scenarios.md#e2e-04s05) | 07/12: **Pass** (7/7) · 09/12: UI-QT01-01 **Fail**, [BUG-UI-002](bug-log.md#bug-ui-002) · 10/12: UI-QT01-01 **Pass** sau `4f427e3` ([RUN-20261210-01](artifacts/RUN-20261210-01/)) |
| <a id="reg-cat-01"></a>REG-CAT-01 | Tài xế là dữ liệu danh mục; trùng SĐT/GPLX bị chặn; form không có ô tài khoản | Sửa `drivers`, trang Tài xế | [CAT-10-01](cases/CAT-test-cases.md#cat-10-01), [CAT-10-02](cases/CAT-test-cases.md#cat-10-02), [CAT-10-03](cases/CAT-test-cases.md#cat-10-03), [UI-QT15-01](cases/UI-test-cases.md#ui-qt15-01) | **Pass** (4/4) |
| <a id="reg-cat-02"></a>REG-CAT-02 | Xe bảo dưỡng, tài xế ngừng hoạt động không lập chuyến được | Sửa `trips` (kiểm tra xe/tài xế), sửa [BUG-CAT-001](bug-log.md#bug-cat-001) | [CAT-09-02](cases/CAT-test-cases.md#cat-09-02), [CAT-10-04](cases/CAT-test-cases.md#cat-10-04) | **Pass** (2/2) |
| <a id="reg-ord-01"></a>REG-ORD-01 | Tính cước đúng bảng giá (cơ bản, theo kg, hỏa tốc, phí COD); tuyến không có giá bị chặn | Sửa `pricing`, bảng giá seed | `ORD-12-xx` (3 case), [UI-KH01-01](cases/UI-test-cases.md#ui-kh01-01) | **Pass** (4/4) |
| <a id="reg-ord-02"></a>REG-ORD-02 | Khách tạo đơn, nhận mã vận đơn; tuyến không tồn tại bị chặn | Sửa `orders`, trang Gửi hàng | `ORD-13-xx` (4 case), `ORD-15-xx` (1 case), [UI-KH05-01](cases/UI-test-cases.md#ui-kh05-01), [E2E-01.S02](e2e-scenarios.md#e2e-01s02) | **Pass** (7/7) |
| <a id="reg-ord-03"></a>REG-ORD-03 | Hủy đơn đúng điều kiện (khách: chưa tiếp nhận) | Sửa luồng hủy đơn | `ORD-17-xx` (4 case), [UI-KH08-02](cases/UI-test-cases.md#ui-kh08-02) | **Pass** (5/5) |
| <a id="reg-rcv-01"></a>REG-RCV-01 | Tiếp nhận tại quầy, cân lại tính lại cước, sai bến bị chặn | Sửa `orders/receipt`, hộp thoại Tiếp nhận | `RCV-19-xx` (3 case), [UI-QT05-01](cases/UI-test-cases.md#ui-qt05-01), [E2E-01.S04](e2e-scenarios.md#e2e-01s04) | **Pass** (5/5) |
| <a id="reg-rcv-02"></a>REG-RCV-02 | Gửi trùng yêu cầu không tạo dữ liệu trùng (Idempotency-Key) | Sửa `IdempotencyService` hoặc interceptor | `RCV-20-xx` (2 case) | **Pass** (2/2) |
| <a id="reg-trp-01"></a>REG-TRP-01 | Lập chuyến, chống trùng lịch xe/tài xế, chỉ quản lý lập | Sửa `trips` | `TRP-21-xx` (3 case), [E2E-01.S06](e2e-scenarios.md#e2e-01s06) | **Pass** (4/4) |
| <a id="reg-trp-02"></a>REG-TRP-02 | Gán đơn vào phiếu kê: đúng tuyến, đúng trạng thái, chỉ quản lý | Sửa `manifest` | `TRP-22-xx` (4 case), [E2E-01.S07](e2e-scenarios.md#e2e-01s07) | **Pass** (5/5) |
| <a id="reg-trp-03"></a>REG-TRP-03 | Không xuất bến khi còn kiện chưa xếp; chỉ quản lý đổi trạng thái chuyến | Sửa `trips` (chuyển trạng thái), trang Chuyến xe | `TRP-23-xx` (1 case), `TRP-24-xx` (4 case), [UI-QT10-01](cases/UI-test-cases.md#ui-qt10-01), [UI-QT11-01](cases/UI-test-cases.md#ui-qt11-01), [UI-QT12-01](cases/UI-test-cases.md#ui-qt12-01), [E2E-01.S09 – S13](e2e-scenarios.md#e2e-01s09) | **Pass** (13/13) |
| <a id="reg-trp-04"></a>REG-TRP-04 | Dỡ kiện chỉ khi chuyến đã đến; kiện thất lạc tự tạo sự cố, đơn tạm giữ | Sửa `manifest` (UNLOADED, MISSING, DAMAGED) | `TRP-25-xx` (2 case), `TRP-26-xx` (1 case), [E2E-01.S15 – S16](e2e-scenarios.md#e2e-01s15) | **Pass** (5/5) |
| <a id="reg-trp-05"></a>REG-TRP-05 | Nhãn phiếu kê tiếng Việt như wireframe | Sau khi sửa [BUG-UI-001](bug-log.md#bug-ui-001) | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02-0912) | **Pass** (1/1) ở RUN-20261209-02 (07/12: Fail, [BUG-UI-001](bug-log.md#bug-ui-001)) |
| <a id="reg-dlv-01"></a>REG-DLV-01 | Trả hàng 2 bước không OTP; COD đúng thì DELIVERED và sinh giao dịch; API OTP cũ đã gỡ | Sửa `delivery`, hộp thoại Trả hàng | `DLV-27-xx` (3 case), [DLV-29-01](cases/DLV-test-cases.md#dlv-29-01), [DLV-29-03](cases/DLV-test-cases.md#dlv-29-03), [DLV-29-04](cases/DLV-test-cases.md#dlv-29-04), [UI-QT06-01](cases/UI-test-cases.md#ui-qt06-01), [E2E-01.S18](e2e-scenarios.md#e2e-01s18) | **Pass** (8/8) |
| <a id="reg-dlv-02"></a>REG-DLV-02 | Nhập sai COD bị chặn, đơn giữ nguyên | Sửa kiểm tra COD | [DLV-29-02](cases/DLV-test-cases.md#dlv-29-02), [DLV-29-05](cases/DLV-test-cases.md#dlv-29-05), [UI-QT06-02](cases/UI-test-cases.md#ui-qt06-02) | **Pass** (3/3) |
| <a id="reg-dlv-03"></a>REG-DLV-03 | Trả không thành → cho trả lại → hoàn hàng → đã hoàn | Sửa `delivery` (failed/retry/return) | `DLV-30-xx` (1 case), `DLV-31-xx` (2 case), `DLV-32-xx` (2 case), [E2E-02](e2e-scenarios.md#e2e-02) | **Pass** (6/6) |
| <a id="reg-cod-01"></a>REG-COD-01 | Chỉ quản lý xem giao dịch COD | Sửa `cod`, menu web-admin | `COD-33-xx` (2 case), [E2E-04.S01](e2e-scenarios.md#e2e-04s01), [E2E-04.S05](e2e-scenarios.md#e2e-04s05) | **Pass** (4/4) |
| <a id="reg-cod-02"></a>REG-COD-02 | Đối soát khớp; lệch bắt buộc ghi lý do, lập phiếu chờ xem xét; có lịch sử | Sửa `cod/reconciliations`, trang COD | `COD-34-xx` (4 case), [UI-QT14-01](cases/UI-test-cases.md#ui-qt14-01), [E2E-01.S20](e2e-scenarios.md#e2e-01s20), [E2E-04.S02 – S04](e2e-scenarios.md#e2e-04s02) | **Pass** (9/9) |
| <a id="reg-inc-01"></a>REG-INC-01 | Báo sự cố, đơn tạm giữ, quản lý nhận thông báo | Sửa `incidents`, `notifications`, trang Sự cố | `INC-35-xx` (5 case), `INC-37-xx` (1 case), [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01), [E2E-03.S01 – S03](e2e-scenarios.md#e2e-03s01) | **Pass** (10/10) |
| <a id="reg-inc-02"></a>REG-INC-02 | Cập nhật, đóng sự cố; xử lý xong khôi phục trạng thái đơn | Sửa `incidents` (cập nhật trạng thái) | `INC-36-xx` (3 case), [E2E-03.S04 – S10](e2e-scenarios.md#e2e-03s04) | **Pass** (10/10) |
| <a id="reg-trk-01"></a>REG-TRK-01 | Tra cứu công khai che tên, không lộ SĐT người nhận | Sửa `public/tracking`, trang Tra cứu | `TRK-38-xx` (4 case), [UI-KH02-01](cases/UI-test-cases.md#ui-kh02-01), [UI-KH02-02](cases/UI-test-cases.md#ui-kh02-02), [UI-KH02-03](cases/UI-test-cases.md#ui-kh02-03), [E2E-01.S22](e2e-scenarios.md#e2e-01s22) | **Pass** (8/8) |
| <a id="reg-trk-02"></a>REG-TRK-02 | Chi tiết đơn, dòng thời gian, thông báo của khách; nhãn "Chờ xuất bến" | Sửa `tracking`, `notifications`, web khách | `TRK-39-xx` (7 case), `TRK-40-xx` (7 case), [UI-KH07-01](cases/UI-test-cases.md#ui-kh07-01), [UI-KH08-01](cases/UI-test-cases.md#ui-kh08-01), [UI-KH08-03](cases/UI-test-cases.md#ui-kh08-03), [UI-KH08-04](cases/UI-test-cases.md#ui-kh08-04), [UI-KH09-01](cases/UI-test-cases.md#ui-kh09-01), [UI-KH09-02](cases/UI-test-cases.md#ui-kh09-02), `scripts/realtime-probe.mjs`, [E2E-01.S03](e2e-scenarios.md#e2e-01s03), [E2E-01.S19](e2e-scenarios.md#e2e-01s19) | **Pass** (lượt 09/12: 14 case TRK + 4 case UI + probe 11/11; E2E chưa chạy lại) |
| <a id="reg-sta-01"></a>REG-STA-01 | Số liệu dashboard và thống kê; nhân viên không xem được | Sửa `statistics`, Dashboard | `STA-42-xx` (2 case), `STA-43-xx` (2 case) | **Pass** (4/4) |
| <a id="reg-ui-01"></a>REG-UI-01 | Web khách hiển thị gọn trên điện thoại 360, 390, 412 px theo [checklist điện thoại](mobile-ui-checklist.md) | Sửa CSS, bố cục web khách | [UI-KH00-01](cases/UI-test-cases.md#ui-kh00-01) … [UI-KH00-09](cases/UI-test-cases.md#ui-kh00-09), [UI-KH04-01](cases/UI-test-cases.md#ui-kh04-01) | **Pass** (10/10) ở RUN-20261209-02 |

## Lịch sử chạy hồi quy

| Lượt | Ngày | Build | Lý do chạy | Kết quả | Người chạy |
|---|---|---|---|---|---|
| RUN-20261207-02 | 07/12/2026 | `9ee6169` | Mốc ban đầu sau PR #6 (phạm vi Sprint 3) | 26/27 mục Pass; REG-TRP-05 Fail ([BUG-UI-001](bug-log.md#bug-ui-001)) | Phụ trách từng module |
| RUN-20261209-01/02 | 09/12/2026 | `4ff725e` → `6f88f83` | Kiểm thử lại BUG-TRK-002, BUG-TRK-003 (PR #8) và BUG-UI-001; kiểm tra điện thoại sau khi sửa BUG-UI-003 – 005 | REG-TRK-01, REG-TRK-02, REG-TRP-05, REG-UI-01 **Pass**; REG-AUTH-04 **Fail** ([BUG-UI-002](bug-log.md#bug-ui-002), do 2 commit 08/12 trên `develop`). Chưa chạy lại E2E-01, REG-TRP-03 | Ninh |
| | | | Còn phải chạy: sau khi sửa BUG-TRP-001 → REG-TRP-03; sau khi sửa BUG-UI-002 → REG-AUTH-04, E2E-04; trước demo chạy lại E2E-01 trên bản `develop` cuối | | |
