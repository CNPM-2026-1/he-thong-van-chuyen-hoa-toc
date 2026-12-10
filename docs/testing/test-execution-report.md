# Báo cáo chạy kiểm thử – RUN-20261207-01

Lượt chạy ngày **07/12/2026** trên `develop` **`9ee6169`** (merge PR #6, phạm vi Sprint 3: bỏ OTP – PB-34, bỏ vai trò tài xế – PB-35). Người chạy: phụ trách từng module theo [kế hoạch kiểm thử](test-plan.md#31-trong-phạm-vi) (AUTH – Việt; CAT, RCV – Thành; ORD, E2E – Mạnh; TRP – Linh; DLV – Kiên; COD, INC – Vinh; TRK, UI – Ninh; STA – Hùng). Tổng hợp báo cáo: Kiên.

## Tóm tắt

| Loại | Số case | Pass | Fail | Blocked | Ghi chú |
|---|---|---|---|---|---|
| Test case API theo module | 105 | 105 | 0 | 0 | [10 file](cases/) theo module AUTH … STA |
| Test case giao diện | 25 | 24 | 1 | 0 | [UI-test-cases.md](cases/UI-test-cases.md); 1 Fail: [BUG-UI-001](bug-log.md#bug-ui-001) |
| Unit test backend (Jest) | 61 | 61 | 0 | 0 | 9 file `*.spec.ts`; CI PR #6 cũng đạt |
| **Tổng** | **191** | **190** | **1** | **0** | |

Không có case nào ở trạng thái Not Run trong phạm vi lượt này. Các case Pass đều có kết quả thực tế ghi lại (mã HTTP, mã lỗi, trạng thái đơn/chuyến sau thao tác) hoặc ảnh chụp.

## Môi trường

| Thành phần | Cấu hình lượt này |
|---|---|
| Mã nguồn | `develop` `9ee6169`; backend chạy bản build (`npm run build` → `node dist/main.js`) |
| CSDL | PostgreSQL 16.15, tạo mới, chạy 8 migration và seed ngay trước lượt chạy |
| Web | `web-admin` :5173, `web-customer` :5174, Vite 6, gọi backend thật |
| Công cụ | Node 22, script `fetch` cho API; Playwright 1.63 + Chromium cho giao diện; Jest cho unit test |
| Không dùng | MinIO (API Media không nằm trong lượt này, xem mục Chưa kiểm) |

## Kết quả theo module

| Module | Chức năng | User story | Số case | Pass | Fail | Blocked |
|---|---|---|---|---|---|---|
| [AUTH](cases/AUTH-test-cases.md) | Tài khoản, xác thực, phân quyền | US-01 – 06 | 17 | 17 | 0 | 0 |
| [CAT](cases/CAT-test-cases.md) | Danh mục: bến, tuyến, xe, tài xế, bảng giá | US-07 – 11 | 15 | 15 | 0 | 0 |
| [ORD](cases/ORD-test-cases.md) | Tính cước, đặt đơn, hủy đơn | US-12 – 17 | 15 | 15 | 0 | 0 |
| [RCV](cases/RCV-test-cases.md) | Tiếp nhận tại quầy bến gửi | US-18 – 20 | 6 | 6 | 0 | 0 |
| [TRP](cases/TRP-test-cases.md) | Chuyến xe, phiếu kê, xếp/dỡ kiện | US-21 – 26 | 15 | 15 | 0 | 0 |
| [DLV](cases/DLV-test-cases.md) | Trả hàng tại quầy bến nhận, hoàn hàng | US-27, 29 – 32 | 13 | 13 | 0 | 0 |
| [COD](cases/COD-test-cases.md) | Tiền thu hộ, đối soát | US-33, 34 | 6 | 6 | 0 | 0 |
| [INC](cases/INC-test-cases.md) | Sự cố | US-35 – 37 | 9 | 9 | 0 | 0 |
| [TRK](cases/TRK-test-cases.md) | Tra cứu, theo dõi, thông báo | US-38 – 40 | 5 | 5 | 0 | 0 |
| [STA](cases/STA-test-cases.md) | Thống kê | US-42, 43 | 4 | 4 | 0 | 0 |
| [UI](cases/UI-test-cases.md) | Giao diện 2 web | theo màn hình | 25 | 24 | 1 | 0 |

## Kiểm tra theo vai trò

Quyền kiểm ở backend (gọi API trực tiếp), không chỉ ẩn nút trên giao diện. "403" là bị chặn đúng.

| Hành động | CUSTOMER | STAFF | MANAGER | ADMIN |
|---|---|---|---|---|
| Tạo đơn | Được ([ORD-13-01](cases/ORD-test-cases.md#ord-13-01)) | 403 ([ORD-13-04](cases/ORD-test-cases.md#ord-13-04)) | — | — |
| Tiếp nhận tại quầy | 403 ([RCV-19-03](cases/RCV-test-cases.md#rcv-19-03)) | Được ([RCV-19-01](cases/RCV-test-cases.md#rcv-19-01)) | Được | — |
| Lập chuyến, đổi trạng thái chuyến | — | 403 ([TRP-21-03](cases/TRP-test-cases.md#trp-21-03), [TRP-24-02](cases/TRP-test-cases.md#trp-24-02)) | Được ([TRP-21-01](cases/TRP-test-cases.md#trp-21-01)) | Được |
| Gán đơn vào phiếu kê | — | 403 ([TRP-22-04](cases/TRP-test-cases.md#trp-22-04)) | Được ([TRP-22-01](cases/TRP-test-cases.md#trp-22-01)) | Được |
| Xếp / dỡ kiện | — | Được ([TRP-23-01](cases/TRP-test-cases.md#trp-23-01)) | Được | Được |
| Bắt đầu trả hàng, xác nhận đã giao | 403 ([DLV-27-03](cases/DLV-test-cases.md#dlv-27-03)) | Được ([DLV-29-01](cases/DLV-test-cases.md#dlv-29-01)) | Được | Được |
| Cho trả lại, hoàn hàng | — | 403 ([DLV-31-02](cases/DLV-test-cases.md#dlv-31-02)) | Được ([DLV-31-01](cases/DLV-test-cases.md#dlv-31-01), [DLV-32-01](cases/DLV-test-cases.md#dlv-32-01)) | Được |
| Xem, đối soát COD | — | 403 ([COD-33-02](cases/COD-test-cases.md#cod-33-02)) | Được ([COD-33-01](cases/COD-test-cases.md#cod-33-01), [COD-34-01](cases/COD-test-cases.md#cod-34-01)) | Được |
| Báo, xử lý sự cố (trang Sự cố) | — | 403 ([INC-35-03](cases/INC-test-cases.md#inc-35-03)) | Được ([INC-35-01](cases/INC-test-cases.md#inc-35-01)) | Được |
| Xem thống kê | — | 403 ([STA-42-02](cases/STA-test-cases.md#sta-42-02)) | Được ([STA-42-01](cases/STA-test-cases.md#sta-42-01)) | Được |
| Quản lý tài khoản | 403 ([AUTH-06-01](cases/AUTH-test-cases.md#auth-06-01)) | — | Chỉ tạo STAFF ([AUTH-04-02](cases/AUTH-test-cases.md#auth-04-02), [UI-QT16-01](cases/UI-test-cases.md#ui-qt16-01)) | Tạo STAFF/MANAGER/ADMIN ([AUTH-04-01](cases/AUTH-test-cases.md#auth-04-01)) |

Tài khoản tài xế cũ không đăng nhập được ([AUTH-02-04](cases/AUTH-test-cases.md#auth-02-04)); không tạo được tài khoản vai trò DRIVER ([AUTH-04-03](cases/AUTH-test-cases.md#auth-04-03)).

## Kiểm tra phạm vi Sprint 3

| Thay đổi | Case kiểm | Kết quả |
|---|---|---|
| Bỏ API gửi OTP | [DLV-29-04](cases/DLV-test-cases.md#dlv-29-04) | `POST /orders/:id/delivery/otp` trả 404 |
| Xác nhận trả hàng không còn trường `otp` | [DLV-29-03](cases/DLV-test-cases.md#dlv-29-03) | Gửi kèm `otp` bị 400 |
| Nhân viên quầy xác nhận và nhập COD | [DLV-29-01](cases/DLV-test-cases.md#dlv-29-01), [UI-QT06-01](cases/UI-test-cases.md#ui-qt06-01) | Đơn DELIVERED, `actorId` là nhân viên, hộp thoại 2 bước không có OTP |
| Tài xế là dữ liệu danh mục | [CAT-10-01](cases/CAT-test-cases.md#cat-10-01) – [CAT-10-04](cases/CAT-test-cases.md#cat-10-04), [UI-QT15-01](cases/UI-test-cases.md#ui-qt15-01) | Thêm tài xế không cần tài khoản; trùng SĐT/GPLX bị chặn |
| Chỉ quản lý đổi trạng thái chuyến, báo sự cố, xem COD | [TRP-24-02](cases/TRP-test-cases.md#trp-24-02), [INC-35-03](cases/INC-test-cases.md#inc-35-03), [COD-33-02](cases/COD-test-cases.md#cod-33-02), [UI-QT10-01](cases/UI-test-cases.md#ui-qt10-01) | Nhân viên bị 403, không thấy nút |
| Màn hình Sự cố, COD mới | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01), [UI-QT14-01](cases/UI-test-cases.md#ui-qt14-01), [COD-34-04](cases/COD-test-cases.md#cod-34-04) | Báo sự cố được; đối soát lệch bắt buộc ghi lý do; có lịch sử đối soát |
| Nhãn "Chờ xuất bến" | [UI-KH02-01](cases/UI-test-cases.md#ui-kh02-01), [UI-KH08-01](cases/UI-test-cases.md#ui-kh08-01), [UI-QT03-01](cases/UI-test-cases.md#ui-qt03-01) | Hiển thị đúng trên 2 web |

## Lỗi phát hiện

Chi tiết ở [danh sách lỗi](bug-log.md).

| Mã lỗi | Mức độ | Mô tả ngắn | Case | Trạng thái |
|---|---|---|---|---|
| [BUG-UI-001](bug-log.md#bug-ui-001) | Thấp | Nút mở phiếu kê ghi "Manifest" thay vì "Phiếu kê" | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02) | New |
| [BUG-TRP-001](bug-log.md#bug-trp-001) | Thấp | Thông báo lỗi khi xuất bến sớm lộ chữ "manifest", "LOADED" (phát hiện ở RUN-20261207-02) | [E2E-01.S10](e2e-scenarios.md#e2e-01s10) | New |
| [BUG-CAT-001](bug-log.md#bug-cat-001) | Thấp | Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến | [CAT-10-04](cases/CAT-test-cases.md#cat-10-04), [CAT-09-02](cases/CAT-test-cases.md#cat-09-02) | New |
| [BUG-TRK-002](bug-log.md#bug-trk-002) | Trung bình | Thêm vào phiếu kê, dỡ kiện không đẩy realtime cho trang Chi tiết đơn (phát hiện sau lượt chạy, khi diễn tập demo 08/12) | — (US-39) | New |
| [BUG-TRK-003](bug-log.md#bug-trk-003) | Trung bình | Trang Chi tiết đơn có thể mất realtime sau khi tải lại (phát hiện khi diễn tập demo 08/12) | — (US-39) | New |

Ngoài ra danh sách lỗi ghi 3 lỗi đã sửa trong quá trình làm PB-34/35 (trước lượt chạy này).

## Chưa kiểm trong lượt này

- API Media (tải ảnh minh chứng lên MinIO) – cần bật MinIO; unit test `media.service.spec.ts` vẫn đạt.
- Cập nhật realtime qua Socket.IO trên giao diện (trạng thái tự đổi không tải lại trang) – lượt này mới kiểm gián tiếp qua thông báo ([INC-37-01](cases/INC-test-cases.md#inc-37-01), [TRK-40-01](cases/TRK-test-cases.md#trk-40-01)). Đã kiểm sau đó (08/12) khi diễn tập demo và bằng [realtime-probe.mjs](scripts/realtime-probe.mjs): tiếp nhận, bắt đầu chạy, trả hàng, sự cố tự cập nhật đúng; phát hiện [BUG-TRK-002](bug-log.md#bug-trk-002), [BUG-TRK-003](bug-log.md#bug-trk-003).
- Bộ Postman/Newman của Linh (nhánh `feature/linh-integration-tests-us21-26`) – còn viết theo phạm vi cũ, chờ cập nhật.
- Màn hình thông báo trên web quản trị: chưa có, thông báo sự cố cho quản lý chỉ kiểm qua API ([E2E-03.S02](e2e-scenarios.md#e2e-03s02)).

## Vòng 2 – RUN-20261207-02

Cùng build `9ee6169`, CSDL tạo mới + seed. Chạy lại toàn bộ API và giao diện, thêm 4 kịch bản E2E.

| Loại | Kết quả | Tài liệu |
|---|---|---|
| Test case API | 105/105 Pass | [api-results.json](artifacts/RUN-20261207-02/api-results.json) |
| Test case giao diện | 24/25 Pass, UI-QT12-02 vẫn Fail ([BUG-UI-001](bug-log.md#bug-ui-001)) | [ui-results.json](artifacts/RUN-20261207-02/ui-results.json) |
| Kịch bản E2E | 4/4 Pass, 46/46 bước | [e2e-scenarios.md](e2e-scenarios.md) |
| Checklist hồi quy | 26/27 mục Pass | [regression-checklist.md](regression-checklist.md) |
| Ma trận truy vết | 41/41 story có case; 40/41 story mọi case Pass (US-22 vướng BUG-UI-001) | [traceability-matrix.md](traceability-matrix.md) |

## Vòng 3 – RUN-20261209-01/02 (TRK, giao diện, điện thoại)

Người chạy: Ninh, 09/12/2026. Mục đích: kiểm thử lại 2 lỗi realtime đã sửa ở PR #8 và BUG-UI-001, bổ sung case TRK còn thiếu (realtime, phân quyền, số chưa đọc), kiểm tra web khách trên điện thoại.

| Mục | Giá trị |
|---|---|
| Build | RUN-01: `develop` `4ff725e` (+ sửa BUG-UI-001). RUN-02: nhánh `test/trk-ui-ninh` `6f88f83` = `4ff725e` + sửa giao diện BUG-UI-001, 003, 004, 005 (không đổi backend) |
| Môi trường | Ubuntu, Node 22, PostgreSQL 16 (CSDL tạo mới, 8 migration + seed), backend `node dist/main.js`, 2 web `vite`; Playwright 1.63 + Chromium |
| Script | [`trk-ui-cases.mjs`](scripts/trk-ui-cases.mjs) (mới), [`api-cases.mjs`](scripts/api-cases.mjs), [`realtime-probe.mjs`](scripts/realtime-probe.mjs) |

| Loại | RUN-01 (trước sửa) | RUN-02 (sau sửa) | Tài liệu |
|---|---|---|---|
| TRK API + Socket.IO (case mới) | 13/13 Pass | 13/13 Pass | [TRK-test-cases.md](cases/TRK-test-cases.md), [trk-ui-results.json](artifacts/RUN-20261209-02/trk-ui-results.json) |
| TRK API (5 case cũ, chạy lại) | — | 5/5 Pass | [api-trk-results.json](artifacts/RUN-20261209-02/api-trk-results.json) |
| `realtime-probe.mjs` | — | 11/11 PASS (BUG-TRK-002, 003 đã hết) | [realtime-probe.txt](artifacts/RUN-20261209-02/realtime-probe.txt) |
| Giao diện chức năng, hồi quy | 6/7 Pass | 6/7 Pass, UI-QT01-01 Fail ([BUG-UI-002](bug-log.md#bug-ui-002)) | [UI-test-cases.md](cases/UI-test-cases.md#lượt-run-20261209-0102--bổ-sung-của-ninh-09122026) |
| Điện thoại (8 màn hình × 3 khổ) | 1/8 Pass | 8/8 Pass | [mobile-ui-checklist.md](mobile-ui-checklist.md) |
| Unit test backend (Jest) | — | 76/76 Pass (11 file) | `cd backend && npx jest` |
| Build 2 web (`vite build`) | — | Thành công | |
| **Tổng case lượt RUN-02** (trừ unit test) | 20/28 | **27/28** + 5 case cũ Pass | |

Lỗi: đóng [BUG-TRK-002](bug-log.md#bug-trk-002), [BUG-TRK-003](bug-log.md#bug-trk-003); sửa [BUG-UI-001](bug-log.md#bug-ui-001), [BUG-UI-003](bug-log.md#bug-ui-003), [BUG-UI-004](bug-log.md#bug-ui-004), [BUG-UI-005](bug-log.md#bug-ui-005) (đóng khi PR được merge); mở mới [BUG-UI-002](bug-log.md#bug-ui-002) mức Cao (khách vào được web quản trị, do 2 commit ngày 08/12 trên `develop`).

Ghi chú: khi chạy lại `api-cases.mjs` trên máy này, ORD-15-01 báo lỗi vì script gọi `psql` cổng 5433 mặc định trong khi CSDL ở cổng 5432 (môi trường, không phải lỗi sản phẩm); các case khác 104/104 Pass. Chưa chạy lại 4 kịch bản E2E.

## Chạy lại

1. Trong `backend`: tạo CSDL mới, `npx prisma migrate deploy`, `npm run db:seed`, `npm run build`, `node dist/main.js`.
2. Chạy `web-admin` và `web-customer` bằng `npm run dev`.
3. Cần `psql` trong PATH (case quét mã QR đọc `qr_code` từ CSDL). Tại gốc repo: `node docs/testing/scripts/api-cases.mjs docs/testing/artifacts/<RUN>` rồi `node docs/testing/scripts/ui-cases.mjs docs/testing/artifacts/<RUN>`, `node docs/testing/scripts/e2e-cases.mjs docs/testing/artifacts/<RUN>`. Kết quả ghi ra `api-results.json`, `ui-results.json`, `e2e-results.json` và thư mục ảnh `evidence/`.
4. Unit test: `cd backend && npm test`.
5. Case TRK bổ sung, giao diện, điện thoại (cần gói `playwright`): `node docs/testing/scripts/trk-ui-cases.mjs docs/testing/artifacts/<RUN>`; realtime: `node docs/testing/scripts/realtime-probe.mjs`.

Script tạo dữ liệu mới mỗi lần chạy nên chạy lại trên cùng CSDL vẫn được; số liệu thống kê (STA) sẽ tăng theo số lần chạy.
