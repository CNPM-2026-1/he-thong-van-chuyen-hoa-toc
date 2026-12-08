# Danh sách lỗi

Theo [mẫu báo cáo lỗi](templates/bug-report-template.md). Mức độ, vòng đời lỗi: [kế hoạch kiểm thử](test-plan.md#7-quản-lý-lỗi).

Lỗi phát hiện ở lượt [RUN-20261207-01](test-execution-report.md) và [RUN-20261207-02](e2e-scenarios.md) (`develop` `9ee6169`), và các lỗi phát hiện, đã sửa trong lúc làm phạm vi Sprint 3 (PB-34, PB-35, PR #6).

## Bảng tổng hợp

| Mã lỗi | Tiêu đề | Case | Mức độ | Ưu tiên | Trạng thái | Người báo | Người sửa | Ngày báo | SHA sửa | Kiểm thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| [BUG-UI-001](#bug-ui-001) | Nút mở phiếu kê ghi "Manifest" (tiếng Anh), wireframe ghi "Phiếu kê" | [UI-QT12-02](cases/UI-test-cases.md#ui-qt12-02) | Thấp | P3 | New | Ninh | — | 07/12/2026 | — | — |
| [BUG-TRP-001](#bug-trp-001) | Thông báo lỗi khi xuất bến sớm lộ từ kỹ thuật "manifest", "LOADED" | [E2E-01.S10](e2e-scenarios.md#e2e-01s10) | Thấp | P3 | New | Mạnh | — | 07/12/2026 | — | — |
| [BUG-CAT-001](#bug-cat-001) | Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến | [CAT-10-04](cases/CAT-test-cases.md#cat-10-04), [CAT-09-02](cases/CAT-test-cases.md#cat-09-02) | Thấp | P3 | New | Thành | — | 07/12/2026 | — | — |
| [BUG-TRK-001](#bug-trk-001) | Tài liệu OpenAPI không đọc được vì trùng anchor YAML `&id047` | — (kiểm tra tài liệu) | Trung bình | P2 | Closed | Ninh | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-AUTH-001](#bug-auth-001) | Mẫu số điện thoại trong OpenAPI bị escape hai lần | — (kiểm tra tài liệu) | Thấp | P3 | Closed | Việt | Mạnh | 05/12/2026 | `61f21cb` | Pass 07/12 |
| [BUG-INC-001](#bug-inc-001) | Cột "Trạng thái" trang Sự cố bị cột thao tác che | [UI-QT13-01](cases/UI-test-cases.md#ui-qt13-01) | Thấp | P3 | Closed | Ninh | Mạnh | 05/12/2026 | `2dd0f96` | Pass 07/12 |

Ghi chú: `npm install` ở web làm thay đổi `backend/package-lock.json` ngoài ý muốn – đã hoàn lại trước khi tạo PR #6, không phải lỗi sản phẩm nên không cấp mã.

---

<a id="bug-ui-001"></a>
### BUG-UI-001 – Nút mở phiếu kê ghi "Manifest" (tiếng Anh), wireframe ghi "Phiếu kê"

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT12-02 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-admin :5173; Chromium (Playwright 1.63) |
| Vai trò | STAFF, MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (không ảnh hưởng chức năng, sai nhãn so với thiết kế) |
| Người báo / Ngày | Ninh, 07/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** có ít nhất một chuyến xe.

**Các bước tái hiện:**
1. Đăng nhập web quản trị bằng tài khoản STAFF mẫu.
2. Mở menu "Chuyến xe" (QT-10).
3. Nhìn cột thao tác của một chuyến.

**Kết quả mong đợi:** nút ghi "Phiếu kê" như [wireframe QT-10/QT-12](../ui/wireframes.md); toàn bộ giao diện dùng tiếng Việt.

**Kết quả thực tế:** nút ghi "Manifest". Bấm vào vẫn mở đúng phiếu kê (chức năng chạy đúng). Chữ tiếng Anh còn ở các chỗ khác, thấy khi chạy E2E-01:

| Chỗ | Nội dung đang hiện |
|---|---|
| Cột thao tác trang Chuyến xe | Nút "Manifest" |
| Ngăn phiếu kê | Tiêu đề "Manifest (MAN-…)", nút "Thêm vào manifest", bảng trống "Manifest chưa có kiện nào" |
| Trang chủ nhân viên | Hướng dẫn "Mở Chuyến xe → Manifest…" |

**Minh chứng:** [UI-QT12-02_20261207_nhan-manifest.png](artifacts/RUN-20261207-01/UI-QT12-02_20261207_nhan-manifest.png), [E2E-01.S07 (ngăn phiếu kê)](artifacts/RUN-20261207-02/E2E-01.S07_20261207_gan-don-phieu-ke.png)

**Ghi chú sửa lỗi:** đổi các chữ trên thành "Phiếu kê" trong `web-admin/src/pages/trips/TripsPage.jsx`, `ManifestDrawer.jsx` và `DashboardHome.jsx`. Sau khi sửa chạy lại [REG-TRP-05](regression-checklist.md#reg-trp-05).

**Kiểm thử lại:** —

---

<a id="bug-trp-001"></a>
### BUG-TRP-001 – Thông báo lỗi khi xuất bến sớm lộ từ kỹ thuật "manifest", "LOADED"

| Mục | Nội dung |
|---|---|
| Case liên quan | E2E-01.S10 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000; web-admin :5173; Chromium (Playwright 1.63) |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (chặn đúng, chỉ khó hiểu với người dùng) |
| Người báo / Ngày | Mạnh, 07/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** chuyến "Đang xếp hàng" có kiện chưa xếp lên xe.

**Các bước tái hiện:**
1. Đăng nhập quản lý, mở Chuyến xe.
2. Ở dòng chuyến bấm "Xuất bến" → Đồng ý.

**Kết quả mong đợi:** bị chặn, thông báo tiếng Việt dễ hiểu, ví dụ "Còn kiện chưa xếp lên xe, chưa thể xuất bến".

**Kết quả thực tế:** bị chặn đúng (409 `MANIFEST_NOT_READY`, chuyến vẫn "Đang xếp hàng"), nhưng thông báo là "Tất cả kiện trong manifest phải được xác nhận LOADED trước khi xuất bến": lộ tên trạng thái trong code.

**Minh chứng:** [E2E-01.S10_20261207_xuat-ben-khi-chua-xep.png](artifacts/RUN-20261207-02/E2E-01.S10_20261207_xuat-ben-khi-chua-xep.png)

**Ghi chú sửa lỗi:** sửa câu thông báo ở `backend/src/trips/trips.service.ts` (dòng 208). Cùng file `manifest.service.ts` còn vài câu có chữ "manifest" nên sửa luôn. Sau khi sửa chạy lại [REG-TRP-03](regression-checklist.md#reg-trp-03).

**Kiểm thử lại:** —

---

<a id="bug-cat-001"></a>
### BUG-CAT-001 – Mã lỗi không thống nhất khi xe/tài xế không dùng được để lập chuyến

| Mục | Nội dung |
|---|---|
| Case liên quan | CAT-10-04, CAT-09-02 |
| Build | `9ee6169` |
| Môi trường | Local; backend :3000 |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 (vẫn chặn đúng, chỉ khác mã lỗi) |
| Người báo / Ngày | Thành, 07/12/2026 |
| Người sửa | — |
| Trạng thái | New |

**Điều kiện trước:** một tài xế `isActive = false`, một xe trạng thái `MAINTENANCE`, một xe ngừng hoạt động.

**Các bước tái hiện:** gọi `POST /trips` lần lượt với từng tài xế/xe trên, các trường khác hợp lệ.

**Kết quả mong đợi:** cùng một loại tình huống ("tài nguyên không dùng được") trả cùng một kiểu mã, ví dụ HTTP 409 kèm `code` riêng (`DRIVER_UNAVAILABLE`, `VEHICLE_UNAVAILABLE`), để giao diện hiển thị thông báo nhất quán.

**Kết quả thực tế:**

| Tình huống | Kết quả |
|---|---|
| Tài xế ngừng hoạt động | HTTP 400 / `VALIDATION_ERROR` – "Tài xế không tồn tại hoặc không còn hoạt động" |
| Xe đang bảo dưỡng | HTTP 409 / `VEHICLE_UNAVAILABLE` |
| Xe ngừng hoạt động | HTTP 404 – "Không tìm thấy xe đang hoạt động" |

Cả ba đều không tạo chuyến, nên case CAT-10-04 và CAT-09-02 vẫn Pass theo tiêu chí chấp nhận.

**Minh chứng:** kết quả thực tế ghi trong [CAT-test-cases.md](cases/CAT-test-cases.md#cat-10-04) và `artifacts/RUN-20261207-01/api-results.json`.

**Ghi chú sửa lỗi:** cần nhóm thống nhất bảng mã lỗi trong hợp đồng API trước khi sửa `backend/src/trips/trips.service.ts`.

**Kiểm thử lại:** —

---

<a id="bug-trk-001"></a>
### BUG-TRK-001 – Tài liệu OpenAPI không đọc được vì trùng anchor YAML `&id047`

| Mục | Nội dung |
|---|---|
| Case liên quan | Kiểm tra tài liệu hợp đồng API |
| Build | nhánh `sprint3/pham-vi-moi` trước `61f21cb` |
| Vai trò | — |
| Mức độ / Ưu tiên | Trung bình – P2 (Swagger/Postman không nạp được file) |
| Người báo / Ngày | Ninh, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Các bước tái hiện:** mở file OpenAPI bằng trình kiểm tra YAML / Swagger Editor.

**Kết quả mong đợi:** file hợp lệ, nạp được.

**Kết quả thực tế:** báo lỗi trùng anchor `&id047` (ví dụ bản ghi đối soát COD mới thêm trùng tên anchor cũ).

**Ghi chú sửa lỗi:** đổi tên anchor thành `&codReconciliationRecordExample`. Sửa ở `61f21cb`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, file nạp được, Pass, Ninh.

---

<a id="bug-auth-001"></a>
### BUG-AUTH-001 – Mẫu số điện thoại trong OpenAPI bị escape hai lần

| Mục | Nội dung |
|---|---|
| Case liên quan | Kiểm tra tài liệu hợp đồng API |
| Build | nhánh `sprint3/pham-vi-moi` trước `61f21cb` |
| Mức độ / Ưu tiên | Thấp – P3 |
| Người báo / Ngày | Việt, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Kết quả mong đợi:** `pattern` số điện thoại trong tài liệu khớp với kiểm tra thật của backend.

**Kết quả thực tế:** dấu `\` bị viết thành `\\`, nên công cụ sinh dữ liệu mẫu từ tài liệu tạo số điện thoại sai.

**Ghi chú sửa lỗi:** bỏ escape thừa. Sửa ở `61f21cb`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, Pass, Việt.

---

<a id="bug-inc-001"></a>
### BUG-INC-001 – Cột "Trạng thái" trang Sự cố bị cột thao tác che

| Mục | Nội dung |
|---|---|
| Case liên quan | UI-QT13-01 |
| Build | nhánh `sprint3/pham-vi-moi` trước `2dd0f96` |
| Môi trường | Local; web-admin :5173; Chromium khung 1366 px |
| Vai trò | MANAGER |
| Mức độ / Ưu tiên | Thấp – P3 |
| Người báo / Ngày | Ninh, 05/12/2026 |
| Người sửa | Mạnh |
| Trạng thái | Closed |

**Các bước tái hiện:** đăng nhập MANAGER, mở trang "Sự cố" ở màn hình rộng 1366 px.

**Kết quả mong đợi:** thấy đủ các cột, trong đó có "Trạng thái".

**Kết quả thực tế:** cột thao tác cố định bên phải đè lên cột "Trạng thái".

**Ghi chú sửa lỗi:** chỉnh độ rộng cột và cuộn ngang bảng. Sửa ở `2dd0f96`.

**Kiểm thử lại:** 07/12/2026, build `9ee6169`, thấy đủ cột – [ảnh UI-QT13-01](artifacts/RUN-20261207-01/UI-QT13-01_20261207_su-co-moi.png), Pass, Ninh.
