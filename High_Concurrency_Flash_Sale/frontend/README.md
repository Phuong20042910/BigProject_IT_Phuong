# FlashStage — Săn vé sự kiện và Flash Sale

FlashStage là bản demo frontend của đề tài **High-Concurrency Flash Sale & Ticketing**, dùng Next.js App Router, React, TypeScript và Tailwind CSS. Ba vai trò demo là khách hàng, quản trị sự kiện và nhân viên soát vé. Các trang công khai mở được khi chưa đăng nhập.

## Chạy dự án

Từ thư mục gốc FlashStage, chạy:

```bash
cd frontend
npm ci
npm run dev
```

Mở [FlashStage tại cổng 3005](http://localhost:3005).

```bash
npx next typegen
npx tsc --noEmit --incremental false
```

Hai lệnh trên kiểm tra route và TypeScript. Bảng Benchmark trên giao diện hiển thị dữ liệu mô phỏng. Kết quả chịu tải thực tế cần đo bằng k6 khi đã có backend.

## Màn hình theo vai trò

| Đối tượng | Route | Nội dung |
|---|---|---|
| Khách vãng lai | `/`, `/events`, `/events/[slug]`, `/flash-sale`, `/waiting-room` | Trang chủ, voucher công khai, danh mục và chi tiết sự kiện, sơ đồ khu vực vé, flash sale và phòng chờ demo. |
| Tài khoản | `/login`, `/register` | Đăng nhập bằng email hoặc số điện thoại. Đăng ký tài khoản khách hàng bằng họ tên, email, số điện thoại và OTP demo. |
| Khách hàng | `/customer/dashboard`, `/my-tickets`, `/my-tickets/orders`, `/my-tickets/profile`, `/checkout/[orderId]` | Tổng quan, vé QR demo, đơn hàng, hồ sơ, giữ chỗ và thanh toán. |
| Quản trị sự kiện | `/admin`, `/admin/campaigns`, `/admin/reconciliation`, `/admin/stress-test`, `/admin/profile` | Tổng quan vận hành, chiến dịch và voucher, mô phỏng đối soát, kiểm thử tải và hồ sơ. |
| Nhân viên soát vé | `/checkin`, `/checkin/profile` | Chọn cổng, nhập mã đơn demo, xem kết quả quét và hồ sơ. |

Các Route Group nằm trong `src/app`. Dashboard dùng [sidebar theo vai trò](src/components/dashboard/role-dashboard.tsx) và có nút **Đăng xuất**. Trên điện thoại, sidebar thu gọn, menu công khai nằm dưới và form tài khoản xếp nút gửi OTP bên dưới ô nhập. CSS có vùng an toàn cho màn hình có tai thỏ và hỗ trợ giảm chuyển động.

### Màn hình bổ sung từ nhánh main

- `/vouchers` có kho voucher giờ vàng. Mã đã nhận có thể áp tại checkout cùng quy trình xem trước và xác nhận giá.
- `/flash-sale/[id]` hiển thị chi tiết ưu đãi. Trang sự kiện có sơ đồ chọn ghế và nút nhắc lịch.
- `/admin/campaigns/new` mô phỏng tạo chiến dịch và `/admin/webhooks` mô phỏng IPN.
- `/gate-scanner` có các kịch bản quét mẫu. Check-in thành công cập nhật trạng thái dùng chung với `/checkin`.
- `/demo-personas` mô phỏng các hồ sơ và bước eKYC. Đăng nhập theo vai trò dùng `/login`.

## Thử các luồng chính

1. Mở `/` với tư cách khách vãng lai. Xem sự kiện hoặc ưu đãi, rồi bấm săn vé để mở đăng nhập nếu chưa có phiên.
2. Tại `/login`, mở **Tài khoản mẫu để kiểm thử**, chọn vai trò, bấm **Gửi OTP demo** và nhập `686868`. Khách vào `/customer/dashboard` hoặc quay về trang từ tham số `next`, quản trị vào `/admin`, nhân viên soát vé vào `/checkin`. Đăng ký khách hàng thành công sẽ tự mở phiên demo và về trang chủ.
3. Giữ chỗ, mở checkout, nhập thông tin người tham dự, áp dụng voucher nếu có và xác nhận thanh toán. Mở **Vé của tôi** để xem vé hoặc **Đơn hàng** để xem lịch sử. Hai mục mở hai trang riêng nên sidebar không cuộn xuống cuối Ví vé.
4. Sang vai trò soát vé trong cùng tab. Chọn cổng và nhập mã của đơn đã thanh toán. Thử nhập lại để xem cảnh báo quét trùng.
5. Mở **Hồ sơ** từ sidebar hoặc biểu tượng tài khoản. Đổi tên hiển thị và thử đăng xuất, đăng nhập lại bằng cùng tài khoản.

## Frontend đã đủ đến đâu?

**Đủ để trình bày các luồng chính của bản demo ba vai trò.** Đặc tả doanh nghiệp có tám luồng đích với các phần triển khai còn thiếu. [Đặc tả nghiệp vụ](../dac_ta_nghiep_vu_va_luong_chay_doanh_nghiep.md)

| Luồng theo đặc tả | Hiện có trên frontend | Còn thiếu so với đặc tả |
|---|---|---|
| 1. Xác thực và phân quyền | Đăng ký, đăng nhập OTP cố định, hồ sơ và điều hướng theo ba vai trò | OTP thật, phiên xác thực và kiểm tra quyền phía server. Vai trò đối tác chưa có portal riêng, các chức năng vận hành và kế toán dùng chung quyền quản trị demo. |
| 2. Chuẩn bị sự kiện và kho | Danh mục, sơ đồ khu vé, tồn mẫu và nút mô phỏng làm nóng kho | Màn hình tạo sự kiện `/admin/events`, cấu hình sơ đồ, cấu hình các pool độc lập và nạp kho vào Redis thật. |
| 3. Săn vé | Chọn khu hoặc deal, chọn số lượng, kiểm tra quota, hộp thoại anti-bot, hàng đợi và tạo đơn giữ chỗ demo | Turnstile, queue token, Redis Lua và worker tạo đơn. |
| 4. Checkout | Đồng hồ, thông tin người tham dự, voucher, form VAT và xác nhận thanh toán demo | Đồng bộ giờ server, tích hợp cổng thanh toán, xử lý IPN và idempotency phía server. |
| 5. Hủy và hết hạn | Có nút hủy, hết hạn theo đồng hồ trình duyệt và hoàn tồn demo | Worker xử lý hết hạn kể cả khi khách đóng trình duyệt, cập nhật kho và đơn đồng bộ trên server. |
| 6. Vé và chuyển nhượng | Ví vé, hình QR mô phỏng đổi mỗi 30 giây, thao tác chuyển nhượng | QR TOTP ký số, xác thực người nhận, thu hồi vé cũ và phát hành vé mới. |
| 7. Check-in | Chọn cổng, nhập mã đơn, xem kết quả và cảnh báo đã check-in | Đọc QR từ thiết bị, kiểm tra chữ ký và chống quét trùng giữa nhiều cổng bằng cập nhật nguyên tử. |
| 8. Đối soát và vận hành | War Room, đối soát giao dịch mẫu, nút mô phỏng circuit breaker và biểu đồ benchmark | Đối soát ba nguồn dữ liệu thật, hoàn tiền qua gateway, giám sát hệ thống và chạy tải bằng k6. |

## Cấu trúc thư mục

| Thư mục | Mở khi cần tìm |
|---|---|
| [`src/app`](src/app) | Điểm vào của mỗi URL trong `page.tsx` và bố cục trong `layout.tsx`. Các nhóm `(auth)`, `(customer)`, `(organizer-admin)`, `(gatekeeper)` tổ chức route theo vai trò. |
| [`src/features`](src/features) | Thành phần và quy tắc theo nghiệp vụ trong `auth`, `events`, `hunting`, `checkout`, `vouchers`. |
| [`src/components`](src/components) | Điều hướng, thông báo, sidebar và hồ sơ dùng chung. |
| [`src/context`](src/context) | `FlashProvider` quản lý state demo; màn hình đọc state và gọi thao tác qua `useFlash()`. |
| [`src/data`](src/data) | Dữ liệu mẫu về sự kiện, deal, đơn hàng, hoạt động và giao dịch đối soát. |
| [`src/lib`](src/lib) | Kiểu TypeScript dùng chung và các hàm tiện ích như định dạng tiền, thời gian. |
| [`public/images`](public/images) | Ảnh tĩnh cho trang chủ và phòng chờ. |

## Lần theo mã nguồn

Mở file cột giữa, tìm tên hàm ở cột cuối bằng Ctrl+F. Khi thấy `useFlash()`, mở [FlashProvider](src/context/flash-context.tsx) để theo dõi thao tác và dữ liệu thay đổi. [Layout gốc](src/app/layout.tsx) bọc các màn hình bằng provider. Trong cùng tab, chuyển trang hoặc đổi vai trò giữ dữ liệu demo. Tải lại trang khởi tạo lại phiên và state nghiệp vụ. Hồ sơ đăng ký và tên hiển thị lưu trong `localStorage`. [Dữ liệu khởi tạo](src/data/mock-data.ts) · [Lưu tài khoản demo](src/features/auth/demo-auth.ts)

| Nếu được hỏi | Mở file | Tìm và giải thích |
|---|---|---|
| OTP xử lý ở đâu? | [Đăng ký](src/app/%28auth%29/register/page.tsx) · [Đăng nhập](src/app/%28auth%29/login/page.tsx) · [Form dùng chung](src/features/auth/auth-form.tsx) | `sendOtp` / `handleSendOtp` bật bước nhập OTP. `register` lưu hồ sơ bằng `saveDemoCustomer`; đăng nhập thành công gọi `loginUser`. |
| Sidebar biết quyền và đăng xuất thế nào? | [RoleDashboard](src/components/dashboard/role-dashboard.tsx) · [RoleProfile](src/components/dashboard/role-profile.tsx) | Layout của từng khu vực truyền `role`; dashboard kiểm tra `user`, hiển thị menu và gọi `logoutUser`. Hồ sơ gọi `updateProfileName`. |
| Chọn khu và săn flash sale bắt đầu ở đâu? | [Chi tiết sự kiện](src/app/%28customer%29/events/%5Bslug%5D/page.tsx) · [Sơ đồ vé](src/features/events/interactive-stadium-map.tsx) · [Flash sale](src/app/%28customer%29/flash-sale/page.tsx) | Hai màn hình gọi `startHuntFlow`. Provider đọc tồn kho và số vé đã mua hoặc đang giữ qua `getUserPurchasedCount`. |
| Hàng đợi, trừ tồn và tạo mã đơn ở đâu? | [Hộp thoại săn vé](src/features/hunting/hunt-flow-modal.tsx) · [Phòng chờ](src/app/%28customer%29/waiting-room/page.tsx) · [Provider](src/context/flash-context.tsx) | Tìm `completeAntiBotChallenge` và các effect với `WAITING_ROOM` / `REDIS_LUA_LOCK`. Luồng mô phỏng giảm vị trí chờ, trừ `redisStock` và thêm đơn `PENDING_PAYMENT` vào `orders`. |
| Tính giảm giá, thanh toán và hoàn kho ở đâu? | [Checkout](src/app/%28customer%29/checkout/%5BorderId%5D/page.tsx) · [Tóm tắt đơn](src/features/checkout/order-summary.tsx) · [Quy tắc voucher](src/features/vouchers/demo-vouchers.ts) | `handleApplyVoucher` gọi `quoteVoucher` để tính trước. `handleConfirmPayment` gọi `completePayment` để kiểm tra lại và ghi `PAID`. Tìm `cancelOrderHold` và effect có `hoàn kho` để xem hai trường hợp hủy và hết hạn. |
| Voucher từ quản trị lên trang chủ thế nào? | [Quản lý voucher](src/features/vouchers/voucher-manager.tsx) · [Dải ưu đãi](src/features/vouchers/voucher-strip.tsx) | `createVoucher` và `setVoucherPublished` cập nhật `vouchers`. Dải ưu đãi dùng `voucherStatus` và trạng thái xuất bản để quyết định mã nào hiển thị. |
| Vé và chuyển nhượng nằm ở đâu? | [Ví vé](src/app/%28customer%29/my-tickets/page.tsx) · [Lịch sử đơn](src/app/%28customer%29/my-tickets/orders/page.tsx) | `TicketQrSvg` vẽ hình QR minh họa theo mã đơn và `qrNonce`. `transferTicket` ghi thông tin người nhận vào đơn demo. |
| Check-in và phát hiện quét trùng thế nào? | [Màn hình check-in](src/app/%28gatekeeper%29/checkin/page.tsx) · [Provider](src/context/flash-context.tsx) | `handleScan` gọi `checkInTicket`, tìm đơn đã thanh toán, kiểm tra lần quét trước, rồi ghi `CHECKED_IN`, giờ và cổng. |
| Kiểm thử tải và đối soát ở đâu? | [War Room](src/app/%28organizer-admin%29/admin/page.tsx) · [Chiến dịch](src/app/%28organizer-admin%29/admin/campaigns/page.tsx) · [Benchmark](src/app/%28organizer-admin%29/admin/stress-test/page.tsx) · [Đối soát](src/app/%28organizer-admin%29/admin/reconciliation/page.tsx) | `startBenchmark` khởi động biểu đồ mô phỏng. Provider có `prewarmRedisStock`, `setCircuitBreakerState` và `reconcileOrphanTransactions` cho các thao tác vận hành demo. |

### API và dòng ghi database theo thiết kế

Frontend hiện gọi các hàm TypeScript trong FlashProvider. Repository hiện chưa có API nghiệp vụ, worker hay câu lệnh PostgreSQL đang chạy để trỏ tới. Các endpoint dưới đây lấy từ [đặc tả nghiệp vụ](../dac_ta_nghiep_vu_va_luong_chay_doanh_nghiep.md), còn tên bảng lấy từ [schema đề xuất](../thiet_ke_doanh_nghiep_truyen_thong.md).

| Nghiệp vụ | API hoặc thành phần trong thiết kế | Nơi ghi theo thiết kế |
|---|---|---|
| Gửi và xác minh OTP | `POST /api/auth/send-otp`, sau đó `POST /api/auth/verify-otp`. Đặc tả chưa đặt endpoint riêng cho form đăng ký mới. | Redis lưu OTP tạm thời; hồ sơ và trạng thái xác minh thuộc bảng `users`. |
| Giữ vé | Đặc tả mô tả dịch vụ giữ kho, Redis Lua và RabbitMQ, chưa đặt tên endpoint giữ vé. | Redis giữ hàng đợi và tồn kho; worker nhận message rồi tạo đơn `PENDING_PAYMENT` trong `orders` của PostgreSQL. |
| Thanh toán | Đặc tả chưa đặt tên endpoint khởi tạo thanh toán. `POST /api/payments/ipn` là webhook do cổng thanh toán gọi về backend. | Redis lưu khóa chống xử lý trùng. Sau khi xác thực IPN, backend ghi giao dịch vào `payment_transactions`, cập nhật `orders` và phát hành vé trong `tickets`. |
| Hủy giữ chỗ | `POST /api/orders/{id}/cancel`. Đơn hết hạn được xử lý qua worker và hàng đợi trì hoãn. | PostgreSQL cập nhật `orders`; Redis hoàn tồn kho và quota. |
| Chuyển nhượng | `POST /api/tickets/{id}/transfer`. | PostgreSQL cập nhật vé cũ và phát hành vé mới trong `tickets`. |
| Quét vé | `POST /api/checkin/scan`. | PostgreSQL cập nhật `tickets` nếu vé còn `UNUSED`. Xem câu SQL minh họa bên dưới. |

**Ví dụ trong thiết kế backend.** Nút **Quét vé** → `handleScan` → API dự kiến `POST /api/checkin/scan` → kiểm tra QR → câu SQL trong đặc tả:

```sql
UPDATE tickets
SET status = 'CHECKED_IN', checked_in_at = NOW(), gate = $2
WHERE id = $1 AND status = 'UNUSED';
```

Điều kiện `status = 'UNUSED'` giới hạn cập nhật cho vé chưa dùng. Trong source demo hiện tại, dòng tương ứng là `setOrders(...)` trong hàm `checkInTicket` của FlashProvider.

### Demo voucher trên trang chủ

1. Vào `/login`, mở **Tài khoản mẫu để kiểm thử**, chọn **Quản trị Sự kiện & SRE**, gửi OTP demo và đăng nhập bằng `686868`. Mở **Voucher và quảng bá** ở `/admin/campaigns`.
2. Tạo mã, mức giảm cố định, đơn tối thiểu, giới hạn lượt, tiêu đề và hạn dùng tùy chọn. Mã mới chưa quảng bá. Bấm **Xuất bản** để hiện ở trang chủ, hoặc **Ẩn khỏi trang chủ** để gỡ quảng bá.
3. Về `/`, bấm **Sao chép mã**. Đăng nhập bằng tài khoản khách, giữ chỗ và dán mã ở checkout. Bấm **Áp dụng** để xem số tiền giảm rồi **Xác nhận thanh toán**. Mỗi đơn thanh toán thành công tính một lượt dùng. Mã đã ẩn khỏi trang chủ vẫn nhập được nếu còn hiệu lực.

Dữ liệu demo dùng chung qua FlashProvider trong cùng tab. Tải lại trang khởi tạo lại voucher và đơn mẫu. Để kiểm tra hết lượt, tạo mã giới hạn 1 lượt và thanh toán một đơn bằng mã đó.

| Thao tác | Source thực thi trong demo | API đề xuất khi làm backend |
|---|---|---|
| Tạo voucher | `voucher-manager.tsx` → `createVoucher` → `setVouchers` | `POST /api/admin/vouchers`. Ghi bảng `vouchers`, kiểm tra mã duy nhất, mức giảm, đơn tối thiểu, số lượt và hạn dùng. |
| Xuất bản hoặc ẩn | `setVoucherPublished` → `setVouchers` | `PATCH /api/admin/vouchers/{id}/publication`. Kiểm tra quyền quản trị và ghi trạng thái quảng bá, tiêu đề và thời gian công bố. |
| Hiện dải ưu đãi | `voucher-strip.tsx` lọc mã đã xuất bản, còn hạn, còn lượt | `GET /api/promotions?placement=home`. Chỉ trả các mục khách có thể xem. |
| Áp dụng và chốt đơn | `handleApplyVoucher` xem trước; `completePayment` gọi lại `quoteVoucher` rồi cập nhật đơn | `POST /api/orders/{id}/voucher/quote` có thể trả mức giảm dự kiến. Backend chốt lại điều kiện, số tiền và lượt dùng ở bước thanh toán, đồng thời ghi mã và số tiền giảm vào đơn. |

Các API trong bảng là tên đề xuất cho backend. Bản demo đang dùng hàm TypeScript gọi trực tiếp và chỉ mô phỏng một lượt xử lý trong trình duyệt. Backend cần kiểm tra quyền, trạng thái đơn, hạn dùng và cập nhật lượt dùng nguyên tử để xử lý nhiều khách đồng thời.
