# FlashStage Backend

API Node.js cho hệ thống bán vé FlashStage. Chế độ mặc định xác thực bằng email và mật khẩu, lưu phiên trong database, giữ chỗ theo tồn kho và hoàn tồn khi hủy hoặc hết hạn. Chưa có cổng thanh toán. Đơn mới dừng ở trạng thái giữ chỗ; API chỉ cấp vé cho đơn đã thanh toán trong luồng demo được bật riêng.

Xem [Danh sách API backend và tình trạng sử dụng trong frontend](API_BACKEND_VA_FRONTEND.md) để tra cứu đầy đủ route, quyền truy cập và màn hình tương ứng.

Tra [bản đồ mã nguồn backend](MA_NGUON.md) để tìm từng file xử lý HTTP, nghiệp vụ, cấu hình, tích hợp email và database.

## Tiến độ backend

**Tiến độ triển khai theo đặc tả doanh nghiệp là 4/8 điểm (50%).** Tám luồng có trọng số bằng nhau. Luồng đạt phạm vi đánh giá được 1 điểm. Luồng có một phần chạy qua API được 0,5 điểm. Luồng chỉ có mô phỏng được 0 điểm. Phần trăm phản ánh phạm vi nghiệp vụ triển khai, tách biệt với kết quả test và triển khai môi trường. [Đặc tả nghiệp vụ](../dac_ta_nghiep_vu_va_luong_chay_doanh_nghiep.md)

| Luồng | Hiện trạng | Điểm |
|---|---|---:|
| 1. Tài khoản và phân quyền | Có email, mật khẩu, phiên lưu DB và lời mời theo tổ chức. Gửi email thật cần cấu hình Resend. | 0,5 |
| 2. Sự kiện và kho | Có API danh mục, tạo sự kiện và tồn theo hạng vé. Chưa vận hành sơ đồ ghế và pool Redis theo đặc tả. | 0,5 |
| 3. Săn vé | Giao dịch DB kiểm tra quota và giữ tồn. Chưa có anti-bot, hàng chờ Redis hay worker RabbitMQ. | 0,5 |
| 4. Checkout | Có API xem trước voucher. Chưa tích hợp cổng thanh toán, IPN và luồng ghi nhận thanh toán thật. | 0,5 |
| 5. Hủy và hết hạn | Backend hủy hoặc tự hết hạn đơn giữ chỗ và hoàn tồn trong giao dịch. | 1 |
| 6. Vé và chuyển nhượng | Có API đọc vé. Phát hành vé hiện chạy qua thanh toán demo, chuyển nhượng và QR ký số chưa có API thật. | 0,5 |
| 7. Soát vé | Soát bằng mã vé, kiểm tra phạm vi tổ chức và chặn trùng qua DB. Chưa xác thực QR động. | 0,5 |
| 8. Đối soát và vận hành | Đã có schema cho thanh toán và đối soát. Chưa có pipeline đối soát, hoàn tiền hay kết quả kiểm thử tải thực tế. | 0 |

Kiểm tra sau đợt tách file đạt 3/3 nhóm test API trên SQLite trong bộ nhớ, gồm phân quyền theo tổ chức, xác thực mật khẩu và luồng giữ vé demo.

## Chạy và kiểm tra

Từ thư mục gốc dự án, dùng Node.js 22.13 trở lên:

```bash
cd backend
npm install
npm start
```

API mặc định nghe tại `http://127.0.0.1:4000`. Thử đăng ký, đăng nhập và giữ chỗ trong [Swagger UI](http://127.0.0.1:4000/flashstage). Chạy `npm test` để kiểm tra handler với SQLite trong bộ nhớ. `GET /health` trả chế độ xác thực và trạng thái hỗ trợ thanh toán.

Giữ thông tin kết nối và khóa dịch vụ trong file `.env` ở thư mục gốc dự án, dùng chung với frontend. Chọn môi trường bằng `npm run start:dev`, `npm run start:test` hoặc `npm run start:prod`. Dev chạy ở cổng 4000, test ở cổng 4001. Production lấy `PORT` từ cấu hình hoặc dùng 4000. Nếu cài dự án trên máy mới, dùng [mẫu .env ở thư mục gốc](../.env.example). Dev và test dùng SQLite khi để trống URL database tương ứng.

| `FLASHSTAGE_ENV` | Database | Cấu hình gửi lời mời |
|---|---|---|
| `development` | `DEV_DATABASE_URL` hoặc `data/flashstage-development.sqlite` | `DEV_RESEND_API_KEY`, `DEV_INVITATION_FROM_EMAIL` |
| `test` | `TEST_DATABASE_URL` hoặc `data/flashstage-test.sqlite` | `TEST_RESEND_API_KEY`, `TEST_INVITATION_FROM_EMAIL` |
| `production` | `DATABASE_URL`, bắt buộc dùng PostgreSQL | `RESEND_API_KEY`, `INVITATION_FROM_EMAIL` |

Supabase đã cấu hình qua `DATABASE_URL` chỉ được chọn khi backend chạy production. Để dùng PostgreSQL cho dev/test, tạo database hoặc dự án Supabase riêng rồi cấu hình URL tương ứng. Backend thực hiện migration trong schema `flashstage` của database được chọn qua TLS. Khi đổi cấu hình, lệnh `provision-operator` cũng dùng database của môi trường đó. Các file SQLite cũ có tên `flashstage.sqlite` và `flashstage-demo.sqlite` không được chuyển dữ liệu tự động sang các file mới.

Dùng `npm run provision-operator:test -- ...` để cấp tài khoản trên test và `npm run provision-operator:prod -- ...` để cấp trên production. Cú pháp tham số giống `provision-operator`.

Đặt `HOST` và `PORT` theo cấu hình hạ tầng. Nếu dùng reverse proxy, phục vụ API qua HTTPS và đặt `CORS_ORIGINS` thành danh sách origin frontend được phép, phân tách bằng dấu phẩy. Mặc định production chỉ hỗ trợ yêu cầu cùng origin từ trình duyệt. Giới hạn đăng nhập theo IP hiện dùng địa chỉ kết nối trực tiếp tới backend, nên các máy khách qua một proxy chia sẻ hạn mức theo IP của proxy.

## Xác thực bằng email và mật khẩu

- `POST /api/auth/register` nhận `{name,email,phone,password}` để đăng ký khách hàng. Thiết lập Manager đầu tiên cần thêm `role: "ORGANIZER_ADMIN"`, `organizationName` và `setupToken`.
- `POST /api/auth/login` nhận `{email,password}`. Cả đăng ký và đăng nhập trả `{token,user}`. Mật khẩu đăng ký cần ít nhất 8 ký tự. Backend lưu hàm băm scrypt và salt thay vì mật khẩu. [Hướng dẫn lưu mật khẩu của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- Gửi `Authorization: Bearer <token>` để gọi API cần quyền. Phiên lưu trong database dưới dạng token đã băm, hết hạn sau 8 giờ và có thể thu hồi qua `POST /api/auth/logout`.
- Các tài khoản cũ từ luồng OTP chưa có mật khẩu. Tài khoản vận hành do người có quyền chạy lệnh backend cấp.

Để thiết lập Manager đầu tiên từ frontend, đặt `MANAGER_SETUP_TOKEN` trong `.env` chung bằng mã hex ngẫu nhiên 64 ký tự, rồi khởi động backend production. Chạy `npm run setup:manager` để mở phiên đăng ký riêng trên máy. Chọn **Manager đầu tiên** và nhập tên tổ chức cùng thông tin tài khoản. Backend tạo tài khoản, tổ chức và quyền thành viên trong cùng giao dịch. Sau khi đã có Manager, lựa chọn này đóng lại. `GET /api/auth/registration-options` chỉ trả trạng thái có thể thiết lập. Nếu thử trong dev/test, dùng `DEV_MANAGER_SETUP_TOKEN` hoặc `TEST_MANAGER_SETUP_TOKEN` riêng.

```bash
npm run provision-operator -- ORGANIZER_ADMIN admin@example.com 0901234567 "Quản trị FlashStage"
npm run provision-operator -- GATEKEEPER gate@example.com 0912345678 "Soát vé cổng A"
```

Lệnh in mật khẩu sinh ngẫu nhiên một lần. Nếu cấp lại mật khẩu cho tài khoản vận hành có sẵn, thêm `--existing` và dùng đúng email, số điện thoại và vai trò của tài khoản. Lệnh cũng thu hồi các phiên cũ. Chức năng đặt lại mật khẩu tự phục vụ chưa có.

## Mời nhân viên soát vé và khách hàng

Backend mặc định áp dụng migration `002_account_invitations` khi khởi động. Người vận hành cấp tài khoản Manager bằng lệnh ở trên, sau đó gán Manager vào tổ chức trong `flashstage.organization_members`. Bản ghi cần `organization_id`, `user_id` của Manager và `role_code = 'ORGANIZER_ADMIN'`. Khi tạo sự kiện cho tổ chức, truyền `organizationId` vào `POST /api/admin/events`. Sự kiện cũ cần được người vận hành gán tổ chức trước khi dùng luồng soát vé theo tổ chức.

| Endpoint | Dữ liệu và quyền |
|---|---|
| `POST /api/admin/invitations` | Bearer token của Manager thuộc tổ chức. Gửi `{organizationId,email,role}` với `GATEKEEPER` hoặc `CUSTOMER`. API trả mã bản ghi lời mời, email, vai trò và hạn dùng. |
| `POST /api/auth/invitations/activate` | Người nhận gửi `{token,name,phone,password}`. Mã trong email dùng một lần và hết hạn sau 24 giờ. Sau khi kích hoạt, đăng nhập bằng email được mời và mật khẩu vừa đặt. |

Manager chỉ mời được trong tổ chức mình quản lý. Nhân viên soát vé được gán vào chính tổ chức đó và chỉ soát được vé của sự kiện thuộc tổ chức. Customer nhận tài khoản khách hàng, với quyền truy cập đơn và vé của chính mình. Lời mời dành cho email chưa có tài khoản. Bảng `account_invitations` lưu người mời, tổ chức, vai trò và thông tin kích hoạt. Mã kích hoạt được băm khi lưu và chỉ gửi đến email người nhận.

Đặt hai biến gửi lời mời tương ứng với môi trường trong file `.env` chung. Dùng địa chỉ gửi đã được xác minh ở Resend. Khi thiếu cấu hình, API gửi lời mời trả `503`. Người nhận có thể dùng mã trong email để gọi API qua Swagger. [API gửi email của Resend](https://resend.com/docs/api-reference/emails/send-email)

## Chế độ frontend cũ

Frontend mặc định gửi email và mật khẩu. Để thử riêng API OTP trong dev/test, đặt `FLASHSTAGE_DEMO_MODE=true` trong file `.env` chung. Chế độ này chỉ nghe ở loopback và dùng SQLite riêng `data/flashstage-development-demo.sqlite` hoặc `data/flashstage-test-demo.sqlite`. Các tài khoản thử là `minhanh@media.vn`, `ops@flashstage.vn`, `gatekeeper@flashstage.vn` với OTP `686868`.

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

Cột Trang mô tả các màn hình demo tương ứng. Xem [bảng API frontend đang gọi](API_BACKEND_VA_FRONTEND.md) để tìm các lời gọi HTTP đã tích hợp.

| Thao tác FE | Trang | API và dữ liệu gửi | Hàm xử lý và câu lệnh ghi |
|---|---|---|---|
| Tạo tài khoản | `/register` | `POST /api/auth/register` với `{name,email,phone,password}` | `register` ghi user và mật khẩu băm trong một giao dịch. Vai trò lấy từ server. |
| Đăng nhập | `/login` → dashboard theo vai trò | `POST /api/auth/login` với `{email,password}` | `signIn` kiểm tra mật khẩu và lưu phiên vào `auth_sessions`. `GET /api/me` đọc phiên và `POST /api/auth/logout` thu hồi phiên. |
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

Khi có nhà cung cấp thanh toán, cần bổ sung khởi tạo giao dịch và webhook xác thực để cập nhật đơn và cấp vé. Endpoint `pay-demo` chỉ có trên SQLite demo. QR ký số, chuyển nhượng, bán sản phẩm flash sale và kiểm thử tải là các phần chưa triển khai trong đợt này.

## Lịch sự kiện và dữ liệu mẫu

Mở [Swagger](http://127.0.0.1:4000/flashstage), rồi chọn nhóm **Sự kiện và hạng vé**. Dùng `GET /api/events?year=2026` hoặc `?year=2027` để lọc theo năm. Manager lấy mã tổ chức qua `GET /api/admin/organizations`, xem danh sách của tổ chức qua `GET /api/admin/events?organizationId=...` và sửa thông tin qua `PATCH /api/admin/events/{id}`.

Bộ [dữ liệu sự kiện mẫu](src/data/event-samples.json) có hai sự kiện cuối năm 2026 và bảy sự kiện năm 2027. Từng sự kiện có nhãn `[Mẫu]` để phân biệt với lịch chính thức và có hạng GA, VIP. Dữ liệu mẫu xuất hiện trong danh sách công khai và chưa được gán tổ chức quản trị.

```bash
npm run seed:events
npm run seed:events -- production
```

Lệnh đầu ghi vào database development, còn lệnh thứ hai ghi vào Supabase production đã cấu hình. Có thể truyền `test` để ghi vào database test. Lần chạy lại bỏ qua mã sự kiện đã tồn tại.

