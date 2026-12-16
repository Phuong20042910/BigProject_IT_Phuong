# Bản đồ mã nguồn backend

Request đi qua `server.js`, `api.js`, bảng route và module nghiệp vụ. Module nghiệp vụ dùng adapter SQLite hoặc PostgreSQL theo cấu hình môi trường. [Cách chạy và tiến độ](README.md) · [Danh sách API](API_BACKEND_VA_FRONTEND.md)

| Khi cần sửa | Điểm bắt đầu |
|---|---|
| HTTP, quyền truy cập và payload | [Dispatcher](src/http/api.js) · [Bảng route](src/http/routes.js) · [Đọc JSON](src/http/request-body.js) · [OpenAPI](src/http/swagger.js) |
| Đăng nhập, mật khẩu và lời mời | [Xác thực](src/modules/auth.js) · [Băm mật khẩu](src/modules/passwords.js) · [Lời mời](src/modules/invitations.js) · [Gửi email](src/integrations/invitation-email.js) |
| Danh mục, giữ chỗ và soát vé | [Sự kiện](src/modules/catalog.js) · [Đơn và tồn kho](src/modules/orders.js) · [Voucher](src/modules/vouchers.js) · [Vé](src/modules/tickets.js) |
| Cấu hình và database | [Môi trường](src/environment.js) · [SQLite](src/db/database.js) · [PostgreSQL và migration](src/db/postgres.js) |
| Kiểm thử các luồng API | [Bộ test](test/api.test.js) |

## Danh mục file

### Cấu hình dự án

- [package.json](package.json)

### Database và migration

- [src/db/database.js](src/db/database.js)
- [src/db/postgres.js](src/db/postgres.js)
- [src/db/schema.business.sql](src/db/schema.business.sql)
- [src/db/schema.invitations.sql](src/db/schema.invitations.sql)
- [src/db/schema.postgres.sql](src/db/schema.postgres.sql)
- [src/db/schema.sql](src/db/schema.sql)

### Cấu hình và điểm khởi động

- [src/environment.js](src/environment.js)
- [src/provision-operator.js](src/provision-operator.js)
- [src/run-profile.js](src/run-profile.js)
- [src/seed-events.js](src/seed-events.js)

### Dữ liệu sự kiện mẫu

- [src/data/event-samples.json](src/data/event-samples.json)
- [src/data/seed-events.js](src/data/seed-events.js)
- [src/server.js](src/server.js)

### HTTP và Swagger

- [src/http/api.js](src/http/api.js)
- [src/http/errors.js](src/http/errors.js)
- [src/http/request-body.js](src/http/request-body.js)
- [src/http/routes.js](src/http/routes.js)
- [src/http/swagger.js](src/http/swagger.js)

### Tích hợp bên ngoài

- [src/integrations/invitation-email.js](src/integrations/invitation-email.js)

### Nghiệp vụ

- [src/modules/auth.js](src/modules/auth.js)
- [src/modules/catalog.js](src/modules/catalog.js)
- [src/modules/invitations.js](src/modules/invitations.js)
- [src/modules/orders.js](src/modules/orders.js)
- [src/modules/passwords.js](src/modules/passwords.js)
- [src/modules/tickets.js](src/modules/tickets.js)
- [src/modules/vouchers.js](src/modules/vouchers.js)

### Kiểm thử

- [test/api.test.js](test/api.test.js)
