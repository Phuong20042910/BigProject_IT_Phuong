# Hướng dẫn đọc mã nguồn frontend FlashStage

FlashStage dùng Next.js App Router để tổ chức màn hình, React Context để chia sẻ state demo và Tailwind CSS để áp dụng màu theo chủ đề. Hãy bắt đầu từ URL của màn hình, tìm nút hoặc form trong `page.tsx`, rồi lần theo hàm xử lý tới `FlashProvider`.

Tên file theo từng nhóm có trong [bản đồ mã nguồn frontend](MA_NGUON.md). `FlashProvider` tập hợp các hook thay vì chứa trực tiếp toàn bộ xử lý. Đọc [phiên đăng nhập](src/features/auth/use-flash-session.ts), [luồng săn vé](src/context/use-demo-hunting.ts), [vòng đời đơn demo](src/context/use-demo-orders.ts), [chiến dịch](src/context/use-demo-campaigns.ts) hoặc [telemetry](src/context/use-flash-telemetry.ts) theo hành vi cần sửa.

## 1. Từ URL đến component

| Vị trí | Vai trò |
|---|---|
| [Layout gốc](src/app/layout.tsx) | Bọc các màn hình bằng `FlashProvider`. Navbar, hộp thoại săn vé và thông báo nằm cùng provider nên dùng chung state với trang hiện tại. |
| [Các route](src/app) | Mỗi `page.tsx` là điểm vào của một màn hình. Ví dụ `(customer)/events/[slug]/page.tsx` tạo đường dẫn `/events/<slug>`. Nhóm trong ngoặc tròn tổ chức mã theo vai trò và được bỏ qua trong URL. |
| [Features](src/features) | Tập hợp các thành phần theo nghiệp vụ như form xác thực, sơ đồ ghế, hộp thoại săn vé, tóm tắt đơn và voucher. |
| [Components](src/components) | Điều hướng, thông báo, dashboard và hồ sơ dùng chung. |
| [Context](src/context/flash-context.tsx) | `useFlash()` cung cấp dữ liệu và thao tác cho các Client Component. State dùng chung gồm người dùng, sự kiện, ưu đãi, đơn hàng, voucher và lượt quét. |
| [Dữ liệu mẫu](src/data/mock-data.ts) và [kiểu dữ liệu](src/lib/types.ts) | Nơi xem dữ liệu khởi tạo và cấu trúc đối tượng trước khi đọc các thao tác cập nhật. |

## 2. Lần theo các luồng chính

### Đăng nhập và chuyển trang theo vai trò

Trang đăng nhập dùng `AuthForm` để nhận thông tin tài khoản và OTP demo. Khi thông tin hợp lệ, trang gọi `loginUser` trong context. Sau đó, thao tác điều hướng đưa người dùng đến trang theo vai trò hoặc trang khách đang mở trước khi đăng nhập. Hồ sơ khách hàng đã đăng ký và tên hiển thị được lưu cục bộ qua `demo-auth.ts`. Phiên đăng nhập và state đơn hàng demo khởi tạo lại khi tải lại trang. [Đăng nhập](src/app/%28auth%29/login/page.tsx) · [Form](src/features/auth/auth-form.tsx) · [Lưu hồ sơ demo](src/features/auth/demo-auth.ts)

### Chọn vé, giữ chỗ và thanh toán

1. Trang sự kiện nhận `slug`, tìm sự kiện trong context, hiển thị các khu vé và cho chọn ghế hoặc số lượng. Trang chi tiết Flash Sale tìm deal theo `id`. Cả hai gọi `startHuntFlow` để bắt đầu giữ chỗ. [Chi tiết sự kiện](src/app/%28customer%29/events/%5Bslug%5D/page.tsx) · [Chi tiết Flash Sale](src/app/flash-sale/%5Bid%5D/page.tsx)
2. `HuntFlowModal` đọc `hunting.step`. `completeAntiBotChallenge` đưa phiên sang hàng chờ. Các effect trong provider chạy tiếp bước giữ kho mô phỏng, trừ tồn và tạo đơn `PENDING_PAYMENT` khi thành công. [Hộp thoại săn vé](src/features/hunting/hunt-flow-modal.tsx) · [Provider](src/context/flash-context.tsx)
3. Checkout lấy `orderId` từ URL rồi tìm đơn trong context. `handleApplyVoucher` dùng `quoteVoucher` để hiển thị số tiền dự kiến. `completePayment` kiểm tra lại voucher trước khi ghi `PAID`. Nếu người dùng hủy hoặc hết thời gian giữ, provider xử lý hoàn tồn mô phỏng. [Checkout](src/app/%28customer%29/checkout/%5BorderId%5D/page.tsx) · [Quy tắc voucher](src/features/vouchers/demo-vouchers.ts)

### Quản lý voucher, xem vé và soát vé

- Quản trị gọi `createVoucher` và `setVoucherPublished`. Các trang đọc chung danh sách `vouchers`, nên dải ưu đãi phản ánh thay đổi xuất bản trong cùng tab. [Quản lý voucher](src/features/vouchers/voucher-manager.tsx) · [Dải ưu đãi](src/features/vouchers/voucher-strip.tsx)
- Ví vé đọc các đơn của người dùng và dựng hình QR minh họa. Khi nhân viên nhập mã đơn và chọn cổng, `handleScan` gọi `checkInTicket` để kiểm tra trạng thái, ghi giờ và cổng hoặc báo quét trùng. [Ví vé](src/app/%28customer%29/my-tickets/page.tsx) · [Check-in](src/app/%28gatekeeper%29/checkin/page.tsx)

## 3. Cách frontend dùng màu

`globals.css` định nghĩa bảng màu sáng, bảng màu tối và ánh xạ chúng sang lớp Tailwind. Khi đổi giao diện, `toggleThemeMode` bật hoặc tắt lớp `theme-dark` trên thẻ `html`. Khu vực luôn dùng bảng tối có thể khai báo `on-dark`. [CSS toàn cục](src/app/globals.css) · [Provider](src/context/flash-context.tsx)

| Mục đích | Lớp màu và cách dùng |
|---|---|
| Thao tác chính | `bg-primary text-white` cho các nút chính thông thường. |
| Săn ưu đãi | `bg-sale text-white` cho nút săn Flash Sale. Liên kết voucher ở trang chi tiết dùng nền bề mặt với viền và chữ `offer`. |
| Nội dung và trạng thái | `text-fg` cho nội dung chính, `text-muted` cho thông tin phụ, `text-success` cho xác nhận, `text-warning` cho cảnh báo và `text-danger` cho lỗi. Nhãn ghế đã chọn và trạng thái cụm hạ tầng dùng màu theo chủ đề. |
| Trạng thái trên ma trận ghế | Ghế trống hiện số, ghế đang chọn có dấu tích, ghế đang giữ có khóa và ghế đã bán có dấu gạch ngang. Chú giải dùng cùng biểu tượng với từng ô. |

[Chi tiết Flash Sale](src/app/flash-sale/%5Bid%5D/page.tsx) · [Ma trận ghế](src/features/events/seat-picker-matrix.tsx) · [Webhooks](src/app/%28organizer-admin%29/admin/webhooks/page.tsx)

## 4. Đối chiếu frontend với backend

Chế độ kết nối xác thực bằng email và mật khẩu. Trang `/booking` gửi token Bearer khi đọc đơn và vé, giữ vé hoặc soát vé. [Trang booking](src/app/%28customer%29/booking/page.tsx) · [Client HTTP](src/lib/backend-api.ts) · [Danh sách API](../backend/API_BACKEND_VA_FRONTEND.md)

| Màn hình | Nguồn dữ liệu khi kết nối backend |
|---|---|
| Trang chủ, Sự kiện | `GET /api/events` cung cấp lịch sự kiện. Trang chi tiết dẫn tới nhà phát hành khi có link chính thức. |
| Ưu đãi, Voucher | `GET /api/promotions` lấy mã còn hạn, còn lượt và đã xuất bản. |
| Quản lý voucher | `/admin/campaigns` đọc, tạo và xuất bản voucher qua `/api/admin/vouchers`. |
| Đơn hàng, Ví vé, Soát vé | Các link mở khu vực tương ứng của `/booking` và sử dụng API theo quyền tài khoản. |
| Phòng chờ, đánh giá mẫu, webhook và đối soát | Có trong chế độ demo dev/test. |
| Thanh toán | Production chưa tích hợp cổng thanh toán. |

Xem [README frontend](README.md) để chạy dự án và thử các luồng theo vai trò.
