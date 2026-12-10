# RUN-20261210-01 – Dò lỗi sau khi rà soát code

Ngày 10/12/2026, người chạy: Ninh. Build: `develop` `ae89154` + PR #12 (backend giống `develop`).
Script: [review-probe.mjs](../../scripts/review-probe.mjs). Mỗi case "Fail" là một lỗi tái hiện được, ghi trong [bug-log](../../bug-log.md).

Cách chạy lại (backend :3000 trên DB vừa `npm run db:reset`, web-admin :5173):

```
node docs/testing/scripts/review-probe.mjs docs/testing/artifacts/RUN-20261210-01 api ui
# case socket: chạy backend với JWT_ACCESS_EXPIRES_IN=5s rồi
node docs/testing/scripts/review-probe.mjs docs/testing/artifacts/RUN-20261210-01 socket
```

| Case | Kết quả | Lỗi |
|---|---|---|
| TRP-00-R1 | Fail | BUG-TRP-002 |
| INC-37-R1 | Fail | BUG-INC-002 |
| INC-37-R2 | Fail | BUG-INC-002 |
| INC-37-R3 | Fail | BUG-INC-003 |
| TRP-22-R1 | Fail | BUG-TRP-003 |
| AUTH-02-R1 | Fail | BUG-AUTH-002 |
| TRK-38-R1 | Fail | BUG-AUTH-002 |
| UI-QT01-R1 | Fail | BUG-AUTH-003 |
| AUTH-00-R1 | Fail | BUG-AUTH-004 |
| AUTH-00-R2 | Fail | BUG-AUTH-004 |
| AUTH-01-R1 | Fail | BUG-AUTH-005 |
| STA-42-R1 | Fail | BUG-STA-001 |
| TRK-40-R1 | Fail | BUG-TRK-004 |
| UI-QT10-R1 | Fail | BUG-CAT-002 |
| UI-QT10-R2 | Fail | BUG-CAT-002 |
| RCV-18-R1 | Fail | BUG-RCV-001 |

Chưa tái hiện được, không ghi lỗi: API trả 500 khi gửi thông báo cho quản lý bị lỗi sau khi thao tác đã lưu (`notifyManagers`). Cần làm hỏng CSDL đúng lúc gửi thông báo nên không dò được từ ngoài API.

Không phải lỗi chức năng nên không ghi bug-log: 13 cảnh báo `npm audit` ở backend (thư viện con của NestJS 10), file JS một khối 1,4 MB / 1,0 MB, CI không chạy trên `develop`/`main`.
