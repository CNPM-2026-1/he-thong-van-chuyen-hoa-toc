# Test case AUTH – Tài khoản, xác thực, phân quyền

Phạm vi: US-01 – 06. Phụ trách module theo [kế hoạch kiểm thử](../test-plan.md#31-trong-phạm-vi): Việt. Người soạn và chạy lượt này: Mạnh.

Kết quả lượt **RUN-20261207-01** trên `develop` `9ee6169` (07/12/2026): **17/17 Pass**. Môi trường, cách chạy lại: [báo cáo chạy kiểm thử](../test-execution-report.md).

| Mã | User story | Vai trò | Tên case | Điều kiện trước | Các bước | Dữ liệu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| <a id="auth-01-01"></a>AUTH-01-01 | US-01 | Khách | Khách đăng ký tài khoản bằng số điện thoại mới | Số điện thoại chưa có trong hệ thống | POST /auth/register | Họ tên, SĐT mới, mật khẩu 12 ký tự | HTTP 201; tài khoản vai trò CUSTOMER; phản hồi không chứa mật khẩu/hash | HTTP 201; role CUSTOMER; không có trường mật khẩu | **Pass** |
| <a id="auth-01-02"></a>AUTH-01-02 | US-01 | Khách | Đăng ký trùng số điện thoại | SĐT của tài khoản khách mẫu đã tồn tại | POST /auth/register | SĐT 0900000001 | HTTP 409; không tạo tài khoản mới | HTTP 409 / DUPLICATE | **Pass** |
| <a id="auth-01-03"></a>AUTH-01-03 | US-01 | Khách | Đăng ký với mật khẩu ngắn và SĐT sai định dạng | — | POST /auth/register | Mật khẩu 5 ký tự; SĐT "12345" | HTTP 400 / VALIDATION_ERROR, thông báo nêu đúng trường sai | HTTP 400 / VALIDATION_ERROR; "phone không hợp lệ" | **Pass** |
| <a id="auth-02-01"></a>AUTH-02-01 | US-02 | Mọi vai trò | Đăng nhập bằng email đúng mật khẩu | Tài khoản nhân viên mẫu đang hoạt động | POST /auth/login | staff@example.com | HTTP 200; có accessToken, refreshToken; user.role = STAFF | HTTP 200; role STAFF; có refreshToken | **Pass** |
| <a id="auth-02-02"></a>AUTH-02-02 | US-02 | Mọi vai trò | Đăng nhập bằng số điện thoại | Tài khoản quản lý mẫu | POST /auth/login | SĐT 0900000004 | HTTP 200; user.role = MANAGER | HTTP 200; role MANAGER | **Pass** |
| <a id="auth-02-03"></a>AUTH-02-03 | US-02 | Mọi vai trò | Đăng nhập sai mật khẩu | Tài khoản khách mẫu | POST /auth/login | Mật khẩu sai | HTTP 401; thông báo không tiết lộ tài khoản có tồn tại hay không | HTTP 401 / INVALID_CREDENTIALS; tài khoản không tồn tại cũng HTTP 401 / INVALID_CREDENTIALS, cùng thông báo "Sai tài khoản hoặc mật khẩu" | **Pass** |
| <a id="auth-02-04"></a>AUTH-02-04 | US-44 (đã loại) | Tài xế cũ | Tài khoản tài xế cũ không đăng nhập được (PB-35) | Đã chạy migration bỏ vai trò DRIVER | POST /auth/login | driver@example.com | HTTP 401 | HTTP 401 / INVALID_CREDENTIALS | **Pass** |
| <a id="auth-03-01"></a>AUTH-03-01 | US-03 | Mọi vai trò | Làm mới phiên, refresh token chỉ dùng một lần | Vừa đăng nhập, có refreshToken | 1. POST /auth/refresh<br>2. Gọi lại với refreshToken cũ | refreshToken | 1. HTTP 200, cặp token mới<br>2. HTTP 401 | 1. HTTP 200; 2. HTTP 401 / TOKEN_INVALID | **Pass** |
| <a id="auth-03-02"></a>AUTH-03-02 | US-03 | Mọi vai trò | Đăng xuất thu hồi refresh token | Vừa đăng nhập | 1. POST /auth/logout<br>2. POST /auth/refresh bằng token đã đăng xuất | refreshToken | 1. HTTP 200/204<br>2. HTTP 401 | 1. HTTP 200; 2. HTTP 401 / TOKEN_INVALID | **Pass** |
| <a id="auth-04-01"></a>AUTH-04-01 | US-04 | ADMIN | Admin tạo tài khoản quản lý | Đăng nhập ADMIN | POST /users | role MANAGER, SĐT mới | HTTP 201; role MANAGER | HTTP 201; role MANAGER | **Pass** |
| <a id="auth-04-02"></a>AUTH-04-02 | US-04 | MANAGER | Quản lý không tạo được tài khoản quản lý khác | Đăng nhập MANAGER | POST /users | role MANAGER | HTTP 403; không tạo tài khoản | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="auth-04-03"></a>AUTH-04-03 | US-04 | ADMIN | Không tạo được tài khoản vai trò DRIVER (PB-35) | Đăng nhập ADMIN | POST /users | role DRIVER | HTTP 400 / VALIDATION_ERROR | HTTP 400 / VALIDATION_ERROR | **Pass** |
| <a id="auth-05-01"></a>AUTH-05-01 | US-05 | MANAGER | Khóa tài khoản nhân viên thì không đăng nhập lại được | Một tài khoản STAFF mới tạo | 1. PATCH /users/:id/status LOCKED<br>2. Nhân viên đăng nhập<br>3. Dùng refresh token cũ | status LOCKED | 1. HTTP 200<br>2. Bị từ chối (401/403)<br>3. HTTP 401 | 1. HTTP 200; 2. HTTP 403 / ACCOUNT_LOCKED; 3. HTTP 401 / TOKEN_INVALID | **Pass** |
| <a id="auth-05-02"></a>AUTH-05-02 | US-05 | MANAGER | Mở khóa thì đăng nhập lại được | Tài khoản STAFF đang bị khóa | 1. PATCH status ACTIVE<br>2. Đăng nhập | status ACTIVE | HTTP 200 ở cả hai bước | 1. HTTP 200; 2. HTTP 200 | **Pass** |
| <a id="auth-06-01"></a>AUTH-06-01 | US-06 | CUSTOMER | Khách gọi API quản lý tài khoản bị chặn ở backend | Đăng nhập CUSTOMER | GET /users | — | HTTP 403 / FORBIDDEN | HTTP 403 / FORBIDDEN | **Pass** |
| <a id="auth-06-02"></a>AUTH-06-02 | US-06 | Không đăng nhập | Gọi API cần đăng nhập khi không có token | — | GET /orders không gửi Authorization | — | HTTP 401 / UNAUTHENTICATED | HTTP 401 / UNAUTHORIZED | **Pass** |
| <a id="auth-00-01"></a>AUTH-00-01 | — | Mọi vai trò | Lỗi trả về đúng định dạng {code, message}, không lộ stack trace | — | GET /orders/<uuid không tồn tại> | uuid ngẫu nhiên | HTTP 404; body chỉ có code, message (có thể thêm details); không có stack | HTTP 404 / NOT_FOUND; các trường: code, message | **Pass** |

Mỗi case tự tạo dữ liệu riêng (đơn, chuyến, xe, tài xế) qua API ở bước "Điều kiện trước", không sửa tay CSDL. Kịch bản chạy tự động: [`scripts/api-cases.mjs`](../scripts/api-cases.mjs).
