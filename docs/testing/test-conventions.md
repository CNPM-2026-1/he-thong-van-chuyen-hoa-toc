# Quy ước mã kiểm thử

Áp dụng cho mọi tài liệu trong `docs/testing/`. Quy ước theo cách Linh đã dùng ở [test plan TRP](linh-test-plan.md) (`TRP-21-01`), mở rộng cho cả nhóm.

## 1. Mã module

| Mã | Module | User story |
|---|---|---|
| `AUTH` | Tài khoản, xác thực, phân quyền | US-01 – 06 |
| `CAT` | Danh mục: bến, tuyến, xe, tài xế, bảng giá | US-07 – 11 |
| `ORD` | Tính cước, đặt đơn, hủy đơn | US-12 – 17 |
| `RCV` | Tiếp nhận tại quầy bến gửi | US-18 – 20 |
| `TRP` | Chuyến xe, phiếu kê, xếp/dỡ kiện | US-21 – 26 |
| `DLV` | Trả hàng tại quầy bến nhận, hoàn hàng | US-27, 29 – 32 |
| `COD` | Tiền thu hộ, đối soát | US-33, 34 |
| `INC` | Sự cố | US-35 – 37 |
| `TRK` | Tra cứu, theo dõi, thông báo | US-38 – 40 |
| `STA` | Thống kê | US-42, 43 |

## 2. Bảng mã

| Loại | Mẫu | Ví dụ | Ghi chú |
|---|---|---|---|
| Test case API | `<MODULE>-<US>-<NN>` | `ORD-13-02` | `<US>` là số user story (2 chữ số), `<NN>` đánh số từ 01 trong story |
| Test case không gắn một story | `<MODULE>-00-<NN>` | `AUTH-00-01` | Ví dụ: kiểm tra chung định dạng lỗi, CORS |
| Test case giao diện | `UI-<màn hình>-<NN>` | `UI-KH03-01`, `UI-QT05-02` | Mã màn hình theo [wireframe](../ui/wireframes.md), bỏ dấu gạch (KH-03 → KH03) |
| Kịch bản E2E | `E2E-<NN>` | `E2E-02` | Bước trong kịch bản: `E2E-02.S05` |
| Mục hồi quy | `REG-<MODULE>-<NN>` | `REG-DLV-04` | Checklist chạy lại sau khi sửa lỗi |
| Request Postman | `API-<NNN>` | `API-047` | Số thứ tự trong collection gốc |
| Lỗi | `BUG-<MODULE>-<NNN>` | `BUG-DLV-003` | Đánh số riêng theo module, không dùng lại số đã cấp |
| Lần chạy | `RUN-<YYYYMMDD>-<NN>` | `RUN-20261212-01` | Một lần chạy bộ case trên một build |
| Minh chứng | `<MÃ>_<YYYYMMDD>_<mo-ta-ngan>.<ext>` | `DLV-29-03_20261212_cod-mismatch-409.png` | Mô tả không dấu, nối bằng gạch ngang |

## 3. Trạng thái

**Test case:**

| Trạng thái | Ý nghĩa |
|---|---|
| Not Run | Chưa chạy. Trạng thái ban đầu của mọi case |
| Pass | Kết quả thực tế đúng kết quả mong đợi, có minh chứng |
| Fail | Kết quả sai; phải có mã lỗi `BUG-...` đi kèm |
| Blocked | Không chạy được vì lỗi khác hoặc môi trường; ghi lý do |
| N/A | Không còn áp dụng do đổi phạm vi; ghi lý do |

**Lỗi:** New → Assigned → Fixed → Closed; nhánh khác: Reopened, Rejected, Deferred (xem [kế hoạch kiểm thử](test-plan.md#72-vòng-đời-lỗi)).

**Mức độ lỗi:** Nghiêm trọng, Cao, Trung bình, Thấp. **Ưu tiên:** P1, P2, P3.

## 4. Viết test case

- Tên case bắt đầu bằng vai trò và hành động: "STAFF xác nhận đã giao với COD đúng".
- Kết quả mong đợi ghi cụ thể: mã HTTP, `code` lỗi, trạng thái mới, dữ liệu phải có. Ví dụ: "HTTP 409 / `COD_AMOUNT_MISMATCH`; đơn vẫn `OUT_FOR_DELIVERY`."
- Dùng đúng tên trạng thái trong code (`AT_DESTINATION`), có thể ghi kèm nhãn tiếng Việt.
- Mỗi case chỉ kiểm tra một điều. Chuỗi thao tác dài để vào kịch bản E2E.
- Không ghi mật khẩu, token, số điện thoại thật trong case; ghi "tài khoản STAFF mẫu".

## 5. Tệp và commit

| Nội dung | Vị trí |
|---|---|
| Test case module | `docs/testing/cases/<MODULE>-test-cases.md` |
| Test case giao diện | `docs/testing/cases/UI-test-cases.md` |
| Danh sách lỗi | `docs/testing/bug-log.md` |
| Minh chứng | `docs/testing/artifacts/<RUN-...>/` |

- Unit test đặt cạnh file code: `<tên>.service.spec.ts`; `describe('<TênService>')`, `it('<hành vi mong đợi>')`.
- Nhánh: `test/<module>-<mo-ta>`, ví dụ `test/dlv-test-cases`.
- Commit: `test(<module>): ...` cho test code/collection, `docs(test): ...` cho tài liệu.
