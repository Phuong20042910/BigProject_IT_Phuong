# Danh sách API backend và tình trạng sử dụng trong frontend

Backend FlashStage có **25 API nghiệp vụ ở chế độ mặc định** và **24 ở chế độ demo**. Swagger gom theo tài khoản, tổ chức và lời mời, sự kiện, voucher, đơn hàng, soát vé và trạng thái hệ thống. Chế độ demo có nhóm thanh toán mô phỏng riêng. [Khai báo route backend](src/http/routes.js) · [Cách chạy](README.md)

## API nghiệp vụ

| Phương thức | Endpoint | Quyền | Chức năng backend | Màn hình hoặc thao tác FE tương ứng |
|---|---|---|---|---|
| GET | `/api/auth/registration-options` | Công khai | Trả trạng thái có thể thiết lập Manager đầu tiên. | `/register` dùng để hiển thị lựa chọn vai trò. |
| POST | `/api/auth/register` | Công khai hoặc mã thiết lập | Tạo khách hàng. Mã thiết lập dùng một lần cho phép tạo Manager đầu tiên cùng tổ chức. | `/register` gửi thông tin tài khoản và thêm mã thiết lập khi chọn Manager. |
| POST | `/api/auth/login` | Công khai | Kiểm tra email, mật khẩu và trả token cùng hồ sơ. | `/login` gửi `{email,password}`. |
| POST | `/api/auth/logout` | Đã đăng nhập | Thu hồi token của phiên hiện tại. | Đã nối qua `logoutUser`. |
| POST | `/api/admin/invitations` | Manager thuộc tổ chức | Gửi lời mời tài khoản Customer hoặc Gatekeeper. | Thử qua Swagger. |
| POST | `/api/auth/invitations/activate` | Người có mã lời mời | Kích hoạt tài khoản bằng mật khẩu do người nhận chọn. | Thử qua Swagger. |
| GET | `/api/me` | Đã đăng nhập | Đọc hồ sơ của phiên hiện tại. | Chưa gọi. FE dùng hồ sơ trả về từ API đăng nhập hoặc đăng ký. |
| PATCH | `/api/me` | Đã đăng nhập | Cập nhật tên hiển thị. | Đã nối tại trang hồ sơ. |
| GET | `/api/events` | Công khai | Lấy sự kiện và hạng vé. Có thể lọc bằng `?year=2027`. | `/events` lọc theo năm, `/booking` tải danh sách chung. |
| GET | `/api/events/{id}` | Công khai | Lấy chi tiết sự kiện và tồn theo hạng vé. | `/events/[slug]` dùng ID của backend. |
| POST | `/api/admin/events` | Quản trị | Tạo sự kiện và hạng vé. | Form tạo tại `/admin/events` gửi ID tổ chức đã chọn. |
| GET | `/api/admin/organizations` | Quản trị | Liệt kê tổ chức tài khoản hiện tại quản lý. | Bộ chọn tổ chức ở `/admin/events`. |
| GET | `/api/admin/events?organizationId={id}` | Quản trị của tổ chức | Liệt kê sự kiện trong tổ chức, hỗ trợ thêm bộ lọc `year`. | Danh sách ở `/admin/events` cập nhật khi đổi tổ chức. |
| PATCH | `/api/admin/events/{id}` | Quản trị của tổ chức | Sửa tiêu đề, lịch, nghệ sĩ, thành phố hoặc địa điểm. | Nút **Sửa sự kiện** ở `/admin/events`. |
| GET | `/api/promotions` | Công khai | Lấy voucher đã xuất bản, còn hạn và còn lượt. | Đã nối tại trang chủ, `/vouchers`, `/flash-sale` và `/booking`. |
| GET | `/api/admin/vouchers` | Quản trị | Đọc danh sách voucher quản trị, gồm mã chưa xuất bản. | `/admin/campaigns` tải danh sách voucher của backend. |
| POST | `/api/admin/vouchers` | Quản trị | Tạo voucher. | `/admin/campaigns` tạo voucher ở trạng thái chưa xuất bản. |
| PATCH | `/api/admin/vouchers/{code}/publication` | Quản trị | Xuất bản hoặc ẩn voucher theo mã. | `/admin/campaigns` xuất bản hoặc ẩn mã voucher. |
| GET | `/api/orders` | Khách hàng | Lấy đơn hàng của tài khoản hiện tại. | Đã nối tại **Đơn của tôi** trong `/booking`. |
| POST | `/api/orders` | Khách hàng | Giữ số lượng vé theo `inventoryId` và tạo đơn chờ thanh toán. | Đã nối qua nút **Giữ vé** tại `/booking`. |
| GET | `/api/orders/{id}` | Khách hàng | Đọc đơn theo ID, giới hạn theo chủ đơn. | Chưa gọi. `/booking` dùng dữ liệu trong danh sách đơn. |
| POST | `/api/orders/{id}/cancel` | Khách hàng | Hủy giữ chỗ và hoàn tồn. | Đã nối qua nút **Hủy giữ vé** tại `/booking`. |
| POST | `/api/orders/{id}/voucher/quote` | Khách hàng | Tính trước mức giảm từ mã voucher. | Đã nối qua nút **Kiểm tra mã** tại `/booking`. |
| POST | `/api/orders/{id}/pay-demo` | Khách hàng, chỉ chế độ demo | Xác nhận thanh toán demo, ghi lượt dùng voucher và phát hành vé. | Được gọi qua nút **Thanh toán demo** tại `/booking`. |
| GET | `/api/tickets` | Khách hàng | Lấy vé thuộc tài khoản hiện tại. | Đã nối tại **Vé của tôi** trong `/booking`. |
| POST | `/api/checkin/scan` | Soát vé hoặc quản trị | Ghi nhận lượt vào cổng theo `ticketId` và `gate`, kiểm tra vé đã dùng. | Đã nối tại form **Soát vé** trong `/booking`. |

## Kiểm tra dịch vụ và xem hợp đồng API

Backend mặc định chạy tại `http://127.0.0.1:4000`. API yêu cầu đăng nhập dùng header `Authorization: Bearer <token>` với token trả về từ endpoint đăng nhập. [Cách chạy và tài khoản demo](README.md)

| Phương thức | Endpoint | Mục đích |
|---|---|---|
| GET | `/health` | Kiểm tra backend đang phản hồi. |
| GET | `/openapi.json` | Đọc đặc tả OpenAPI. |
| GET | `/flashstage` | Mở Swagger UI. Đường dẫn `/` và `/docs` cũng mở giao diện này. |
| OPTIONS | Các đường dẫn | Xử lý preflight CORS cho frontend local ở cổng 3005. |

Các endpoint hỗ trợ nằm ngoài số đếm API nghiệp vụ. Swagger UI tải đặc tả `/openapi.json` từ backend. [Swagger handler](src/http/swagger.js)

Màn hình Flash Sale sản phẩm, phòng chờ, chọn ghế cụ thể, chuyển nhượng, mô phỏng webhook và đối soát hiện dùng logic demo trên frontend. Các nghiệp vụ này chưa có endpoint tương ứng trong router backend hiện tại. [Hướng dẫn lần theo mã nguồn FE](../frontend/GIAI_THICH_SOURCE_CODE_FE.md)
