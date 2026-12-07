# Mẫu test case

Chép phần **Mẫu trống** vào `docs/testing/cases/<MODULE>-test-cases.md`. Cách đặt mã xem [quy ước mã](../test-conventions.md). Bản Excel của cùng mẫu: [MauKiemThu.xlsx](MauKiemThu.xlsx), sheet "Test case".

## 1. Phần đầu file test case của module

```markdown
# Test case – <MODULE>: <tên module>

- Người phụ trách: <tên>
- User story: US-xx – US-yy (xem docs/product/user-stories.md)
- API: <danh sách endpoint>
- Build kiểm thử: <SHA>
- Người xem lại: <tên>, ngày <dd/mm/yyyy>
```

## 2. Bảng test case

Mỗi user story một bảng. Cột **Ưu tiên** theo ưu tiên của hạng mục backlog (Must, Should, Could).

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | Not Run | | |

Ý nghĩa các cột:

| Cột | Ghi gì |
|---|---|
| Mã | `<MODULE>-<US>-<NN>` |
| Tên case | Vai trò + hành động + tình huống |
| Điều kiện trước | Trạng thái dữ liệu cần có, vai trò đăng nhập |
| Các bước | Đánh số 1, 2, 3; mỗi bước một thao tác hoặc một request |
| Dữ liệu vào | Giá trị đưa vào (body request, ô nhập) |
| Kết quả mong đợi | Mã HTTP, `code` lỗi, trạng thái mới, dữ liệu phải ghi |
| Kết quả thực tế | Điền khi chạy. Để trống nếu Not Run |
| Trạng thái | Not Run, Pass, Fail, Blocked, N/A |
| Mã lỗi | `BUG-<MODULE>-<NNN>` khi Fail |
| Minh chứng | Tên file theo quy ước, hoặc `RUN-...` nếu lấy từ báo cáo Newman |

## 3. Ví dụ đã điền (DLV, US-29)

> Ví dụ minh họa cách ghi. Kết quả Pass/Fail trong bảng là giả định, không phải kết quả chạy thật.

**US-29 – Nhân viên xác nhận đã giao và nhập COD.** Tiêu chí: đơn phải *Đang trả hàng*; COD nhập khác COD của đơn trả 409; đúng thì đơn *Đã giao*, ghi giao dịch COD.

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| DLV-29-01 | STAFF xác nhận đã giao, COD đúng | Đơn `OUT_FOR_DELIVERY`, COD đơn 200.000; đăng nhập STAFF | 1. Gọi `POST /orders/:id/delivery/confirm` kèm `Idempotency-Key` mới. 2. Gọi `GET /orders/:id`. 3. Gọi `GET /cod/transactions?tripId=<chuyến của đơn>` bằng MANAGER | `codCollectedVnd: 200000`, `recipientName: "Nguyễn Văn A"` | 1. HTTP 200. 2. Đơn `DELIVERED`, có `deliveredAt`, lịch sử `OUT_FOR_DELIVERY → DELIVERED`. 3. Có 1 giao dịch 200.000, trạng thái `PENDING_REMITTANCE` | Must | HTTP 200; đơn DELIVERED; có 1 giao dịch 200.000 | Pass | | `DLV-29-01_20261212_confirm-ok.png` |
| DLV-29-02 | STAFF nhập COD khác COD của đơn | Như DLV-29-01 | 1. Gọi confirm. 2. Gọi `GET /orders/:id` | `codCollectedVnd: 150000` | 1. HTTP 409 / `COD_AMOUNT_MISMATCH`. 2. Đơn vẫn `OUT_FOR_DELIVERY`, không có giao dịch COD mới | Must | | Not Run | | |
| DLV-29-03 | Xác nhận khi đơn chưa ở *Đang trả hàng* | Đơn `AT_DESTINATION`; đăng nhập STAFF | 1. Gọi confirm | `codCollectedVnd: 200000` | HTTP 409 / `ORDER_NOT_OUT_FOR_DELIVERY` | Must | | Not Run | | |
| DLV-29-04 | CUSTOMER gọi API xác nhận | Đơn `OUT_FOR_DELIVERY`; đăng nhập CUSTOMER chủ đơn | 1. Gọi confirm | `codCollectedVnd: 200000` | HTTP 403 / `FORBIDDEN`; đơn không đổi | Must | | Not Run | | |
| DLV-29-05 | Gửi lại cùng `Idempotency-Key` | Đã chạy DLV-29-01 | 1. Gọi lại confirm với đúng key và body cũ | Như DLV-29-01 | Trả lại đúng kết quả lần đầu; không tạo giao dịch COD thứ hai | Should | | Not Run | | |
| DLV-29-06 | STAFF nhập COD cho đơn không thu hộ | Đơn `OUT_FOR_DELIVERY`, COD đơn bằng 0; đăng nhập STAFF | 1. Gọi confirm. 2. Gọi `GET /orders/:id` | `codCollectedVnd: 50000` | 1. HTTP 409 / `COD_AMOUNT_MISMATCH`. 2. Đơn không đổi | Must | HTTP 200; đơn DELIVERED; có giao dịch 50.000 | Fail | BUG-DLV-001 | `DLV-29-06_20261212_cod-zero-accepted.json` |

## 4. Mẫu trống

```markdown
### US-xx – <tên story>

Tiêu chí chấp nhận: <chép từ user-stories.md>

| Mã | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Ưu tiên | Kết quả thực tế | Trạng thái | Mã lỗi | Minh chứng |
|---|---|---|---|---|---|---|---|---|---|---|
| MOD-xx-01 | | | | | | Must | | Not Run | | |
| MOD-xx-02 | | | | | | Must | | Not Run | | |
```

## 5. Tổng hợp cuối file

```markdown
## Tổng hợp – RUN-<YYYYMMDD>-<NN>, build <SHA>

| Tổng | Pass | Fail | Blocked | Not Run | N/A |
|---|---|---|---|---|---|
| | | | | | |

Lỗi đã báo: BUG-MOD-001, ...
```
