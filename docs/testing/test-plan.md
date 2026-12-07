# Kế hoạch kiểm thử tổng thể

| Mục | Nội dung |
|---|---|
| Dự án | Hệ thống quản lý đơn hàng vận chuyển hỏa tốc |
| Hạng mục backlog | PB-37 (kế hoạch, mẫu, quy ước), dùng cho PB-38, PB-39, PB-40, PB-41, PB-44 |
| Người lập | Kiên |
| Phiên bản | 1.0 – 08/12/2026 |
| Sprint | Sprint 3 – Hoàn thiện (04/12 – 17/12/2026) |

Tài liệu đi kèm:

- [Quy ước mã kiểm thử](test-conventions.md): cách đặt mã test case, lỗi, minh chứng.
- [Mẫu test case](templates/test-case-template.md), [mẫu báo cáo lỗi](templates/bug-report-template.md), [bản Excel của hai mẫu](templates/MauKiemThu.xlsx).
- [Test plan TRP của Linh](linh-test-plan.md): ví dụ đầy đủ cho một module, các module khác làm theo cùng cấu trúc.

## 1. Mục tiêu

1. Xác nhận mọi user story trong phạm vi (41 story, xem [user-stories.md](../product/user-stories.md)) đạt tiêu chí chấp nhận.
2. Xác nhận phân quyền đúng 4 vai trò `CUSTOMER`, `STAFF`, `MANAGER`, `ADMIN` và người dùng không đăng nhập; kiểm tra ở backend, không chỉ ở giao diện.
3. Xác nhận trạng thái đơn, chuyến, kiện chuyển đúng theo sơ đồ trạng thái, có ghi lịch sử.
4. Chạy thông trọn luồng bến → bến trên hai web với API thật.
5. Phát hiện, ghi nhận và theo dõi lỗi tới khi được sửa và kiểm thử lại.

## 2. Căn cứ kiểm thử

| Tài liệu | Dùng để |
|---|---|
| [Product Vision](../product/product-vision.md) | Phạm vi, tác nhân, những gì nằm ngoài phạm vi |
| [Product Backlog](../product/product-backlog.md), [User stories](../product/user-stories.md) | Tiêu chí chấp nhận cho từng test case |
| [`openapi.yaml`](../openapi.yaml), [`api-contract.md`](../api-contract.md) | Đầu vào, đầu ra, mã lỗi mong đợi |
| [Sơ đồ](../diagrams/README.md) (use case, activity, sequence, trạng thái) | Luồng nghiệp vụ, chuyển trạng thái hợp lệ |
| [ERD](../database-design/erd.md) | Kiểm tra dữ liệu ghi xuống CSDL |
| [Wireframe](../ui/wireframes.md), prototype | Kiểm thử giao diện |

## 3. Phạm vi

### 3.1. Trong phạm vi

| Mã module | Chức năng | User story | API chính | Phụ trách |
|---|---|---|---|---|
| AUTH | Đăng ký, đăng nhập, refresh, đăng xuất, tài khoản, phân quyền | US-01 – 06 | `/auth/*`, `/users` | Việt |
| CAT | Bến, tuyến, xe, tài xế (danh mục), bảng giá | US-07 – 11 | `/stations`, `/routes`, `/vehicles`, `/drivers`, `/price-rules` | Thành |
| ORD | Tính cước, tạo đơn, danh sách, hủy đơn | US-12 – 17 | `/pricing/quotes`, `/orders` | Mạnh |
| RCV | Tìm đơn, cân lại, tiếp nhận tại quầy, chống gửi trùng | US-18 – 20 | `/orders/:id/receipt` | Thành |
| TRP | Chuyến xe, phiếu kê, xếp/dỡ kiện, kiện thiếu/hỏng | US-21 – 26 | `/trips`, `/trips/:id/manifest`, `/manifest/items/:id` | Linh |
| DLV | Trả hàng tại quầy, trả không thành, trả lại, hoàn hàng | US-27, 29 – 32 | `/orders/:id/delivery/*`, `/orders/:id/return*` | Kiên |
| COD | Giao dịch và đối soát COD | US-33, 34 | `/cod/*` | Vinh |
| INC | Báo, xử lý sự cố, thông báo cho quản lý | US-35 – 37 | `/incidents` | Vinh |
| TRK | Tra cứu công khai, chi tiết đơn realtime, thông báo | US-38 – 40 | `/public/tracking/:code`, `/orders/:id/tracking`, `/notifications`, Socket.IO | Ninh |
| STA | Thống kê tổng quan, đơn, COD | US-42, 43 | `/statistics/*` | Hùng |
| UI | Giao diện web khách hàng (KH-01 – 09) và web quản trị (QT-01 – 16) | theo màn hình | — | Ninh |
| E2E | Kịch bản đầu-cuối luồng bến → bến | nhiều story | — | Mạnh |

### 3.2. Ngoài phạm vi

- Xác nhận người nhận bằng OTP, gửi SMS (US-28, US-41 đã loại).
- Giao diện và tài khoản cho tài xế (US-44 đã loại); tài xế chỉ được kiểm thử như dữ liệu danh mục.
- Quét QR, thanh toán trực tuyến, phân công nhân viên theo bến (US-45 – 47, chưa làm).
- Kiểm thử hiệu năng, tải, bảo mật chuyên sâu; kiểm thử trên server thật (PB-32 chưa làm).
- Ứng dụng mobile và GPS (đã bỏ từ Sprint 2).

## 4. Mức và loại kiểm thử

| Mức / loại | Đối tượng | Cách làm | Công cụ | Ai làm |
|---|---|---|---|---|
| Unit test | Service backend (giao hàng, COD, sự cố, thống kê, thông báo, media, idempotency) | Viết `*.spec.ts`, chạy tự động trong CI mỗi lần mở PR | Jest | Người viết code |
| Kiểm thử API (tích hợp) | Mọi API trong `openapi.yaml`, backend thật + PostgreSQL | Viết test case theo module, chạy bằng Postman/Newman, kiểm tra thêm dữ liệu trong CSDL khi cần | Postman, Newman, Swagger, Prisma Studio | Phụ trách module |
| Kiểm thử phân quyền | Mỗi API ghi dữ liệu | Gọi bằng từng vai trò và không đăng nhập; vai trò không được phép phải nhận 401/403 | Postman | Phụ trách module |
| Kiểm thử giao diện | 2 web | Thủ công theo test case, so với wireframe; kiểm tra hiển thị lỗi, nhãn trạng thái, màn hình hẹp | Chrome, DevTools | Ninh |
| Kiểm thử đầu-cuối (E2E) | Luồng bến → bến trên hai web | Thủ công theo kịch bản nhiều bước, nhiều vai trò | Chrome (2 cửa sổ) | Mạnh |
| Kiểm thử hồi quy | Các case liên quan sau khi sửa lỗi | Chạy lại checklist hồi quy của module + bộ Newman | Newman, checklist | Người báo lỗi |

Kỹ thuật thiết kế test case: phân hoạch tương đương và giá trị biên (cân nặng, tiền COD, thời gian chuyến), bảng quyết định (quyền theo vai trò), chuyển trạng thái (đơn, chuyến, kiện).

Mỗi user story cần **tối thiểu**:

- 1 case luồng chính (happy path);
- 1 case cho mỗi điều kiện trong tiêu chí chấp nhận (dữ liệu sai, sai trạng thái, trùng);
- 1 case phân quyền (vai trò không được phép).

## 5. Môi trường và dữ liệu kiểm thử

| Thành phần | Cấu hình |
|---|---|
| Mã nguồn | Nhánh `develop` tại commit được chốt làm **build kiểm thử** (ghi SHA vào mọi kết quả) |
| Backend | NestJS chạy local, `http://localhost:3000/api/v1`; Swagger `http://localhost:3000/api/docs` |
| CSDL | PostgreSQL 16 trong Docker, đã chạy `npm run db:deploy` và `npm run db:seed` |
| Lưu tệp | MinIO (`docker compose --profile storage up -d`), cần cho API Media |
| Web | web-admin `http://localhost:5173`, web-customer `http://localhost:5174` |
| Trình duyệt | Chrome bản mới nhất; kiểm tra thêm khổ hẹp 375 px bằng DevTools |

Dữ liệu:

- Dùng tài khoản mẫu trong seed: mỗi vai trò một tài khoản, mật khẩu ghi trong `backend/README.md`. Chỉ dùng ở máy local.
- Dữ liệu danh mục mẫu: bến, tuyến, xe, tài xế, bảng giá do seed tạo.
- Case cần trạng thái riêng thì tự tạo dữ liệu trong bước "Điều kiện trước" của case, không sửa tay CSDL.
- Muốn làm sạch thì chạy `npm run db:reset`. Không chạy hai bộ Newman cùng lúc trên một CSDL.
- Không đưa token, mật khẩu, số điện thoại thật vào minh chứng hay báo cáo.

**Lưu ý:** build kiểm thử phải là bản đã làm PB-34 (bỏ OTP) và PB-35 (bỏ vai trò tài xế). Case viết theo phạm vi mới; nếu chạy trên bản cũ, case liên quan ghi **Blocked**.

## 6. Tiêu chí bắt đầu và kết thúc

**Bắt đầu kiểm thử khi:**

1. Build kiểm thử đã chốt, `npm run build` và unit test trong CI đạt.
2. Môi trường mục 5 chạy được, seed hoàn tất.
3. Test case của module đã được một thành viên khác xem lại.

**Kết thúc kiểm thử khi:**

1. 100% case ưu tiên Must đã chạy (Pass, Fail hoặc Blocked có lý do).
2. Tỉ lệ Pass của case đã chạy từ 95% trở lên.
3. Không còn lỗi mức **Nghiêm trọng** hoặc **Cao** đang mở.
4. Lỗi mức **Trung bình** còn mở có ghi lý do và được nhóm đồng ý để lại.
5. Cả 4 kịch bản E2E đạt; bộ Newman chạy hết không lỗi.
6. Ma trận truy vết (PB-41) cho thấy mọi story trong phạm vi có ít nhất một case Pass.

**Tạm dừng** khi build không khởi động được, đăng nhập hỏng, hoặc trên 30% case của một module bị Blocked. Tiếp tục khi có build sửa lỗi.

## 7. Quản lý lỗi

### 7.1. Mức độ nghiêm trọng

| Mức | Khi nào | Ví dụ |
|---|---|---|
| Nghiêm trọng (Critical) | Hỏng luồng chính, mất hoặc sai dữ liệu, lộ quyền | Không tạo được đơn; khách hàng gọi được API của quản lý; tiền COD ghi sai |
| Cao (High) | Một chức năng chính sai, không có cách làm khác | Không xuất bến được dù đã xếp đủ kiện |
| Trung bình (Medium) | Sai một phần, có cách làm khác | Lọc đơn theo trạng thái trả thiếu kết quả |
| Thấp (Low) | Giao diện, chữ, không ảnh hưởng nghiệp vụ | Sai chính tả, lệch nút |

Ưu tiên sửa: **P1** sửa ngay trong ngày, **P2** sửa trong sprint, **P3** để sau nếu hết thời gian.

### 7.2. Vòng đời lỗi

```mermaid
stateDiagram-v2
  [*] --> New: Người kiểm thử báo lỗi
  New --> Assigned: Phân công người sửa
  New --> Rejected: Không phải lỗi / trùng
  Assigned --> Fixed: Đã sửa, ghi SHA
  Fixed --> Closed: Kiểm thử lại đạt
  Fixed --> Reopened: Kiểm thử lại vẫn lỗi
  Reopened --> Fixed
  Assigned --> Deferred: Để sprint sau
  Closed --> [*]
```

- Người kiểm thử báo lỗi theo [mẫu báo cáo lỗi](templates/bug-report-template.md), gắn mã case bị Fail.
- Người sửa ghi SHA của commit sửa. Người báo lỗi kiểm thử lại trên build mới rồi mới chuyển Closed.
- Chỉ người báo lỗi hoặc Kiên được chuyển lỗi sang Rejected hoặc Deferred, có ghi lý do.

## 8. Lịch kiểm thử (Sprint 3)

| Thời gian | Việc | Kết quả | Phụ trách |
|---|---|---|---|
| 08/12 | Chốt kế hoạch, mẫu, quy ước mã | Tài liệu này (PB-37) | Kiên |
| 08 – 10/12 | Sửa hệ thống theo phạm vi mới; chốt build kiểm thử cuối ngày 10/12 | Build kiểm thử (SHA) | Nhóm phát triển |
| 09 – 11/12 | Viết test case theo module và giao diện; xem chéo | Test case (PB-38, PB-39) | Theo bảng mục 3.1 |
| 11 – 13/12 | Chạy vòng 1: API, phân quyền, giao diện; báo lỗi | Kết quả vòng 1, danh sách lỗi | Theo bảng mục 3.1 |
| 13 – 15/12 | Sửa lỗi, kiểm thử lại, hồi quy; chạy 4 kịch bản E2E | Kết quả vòng 2, E2E (PB-40) | Nhóm, Mạnh |
| 15 – 16/12 | Hoàn thiện ma trận truy vết, minh chứng, video demo | PB-41, PB-44 | Hùng, Vinh |
| 17/12 | Báo cáo tổng kết kiểm thử, review sprint | Báo cáo tổng kết | Kiên |

## 9. Rủi ro

| Rủi ro | Ảnh hưởng | Cách giảm |
|---|---|---|
| Sửa hệ thống (PB-34, PB-35) xong muộn | Không có build để chạy | Viết case theo đặc tả trước; chạy các module không bị ảnh hưởng (CAT, ORD, STA) trên bản cũ |
| Dữ liệu test của người này làm hỏng case người khác | Kết quả sai, khó tái hiện | Mỗi case tự tạo dữ liệu riêng; reset CSDL trước mỗi vòng chạy |
| Thiếu MinIO khi chạy | API Media lỗi 503 | Luôn chạy profile `storage` (mục 5) |
| Đánh dấu Pass khi chưa chạy thật | Báo cáo sai | Mọi case bắt đầu ở Not Run; Pass phải có minh chứng hoặc kết quả Newman |
| Thời gian sprint ngắn | Không chạy hết | Chạy case Must trước; case Should, Could chạy khi còn thời gian |

## 10. Sản phẩm bàn giao

Mọi file đặt trong `docs/testing/`.

| Sản phẩm | Vị trí | Hạng mục |
|---|---|---|
| Kế hoạch kiểm thử, quy ước mã, mẫu | `test-plan.md`, `test-conventions.md`, `templates/` | PB-37 |
| Test case API theo module | `cases/<MODULE>-test-cases.md` (riêng TRP là `linh-test-plan.md`) | PB-38 |
| Test case giao diện | `cases/UI-test-cases.md` | PB-39 |
| Kịch bản E2E | `e2e-scenarios.md` | PB-40 |
| Ma trận truy vết | `traceability-matrix.md` | PB-41 |
| Danh sách lỗi | `bug-log.md` | PB-38 – 40 |
| Báo cáo Newman, ảnh chụp, video | `artifacts/` (file thô không commit) | PB-44 |
| Báo cáo tổng kết kiểm thử | `test-summary-report.md` | PB-37 |
