# FlashStage Backend

API Node.js cho bản demo bán vé. Backend dùng SQLite để lưu tài khoản, sự kiện, tồn kho theo hạng vé, voucher, đơn và lượt check-in. Các route frontend hiện vẫn dùng FlashProvider mô phỏng. Tài liệu này chỉ ra chỗ thay mỗi thao tác FE bằng API khi nối hai phần.

## Chạy và kiểm tra

Từ thư mục gốc dự án, dùng Node.js 22.13 trở lên:

```bash
cd backend
npm install
npm start
```

API nghe tại `http://127.0.0.1:4000`. Mở [Swagger UI](http://127.0.0.1:4000/flashstage) để thử request hoặc [OpenAPI JSON](http://127.0.0.1:4000/openapi.json) để đọc đặc tả. Swagger UI tải giao diện từ CDN. Kiểm tra `GET /health`. Có thể đặt biến môi trường `PORT` nếu cổng bận. Chạy `npm test` để thử các handler với SQLite trong bộ nhớ.

`npm start` đọc `.env` trong thư mục backend. Khi có `DATABASE_URL`, backend kết nối PostgreSQL qua TLS, tạo bảng trong schema `flashstage` và thêm dữ liệu demo nếu chưa có. Tài khoản PostgreSQL cần quyền tạo schema và bảng ở lần khởi động đầu tiên. Lấy chuỗi Session pooler trên Supabase, lưu cùng mật khẩu trong `.env` local. Backend dùng [chứng chỉ CA chính thức của Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement) để xác minh kết nối. Khi `DATABASE_URL` để trống, backend dùng `backend/data/flashstage.sqlite`. Dữ liệu SQLite cũ vẫn nằm trong file local. PostgreSQL khởi tạo từ dữ liệu demo.

Trên PostgreSQL, lần khởi động đầu tiên áp dụng [migration nghiệp vụ](src/db/schema.business.sql) trong một giao dịch và ghi nhận vào `schema_migrations`. Schema có 24 bảng theo mô hình nghiệp vụ cùng hai bảng tương thích `users` và `event_details` để API hiện tại tiếp tục hoạt động. Migration bổ sung hồ sơ, hạng vé, chi tiết đơn, thanh toán demo và lượt dùng voucher từ dữ liệu PostgreSQL đã có. Các API dùng cấu trúc mới cho flash sale, ghế, chuyển nhượng, webhook và đối soát cần được triển khai tiếp.

| Tài khoản mẫu | Vai trò |
|---|---|
| `minhanh@media.vn` | Khách hàng |
| `ops@flashstage.vn` | Quản trị sự kiện |
| `gatekeeper@flashstage.vn` | Nhân viên soát vé |

OTP demo là `686868`. Đăng nhập trả về `token` và `user`. Với API cần quyền, gửi header `Authorization: Bearer <token>`. Phiên nằm trong bộ nhớ server và hết hạn sau 8 giờ hoặc sau khi khởi động lại. Dữ liệu nghiệp vụ được lưu trên đĩa.

## Tìm code theo thư mục

| File | Vai trò |
|---|---|
| [server.js](src/server.js) | Mở SQLite, tạo dữ liệu mẫu, khởi động HTTP và chạy bộ hẹn giờ hoàn tồn. |
| [api.js](src/http/api.js) | Đọc request, chọn route, xác thực vai trò, gọi module và trả JSON. |
| [errors.js](src/http/errors.js) | Lỗi HTTP và kiểm tra dữ liệu đầu vào. |
| [schema.sql](src/db/schema.sql) | Bảng và ràng buộc SQLite. |
| [database.js](src/db/database.js) | Kết nối, seed và giao dịch `BEGIN IMMEDIATE`. |
| [auth.js](src/modules/auth.js) | Đăng ký, đăng nhập demo và phiên. |
| [catalog.js](src/modules/catalog.js) | Đọc danh sách sự kiện và hạng vé. |
| [orders.js](src/modules/orders.js) | Tạo đơn giữ chỗ, hủy, hoàn tồn, tính giảm giá, thanh toán và phát hành vé. |
| [vouchers.js](src/modules/vouchers.js) | Tạo, xuất bản và kiểm tra voucher. |
| [tickets.js](src/modules/tickets.js) | Đọc vé của chủ đơn và ghi check-in. |

## Lần theo nút bấm từ FE đến database

Cột Trang mô tả cách bố trí của FE hiện tại. Cột API là endpoint backend đã triển khai, dành cho bước tích hợp.

| Thao tác FE | Trang | API và dữ liệu gửi | Hàm xử lý và câu lệnh ghi |
|---|---|---|---|
| Tạo tài khoản | `/register` | `POST /api/auth/register` với `{name,email,phone,otp}` | `register` trong `auth.js` chạy `INSERT INTO users`; vai trò lấy từ server. |
| Đăng nhập | `/login` → dashboard theo vai trò | `POST /api/auth/login` với `{identifier,otp}` | `signIn` đọc `users` và ghi token vào Map trong bộ nhớ. `GET /api/me` đọc phiên; `POST /api/auth/logout` thu hồi phiên. |
| Đổi tên hồ sơ | Trang hồ sơ theo vai trò | `PATCH /api/me` với `{name}` | Cập nhật tên tài khoản hiện tại. |
| Xem sự kiện | `/events`, `/events/[slug]` | `GET /api/events`, `GET /api/events/{id}` | Đọc thông tin sự kiện, hạng vé và tồn kho. |
| Tạo sự kiện | `/admin/campaigns/new` | `POST /api/admin/events` với `{title,artist,city,venue,eventDate,gaPrice,gaStock,vipPrice,vipStock,maxQuota}` | Lưu sự kiện và hai hạng vé trong cùng giao dịch. `eventDate` theo mẫu `25/01/2027 · 19:30 - 23:00` của FE. Backend dùng giờ bắt đầu theo giờ Việt Nam. |
| Xem voucher quản trị | `/admin/campaigns` | `GET /api/admin/vouchers` | Đọc cả voucher chưa xuất bản và số lượt đã dùng. |
| Giữ chỗ | Sự kiện → `/checkout/[orderId]` | `POST /api/orders` với `{inventoryId,quantity}` | `holdOrder` chạy `UPDATE inventory ... available >= ?` và `INSERT INTO orders` trong cùng giao dịch. ID đơn trả về dùng để mở checkout. |
| Xem và hủy đơn | Checkout hoặc `/my-tickets/orders` | `GET /api/orders`, `GET /api/orders/{id}`, `POST /api/orders/{id}/cancel` | `cancelOrder` cập nhật trạng thái và cộng tồn. `expireOrders` xử lý giữ chỗ hết hạn sau 10 phút. |
| Tạo và xuất bản voucher | `/admin/campaigns` | `POST /api/admin/vouchers` với `{code,headline,discount,minimum,limit,expiresAt}`; `PATCH /api/admin/vouchers/{code}/publication` với `{published:true}` | `createVoucher` chạy `INSERT INTO vouchers`; `publishVoucher` đổi `published`. `expiresAt` là timestamp mili giây hoặc null. |
| Xem ưu đãi | Trang chủ | `GET /api/promotions` | `listPromotions` chỉ đọc mã đã xuất bản, còn hạn và còn lượt. |
| Áp voucher | Checkout | `POST /api/orders/{id}/voucher/quote` với `{code}` | `quoteOrder` kiểm tra chủ đơn, thời gian giữ và điều kiện voucher. Chưa trừ lượt. |
| Xác nhận thanh toán demo | Checkout → Ví vé | `POST /api/orders/{id}/pay-demo` với `{voucherCode}` hoặc `{}` | `payOrderDemo` trừ một lượt voucher, cập nhật đơn `PAID` và `INSERT INTO tickets` trong một giao dịch. Gọi lại với đơn `PAID` trả đơn cũ. Số tiền sau giảm là `total - discount`. |
| Mở hoặc soát vé | `/my-tickets`, `/checkin` | `GET /api/tickets`; `POST /api/checkin/scan` với `{ticketId,gate}` | `listTickets` lọc theo chủ đơn. `checkIn` ghi giờ và cổng qua `UPDATE tickets ... WHERE checked_in_at IS NULL`. Quét lại trả HTTP 409. |

### Phạm vi tiếp theo

Backend này dùng OTP cố định và thanh toán demo, chỉ lắng nghe ở loopback và từ chối chạy với `NODE_ENV=production`. Dữ liệu mẫu gồm hai sự kiện với tồn kho theo hạng vé. Để nối frontend, cần thay dữ liệu mock và các thao tác FlashProvider bằng API, đồng thời dùng ID do API trả về. Kết nối SMS, webhook thanh toán, QR ký số, chuyển nhượng, bán sản phẩm flash sale, đối soát và số liệu dashboard thực nằm ngoài phạm vi hiện tại. SQLite phù hợp demo luồng nghiệp vụ; kiến trúc Redis/RabbitMQ/PostgreSQL và bài đo tải cần được triển khai riêng trước khi kết luận về năng lực chịu tải.

