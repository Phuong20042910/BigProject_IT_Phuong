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

## Lần theo mã nguồn

[FlashProvider](src/context/flash-context.tsx) quản lý phiên, đơn, tồn kho, voucher, check-in và đối soát demo, với dữ liệu khởi tạo từ [mock-data.ts](src/lib/mock-data.ts). Chuyển trang hoặc đổi vai trò trong cùng tab giữ dữ liệu demo. Tải lại trang đặt lại phiên và dữ liệu nghiệp vụ. Hồ sơ đăng ký và tên hiển thị được lưu trong `localStorage` thông qua [demo-auth.ts](src/lib/demo-auth.ts).

| Thao tác | Điểm bắt đầu | Hàm và dữ liệu thay đổi |
|---|---|---|
| Tạo tài khoản hoặc đăng nhập | `(auth)/register/page.tsx` hoặc `(auth)/login/page.tsx` | `sendOtp` hoặc `handleSendOtp` chuẩn bị OTP demo. `register` gọi `saveDemoCustomer`; `handleLogin` xác minh OTP và gọi `loginUser` để cập nhật `user`. |
| Săn vé và giữ chỗ | `(customer)/events/[slug]/page.tsx` và `hunt-flow-modal.tsx` | `startHuntFlow` mở hộp thoại, `completeAntiBotChallenge` tiếp tục hàng đợi mô phỏng. Provider giảm tồn và thêm đơn vào `orders`. Nút tiến hành thanh toán mở `/checkout/[orderId]`. |
| Áp dụng voucher, thanh toán hoặc hủy giữ chỗ | `(customer)/checkout/[orderId]/page.tsx` | `handleApplyVoucher` tính trước mức giảm. `handleConfirmPayment` gọi `completePayment` để kiểm tra lại và ghi `PAID`. `cancelOrderHold` hủy và hoàn tồn mô phỏng. |
| Chuyển nhượng hoặc soát vé | Ví vé hoặc `(gatekeeper)/checkin/page.tsx` | `transferTicket` cập nhật người nhận. `handleScan` gọi `checkInTicket`, ghi trạng thái `CHECKED_IN`, giờ và cổng vào `orders`. |
| Sửa hồ sơ hoặc đăng xuất | `role-profile.tsx` hoặc sidebar | `updateProfileName` lưu tên theo ID tài khoản. `logoutUser` xóa phiên demo và sidebar đưa người dùng về trang chủ. |
| Đối soát | `(organizer-admin)/admin/reconciliation/page.tsx` | `reconcileOrphanTransactions` cập nhật giao dịch mô phỏng trong `orphans`. |

Bản demo chưa kết nối SMS, cổng thanh toán, Redis, RabbitMQ hoặc PostgreSQL. Quyền tạo voucher và phạm vi dữ liệu khách hàng được mô phỏng ở frontend. Chốt quyền cho route nội bộ và API thuộc giai đoạn tích hợp backend.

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
