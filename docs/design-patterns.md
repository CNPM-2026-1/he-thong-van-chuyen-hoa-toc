# Đối chiếu design pattern trong mã nguồn

Phạm vi: mã trên `develop` tại commit [`9ee6169`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/tree/9ee6169) (07/12/2026, sau PR #6, phạm vi Sprint 3). Người soạn: Mạnh.

Tài liệu này chỉ ghi **cái đã có trong code**, kèm link tới đúng dòng (link ghim vào commit trên nên không bị lệch khi code thay đổi). Mẫu nào chưa có hoặc chỉ có một phần thì ghi rõ, không đề xuất sửa kiến trúc.

## 1. Tóm tắt

| Mẫu | Có trong code? | Ở đâu | Ghi chú ngắn |
|---|---|---|---|
| [MVC (theo lớp)](#2-mvc-theo-lớp) | Có | Backend: controller → service → Prisma; giao diện React tách riêng | Kiểu REST API theo lớp, không phải MVC render view trên server |
| [Repository](#3-repository) | Một phần | `PrismaService` + Prisma Client | Prisma Client đóng vai lớp truy cập dữ liệu; không có lớp repository riêng cho từng bảng |
| [Singleton](#4-singleton) | Có (do framework quản lý) | 22 provider NestJS, `PrismaService` dùng chung toàn ứng dụng | Không phải Singleton GoF tự cài |
| [Strategy](#5-strategy) | Chưa có ở nghiệp vụ | Tính cước dùng `if` theo mức dịch vụ | Chỉ có dạng gần giống ở web quản trị: chọn API thật / API giả |
| [Observer](#6-observer) | Có | Socket.IO: service phát sự kiện, trình duyệt đăng ký theo room | Kèm thông báo lưu CSDL cho người không online |

Các mẫu khác thấy rõ trong code: [Dependency Injection](#71-dependency-injection), [chuỗi xử lý request](#72-chuỗi-xử-lý-request-guard--pipe--filter), [decorator metadata](#73-decorator-metadata), [máy trạng thái dạng bảng](#74-máy-trạng-thái-dạng-bảng), [Unit of Work + Idempotency](#75-unit-of-work-và-idempotency), [thành phần dùng chung theo cấu hình](#76-thành-phần-crud-dùng-chung-theo-cấu-hình).

## 2. MVC (theo lớp)

| Lớp | Bằng chứng |
|---|---|
| Controller: nhận request, kiểm quyền, gọi service | [`orders.controller.ts` L11–13](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/orders/orders.controller.ts#L11-L13), hàm tiếp nhận [L46–57](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/orders/orders.controller.ts#L46-L57) |
| Service (Model, nghiệp vụ): kiểm điều kiện, tính lại cước, ghi lịch sử | [`orders.service.ts` L210–211](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/orders/orders.service.ts#L210-L211) |
| Dữ liệu | [`prisma/schema.prisma`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/prisma/schema.prisma), truy cập qua `PrismaService` |
| View | Hai web React: [`web-admin/src/pages`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/tree/9ee6169/web-admin/src/pages), [`web-customer/src/pages`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/tree/9ee6169/web-customer/src/pages) |

**Cách hoạt động:** backend có 18 controller, mỗi controller chỉ đọc tham số, gắn quyền (`@Roles`) rồi gọi đúng một hàm service. Mọi quy tắc nghiệp vụ (ví dụ "chỉ tiếp nhận đơn ở bến gửi", "COD phải khớp") nằm trong service. Giao diện là hai ứng dụng React riêng, gọi REST API.

**Nhận định:** đây là MVC theo kiểu **REST API phân lớp** (controller – service – data), không phải MVC kinh điển nơi server render HTML. Phần View hoàn toàn nằm ở frontend.

## 3. Repository

| Bằng chứng | Nội dung |
|---|---|
| [`prisma.service.ts` L4–13](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/prisma/prisma.service.ts#L4-L13) | `PrismaService` kế thừa `PrismaClient`, mở/đóng kết nối theo vòng đời ứng dụng |
| [`prisma.module.ts` L5–8](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/prisma/prisma.module.ts#L5-L8) | Module `@Global()` cung cấp `PrismaService` cho mọi service |
| [`pricing.service.ts` L60–71](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/pricing/pricing.service.ts#L60-L71) | Ví dụ truy vấn bảng giá hiệu lực bằng API của Prisma (`findFirst`, điều kiện theo ngày) |

**Cách hoạt động:** service không viết SQL. Mọi thao tác đọc/ghi đi qua các "repository" mà Prisma sinh tự động từ schema (`prisma.order`, `prisma.trip`, …). Rà toàn bộ `backend/src` không có `$queryRaw` hay `$executeRaw`.

**Nhận định:** có **một phần**. Prisma Client đóng vai repository chung (giấu SQL, trả object có kiểu). Nhưng nhóm **không** viết lớp `OrderRepository`, `TripRepository` riêng; service gọi thẳng Prisma Client. Vì vậy muốn đổi sang hệ quản trị CSDL khác thì dễ (Prisma lo), còn muốn thay hẳn cách lưu trữ thì phải sửa service.

## 4. Singleton

| Bằng chứng | Nội dung |
|---|---|
| 22 lớp `@Injectable()` trong `backend/src` (service, 2 guard, `RealtimeGateway`, `IdempotencyService`) | Scope mặc định của NestJS là singleton: mỗi lớp chỉ tạo **một** đối tượng cho cả ứng dụng |
| [`prisma.service.ts` L4–5](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/prisma/prisma.service.ts#L4-L5) + [`prisma.module.ts` L5](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/prisma/prisma.module.ts#L5) | Một `PrismaService` duy nhất, dùng chung một pool kết nối PostgreSQL |
| [`realtime.gateway.ts` L28–30](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/realtime/realtime.gateway.ts#L28-L30) | Một gateway Socket.IO duy nhất, mọi service gọi chung để phát sự kiện |

**Nhận định:** Singleton **do container DI của NestJS quản lý**, không phải lớp tự cài kiểu GoF (biến `static instance`, constructor `private`). Không có lớp nào đổi scope sang `REQUEST` hay `TRANSIENT`. So với trước Sprint 3 giảm từ 23 xuống 22 vì đã xóa `SmsService` khi bỏ OTP.

## 5. Strategy

| Bằng chứng | Nội dung |
|---|---|
| [`pricing.service.ts` L81–97](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/pricing/pricing.service.ts#L81-L97) | Hàm `calculate` tính cước; phụ phí hỏa tốc chọn bằng biểu thức `serviceLevel === EXPRESS ? … : 0` ([L84–87](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/pricing/pricing.service.ts#L84-L87)) |
| [`crudApi.js` L7–18](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/src/services/crudApi.js#L7-L18), [`mockApi.js` L25](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/src/mock/mockApi.js#L25) | Web quản trị có hai cài đặt cùng giao diện (`list`, `create`, `update`, `remove`): gọi backend thật hoặc dữ liệu giả; chọn một lần theo biến `VITE_USE_MOCK` |

**Nhận định:** **chưa có Strategy trong nghiệp vụ.** Chỉ có hai mức dịch vụ (Tiêu chuẩn, Hỏa tốc) và công thức khác nhau ở một hệ số, nên code dùng một biểu thức điều kiện. Không có interface "chiến lược tính cước" với các lớp cài đặt thay thế nhau.

Chỗ gần với Strategy nhất là `crudApi` ở web quản trị: hai đối tượng cùng giao diện, trang danh mục không biết đang dùng cái nào. Tuy vậy lựa chọn chỉ diễn ra một lần lúc build, không đổi khi chạy.

Kế hoạch cũ định áp Strategy cho kênh gửi SMS OTP; phần này đã bỏ cùng OTP ở Sprint 3 (PB-34).

## 6. Observer

| Vai trò | Bằng chứng |
|---|---|
| Subject (nơi phát) | [`realtime.gateway.ts` L134–154](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/realtime/realtime.gateway.ts#L134-L154): `emitToOrder`, `emitToUser` gửi sự kiện tới room `order:<id>`, `user:<id>` |
| Nơi tạo sự kiện | Service gọi gateway sau khi đổi trạng thái, ví dụ [`delivery.service.ts` L97](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/delivery/delivery.service.ts#L97) (`order:status_changed`). Có 26 chỗ phát trong 7 service: delivery, incidents, manifest, orders, trips, cod, notifications |
| Observer (nơi nghe) | Trang chi tiết đơn của khách đăng ký và hủy đăng ký: [`OrderDetail.jsx` L33–50](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-customer/src/pages/OrderDetail.jsx#L33-L50); chuông thông báo: [`App.jsx` L31](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-customer/src/App.jsx#L31) |
| Thông báo lưu lại | [`notifications.service.ts` L37](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/notifications/notifications.service.ts#L37) phát `notification:new`; [`notifyManagers` L50–65](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/notifications/notifications.service.ts#L50-L65) gửi cho mọi quản lý khi có sự cố |

**Cách hoạt động:** khi mở trang chi tiết đơn, trình duyệt vào room của đơn (`room:join`). Nhân viên bấm "Xác nhận đã trả hàng" thì service phát `order:status_changed`, mọi trang đang mở đơn đó tự tải lại, không cần F5. Rời trang thì `room:leave` và gỡ listener. Thông báo còn được ghi vào bảng `notifications` để người không online vẫn xem được sau.

**Nhận định:** Observer dạng **publish/subscribe qua Socket.IO**, có lọc người nghe theo room và kiểm quyền khi vào room. Đã kiểm qua kịch bản E2E: khách thấy trạng thái đổi ở [E2E-01](testing/e2e-scenarios.md#e2e-01), quản lý nhận thông báo sự cố ở [E2E-03.S02](testing/e2e-scenarios.md#e2e-03s02). Web quản trị chưa nghe sự kiện realtime, phải bấm "Tải lại".

## 7. Mẫu khác thấy trong code

### 7.1. Dependency Injection

Service nhận phụ thuộc qua constructor, NestJS tự tạo và truyền vào. Ví dụ [`orders.controller.ts` L13](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/orders/orders.controller.ts#L13), [`pricing.service.ts` L33–34](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/pricing/pricing.service.ts#L33-L34). Nhờ vậy unit test thay `PrismaService` bằng đối tượng giả được (9 file `*.spec.ts`, 61 test).

### 7.2. Chuỗi xử lý request (guard → pipe → filter)

Mỗi request đi qua một chuỗi cố định trước khi tới controller:

1. [`JwtAuthGuard`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/guards/jwt-auth.guard.ts#L10-L19): kiểm token, bỏ qua route có `@Public()`.
2. [`RolesGuard`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/guards/roles.guard.ts#L8-L20): so vai trò với `@Roles(...)`, sai thì 403.
3. `ValidationPipe`: kiểm DTO, field lạ hoặc sai kiểu thì 400.
4. Lỗi ở bất kỳ bước nào đều về [`AllExceptionsFilter`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/filters/all-exceptions.filter.ts#L16-L19), trả cùng dạng `{code, message}`.

Hai guard đăng ký toàn cục ở [`app.module.ts` L51–52](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/app.module.ts#L51-L52), pipe và filter ở [`main.ts` L15–16](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/main.ts#L15-L16). Đây là cơ chế pipeline của NestJS, tương tự Chain of Responsibility: mỗi khâu có thể chặn request hoặc cho đi tiếp.

### 7.3. Decorator metadata

[`@Roles`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/decorators/roles.decorator.ts#L6), [`@Public`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/decorators/public.decorator.ts#L5), [`@CurrentUser`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/decorators/current-user.decorator.ts#L5) gắn thông tin lên hàm controller để guard đọc lại. Đây là decorator của TypeScript (gắn metadata), **không phải** mẫu Decorator GoF (bọc đối tượng để thêm hành vi).

### 7.4. Máy trạng thái dạng bảng

Trạng thái chuyến xe chỉ được đổi theo bảng [`ALLOWED_TRANSITIONS` L18–26](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/trips/trips.service.ts#L18-L26); đổi sai thứ tự trả 409 `INVALID_TRIP_STATUS_TRANSITION` ([L180–186](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/trips/trips.service.ts#L180-L186)). Web quản trị dùng đúng bảng này để chỉ hiện nút trạng thái kế tiếp ([`tripStatus.jsx`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/src/pages/trips/tripStatus.jsx)).

Đây là máy trạng thái **dạng bảng tra**, không phải mẫu State GoF (mỗi trạng thái một lớp). Trạng thái đơn hàng ([sơ đồ `order-state.puml`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/docs/diagrams/order-state.puml)) kiểm bằng điều kiện trong từng hàm service, chưa gom thành một bảng chung.

### 7.5. Unit of Work và Idempotency

[`IdempotencyService.execute` L26–35](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/idempotency.service.ts#L26-L35) nhận một hàm `work` và chạy nó trong **một transaction** ([L61](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/idempotency.service.ts#L61)). Trong đó, đổi trạng thái đơn, ghi lịch sử, tạo giao dịch COD hoặc thành công hết, hoặc hủy hết. Khóa `Idempotency-Key` cùng mã băm nội dung ([L52–54](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/backend/src/common/idempotency.service.ts#L52-L54)) giúp bấm hai lần không tạo dữ liệu trùng (US-20, case [RCV-20-01, RCV-20-02](testing/cases/RCV-test-cases.md#rcv-20-01)).

### 7.6. Thành phần CRUD dùng chung theo cấu hình

[`CrudPage.jsx` L8–24](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/src/components/crud/CrudPage.jsx#L8-L24): một trang danh mục chỉ cần khai báo tên, `resource`, danh sách cột và ô nhập; phần bảng, phân trang, form, gọi API do thành phần chung lo. Có 6 trang dùng lại (5 danh mục và Tài khoản), ví dụ [`StationsPage.jsx`](https://github.com/CNPM-2026-1/he-thong-van-chuyen-hoa-toc/blob/9ee6169/web-admin/src/pages/catalog/StationsPage.jsx). Gần với Template Method về ý tưởng (khung cố định, phần khác nhau do trang con cung cấp), nhưng cài bằng component và tham số chứ không bằng kế thừa.

## 8. Kết luận

- Có rõ ràng: MVC theo lớp, Singleton (qua DI), Observer, cùng DI, pipeline guard/pipe/filter, máy trạng thái chuyến, Unit of Work.
- Có một phần: Repository (dùng Prisma Client, không có lớp repository riêng).
- Chưa có trong nghiệp vụ: Strategy. Bài toán tính cước hiện chỉ có hai mức dịch vụ nên một biểu thức điều kiện là đủ.

Các nhận định "chưa có" chỉ mô tả code hiện tại, không phải yêu cầu phải bổ sung.
