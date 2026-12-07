# Mẫu báo cáo lỗi

Mỗi lỗi thêm một dòng vào bảng tổng hợp và một mục chi tiết trong `docs/testing/bug-log.md`. Cách đặt mã xem [quy ước mã](../test-conventions.md), mức độ và vòng đời lỗi xem [kế hoạch kiểm thử](../test-plan.md#7-quản-lý-lỗi). Bản Excel: [MauKiemThu.xlsx](MauKiemThu.xlsx), sheet "Báo cáo lỗi".

## 1. Bảng tổng hợp (đầu file `bug-log.md`)

| Mã lỗi | Tiêu đề | Case | Mức độ | Ưu tiên | Trạng thái | Người báo | Người sửa | Ngày báo | SHA sửa | Kiểm thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | New | | | | | |

## 2. Mục chi tiết

```markdown
### BUG-<MODULE>-<NNN> – <tiêu đề ngắn: chỗ nào sai, sai thế nào>

| Mục | Nội dung |
|---|---|
| Case liên quan | <MODULE>-<US>-<NN> |
| Build | <SHA đang kiểm thử> |
| Môi trường | Local; backend :3000; web-admin :5173 / web-customer :5174; Chrome <phiên bản> |
| Vai trò | CUSTOMER / STAFF / MANAGER / ADMIN / không đăng nhập |
| Mức độ / Ưu tiên | Nghiêm trọng / Cao / Trung bình / Thấp – P1 / P2 / P3 |
| Người báo / Ngày | <tên>, <dd/mm/yyyy> |
| Người sửa | <tên> |
| Trạng thái | New |

**Điều kiện trước:** <dữ liệu, trạng thái cần có>

**Các bước tái hiện:**
1. ...
2. ...

**Kết quả mong đợi:** <theo test case / tiêu chí chấp nhận>

**Kết quả thực tế:** <mã HTTP, `code`, thông báo, dữ liệu sai>

**Minh chứng:** <tên file ảnh / JSON / đoạn log, đã che token và dữ liệu cá nhân>

**Ghi chú sửa lỗi:** <người sửa ghi nguyên nhân, SHA commit sửa>

**Kiểm thử lại:** <ngày, build, Pass / Fail, người kiểm thử>
```

## 3. Ví dụ đã điền

| Mã lỗi | Tiêu đề | Case | Mức độ | Ưu tiên | Trạng thái | Người báo | Người sửa | Ngày báo | SHA sửa | Kiểm thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| BUG-DLV-001 | Nhập COD sai vẫn chuyển đơn sang Đã giao khi COD đơn bằng 0 | DLV-29-06 | Nghiêm trọng | P1 | Closed | Kiên | Kiên | 12/12/2026 | `abc1234` | Pass 13/12 |

### BUG-DLV-001 – Nhập COD sai vẫn chuyển đơn sang Đã giao khi COD đơn bằng 0

> Ví dụ minh họa cách ghi, không phải lỗi thật của hệ thống.

| Mục | Nội dung |
|---|---|
| Case liên quan | DLV-29-06 |
| Build | `1a2b3c4` |
| Môi trường | Local; backend :3000; Chrome 131 |
| Vai trò | STAFF |
| Mức độ / Ưu tiên | Nghiêm trọng – P1 (ghi sai tiền) |
| Người báo / Ngày | Kiên, 12/12/2026 |
| Người sửa | Kiên |
| Trạng thái | Closed |

**Điều kiện trước:** đơn không thu hộ (`codAmountVnd = 0`), trạng thái `OUT_FOR_DELIVERY`.

**Các bước tái hiện:**
1. Đăng nhập STAFF.
2. Gọi `POST /orders/:id/delivery/confirm` với `codCollectedVnd: 50000`.

**Kết quả mong đợi:** HTTP 409 / `COD_AMOUNT_MISMATCH`; đơn không đổi.

**Kết quả thực tế:** HTTP 200; đơn `DELIVERED`; có giao dịch COD 50.000.

**Minh chứng:** `DLV-29-06_20261212_cod-zero-accepted.json`

**Ghi chú sửa lỗi:** thiếu kiểm tra khi COD của đơn bằng 0. Đã sửa ở `abc1234`, thêm unit test.

**Kiểm thử lại:** 13/12/2026, build `abc1234`, Pass, Kiên.

## 4. Lưu ý khi báo lỗi

- Một lỗi một mục. Không gộp nhiều lỗi vào một mã.
- Tiêu đề nói rõ chỗ sai, không ghi chung chung kiểu "lỗi trả hàng".
- Bước tái hiện phải để người khác làm lại được trên máy của họ.
- Che token, mật khẩu, số điện thoại, địa chỉ trong ảnh và log trước khi lưu.
