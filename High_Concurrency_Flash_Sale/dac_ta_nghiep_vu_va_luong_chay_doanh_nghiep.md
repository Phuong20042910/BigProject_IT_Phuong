# Đặc tả Nghiệp vụ Đầy đủ & Luồng chạy Hệ thống (Doanh nghiệp Truyền thông & Sự kiện)

> **Dự án:** `High_Concurrency_Flash_Sale` (FlashStage Media & Ticketing)
> **Mục tiêu:** Tài liệu hóa đầy đủ 7 Actors, ma trận phân quyền RBAC, 8 luồng nghiệp vụ End-to-End (FE → API → Redis/Queue → Database) và các yêu cầu vận hành liên quan.

---

## Phạm vi triển khai hiện tại

Frontend đang mô phỏng ba vai trò với OTP demo. Ma trận ở mục 1 mô tả các vai trò nghiệp vụ đích khi kết nối backend.

| Vai trò FE | Điểm vào sau đăng nhập | Công việc đã dựng trên FE |
|---|---|---|
| `CUSTOMER` | `/customer/dashboard` hoặc trang quay lại hợp lệ | Xem sự kiện, săn vé, checkout, ví vé `/my-tickets`, danh sách đơn riêng `/my-tickets/orders` và hồ sơ `/my-tickets/profile`. |
| `ORGANIZER_ADMIN` | `/admin` | Dùng chung chức năng demo của quản trị sự kiện, SRE và kế toán. Tạo và xuất bản voucher ở `/admin/campaigns`, xem đối soát, benchmark và hồ sơ. |
| `GATEKEEPER` | `/checkin` | Chọn cổng, nhập mã đơn, xem cảnh báo quét trùng và mở hồ sơ `/checkin/profile`. |

Khách vãng lai có thể dùng trang chủ, danh mục và flash sale. Tài khoản mới đăng ký qua `/register`; trang `/login` nhận email hoặc số điện thoại. Cả ba nhóm dùng sidebar và có thể đăng xuất từ dashboard. Trang đối tác riêng, tạo sự kiện tại `/admin/events`, phân quyền backend, QR TOTP thật và tích hợp cổng thanh toán thuộc phạm vi triển khai tiếp theo. [Cách chạy và thử frontend](frontend/README.md) · [Bản đồ mã nguồn frontend](frontend/README.md#lần-theo-mã-nguồn)

## 1. Danh sách 7 Actors & Ma trận Phân quyền (RBAC)

| Actor | Mã Role | Phạm vi truy cập | Nhiệm vụ chính |
| :--- | :--- | :--- | :--- |
| **Khán giả / Khách hàng** | `CUSTOMER` | `/`, `/events`, `/flash-sale`, `/waiting-room`, `/checkout/*`, `/customer/dashboard`, `/my-tickets`, `/my-tickets/orders`, `/login`, `/register` | Xác thực OTP, săn vé, thanh toán, nhận QR động, chuyển nhượng vé chính chủ. |
| **Đối tác / Nhà tài trợ** | `SPONSOR` | Portal đối tác / `/events` (Pre-sale) | Nhận vé mời từ `SPONSOR_VIP_POOL`, theo dõi lượt dùng mã ưu đãi tài trợ. |
| **Quản trị Sự kiện** | `EVENT_ORGANIZER` | `/admin/campaigns`, `/admin/events` | Tạo sự kiện, cấu hình sơ đồ sân khấu, chia Pool vé, tạo Voucher/Pre-sale code. |
| **Kế toán / Đối soát** | `FINANCE` | `/admin/reconciliation` | Đối soát 3 chiều, xử lý Late Payment/Auto-Refund, xuất hóa đơn VAT & Settlement. |
| **Kỹ sư Vận hành (SRE)** | `SRE` | `/admin`, `/admin/stress-test`, `/admin/campaigns` | Giám sát RPS/Latency, Pre-warm Redis, bật/tắt Circuit Breaker & Graceful Degradation. |
| **Nhân viên Soát vé** | `GATEKEEPER` | `/checkin` | Quét QR TOTP tại cổng, xác thực vé hợp lệ, chặn quét trùng. |
| **Cổng Thanh toán** | `PAYMENT_GATEWAY` | Webhook `/api/payments/ipn` | Gửi kết quả thanh toán (HMAC/RSA) và tiếp nhận lệnh hoàn tiền (Refund API). |

---

## 2. Tám luồng nghiệp vụ đích

API, hàng đợi, SQL và tích hợp bên dưới là thiết kế triển khai. Demo hiện gọi hàm TypeScript và cập nhật state trong trình duyệt.

### Luồng 1: Định danh, Xác thực OTP & Phân quyền (Auth + RBAC)
- **FE:** `/register` cho khách hàng và `/login` bằng email hoặc số điện thoại. Trong sản phẩm, server trả vai trò từ hồ sơ đã xác thực.
- **API:** `POST /api/auth/send-otp` → `POST /api/auth/verify-otp`
- **Xử lý:**
  1. Kiểm tra Rate Limit gửi OTP theo SĐT/IP (tối đa 3 lần/5 phút).
  2. Verify OTP trong Redis → cấp `AccessToken` (JWT, TTL 15p) + `RefreshToken` (HttpOnly Cookie).
  3. Lưu trạng thái `phone_verified = true` để làm điều kiện bắt buộc khi săn vé (chống tạo nick ảo).

### Luồng 2: Khởi tạo Sự kiện, Chia Pool Vé & Pre-warm Redis
- **Actor:** `EVENT_ORGANIZER`, `SRE`
- **FE:** `/admin/campaigns`, `/admin`
- **API:** `POST /api/admin/events`, `POST /api/admin/redis/prewarm`
- **Xử lý:**
  1. Lưu sự kiện & các Pool vé độc lập vào PostgreSQL: `PUBLIC_POOL`, `PRESALE_POOL`, `SPONSOR_VIP_POOL`.
  2. Trước giờ G (15–30 phút), SRE bấm **Pre-warm Redis**: nạp `stock:{eventId}:{zoneId}:{pool}` lên Redis Cluster và đồng bộ tập `quota:{eventId}` từ DB.

### Luồng 3: Săn vé Chịu tải cao (Anti-Bot → Waiting Room → Redis Lua Lock)
- **Actor:** `CUSTOMER`
- **FE:** `/events/[slug]` → `HuntFlowModal` / `/waiting-room`
- **Luồng chạy:**
  1. **Anti-Bot (Lớp 1):** User vượt qua Cloudflare Turnstile / Device Fingerprint. Nếu nghi ngờ bot → `HTTP 403 ANTI_SCALPING_BLACKLIST_24H`.
  2. **Waiting Room (Lớp 2):** Nếu traffic vượt ngưỡng, API đẩy user vào **Redis ZSET** (`waiting_room:{eventId}`) theo timestamp. Leaky Bucket xả `500 users/s` kèm Queue Token.
  3. **Atomic Lock (Lớp 3):** API gọi `stock_decrement.lua` trên Redis:
     - Kiểm tra `SISMEMBER quota:{eventId} {userId}` (vượt hạn mức → trả `-1 QUOTA_EXCEEDED`).
     - Kiểm tra `GET stock:{key} >= qty` (hết vé → trả `0 SOLD_OUT`).
     - Thực thi nguyên tử `DECRBY` + `SADD` → trả `1 SUCCESS` trong `< 2ms`.
  4. **Async Order:** Đẩy message vào **RabbitMQ** để Worker tạo đơn `PENDING_PAYMENT` trong PostgreSQL và đẩy bản sao vào **Delayed Queue (TTL 600s)**. Trả `HTTP 202` + `orderId` về FE.

### Luồng 4: Giữ chỗ 10 phút, Định danh, Voucher, VAT & Thanh toán Idempotent
- **Actor:** `CUSTOMER`, `PAYMENT_GATEWAY`
- **FE:** `/checkout/[orderId]`
- **Luồng chạy:**
  1. Hiển thị đồng hồ đếm ngược 600s đồng bộ theo giờ Server (`serverTimeOffset`).
  2. User nhập **Thông tin định danh** (Họ tên, Email, SĐT, CCCD), áp dụng **Voucher** (trừ lượt dùng nguyên tử trên Redis), và chọn **Xuất hóa đơn VAT** (nếu cần).
  3. User bấm thanh toán kèm `Idempotency-Key` (UUID). Server lưu key vào Redis (TTL 5p) để chặn double-click/retry trùng.
  4. `PAYMENT_GATEWAY` gọi `POST /api/payments/ipn` (kèm chữ ký HMAC-SHA512).
  5. Server verify chữ ký + số tiền → cập nhật đơn `PAID`, sinh `tickets` với `qr_token_seed` riêng và trạng thái `UNUSED`.

### Luồng 5: Hủy giữ chỗ Chủ động & Hết hạn 10 phút Tự động Hoàn kho
- **Actor:** `CUSTOMER` hoặc `System (RabbitMQ Delayed Queue)`
- **FE:** Nút `"Hủy giữ chỗ"` tại `/checkout/[orderId]` hoặc tự động khi hết `600s`.
- **Luồng chạy:**
  1. Nếu user chủ động hủy (`POST /api/orders/{id}/cancel`) hoặc hết 600s Worker nhận message từ Delayed Queue:
  2. Kiểm tra nếu đơn vẫn là `PENDING_PAYMENT` → chuyển sang `EXPIRED_CANCELLED`.
  3. Thực thi `INCRBY` hoàn tồn kho về Redis, `SREM` giải phóng quota của user, và hoàn lại lượt Voucher (nếu có).

### Luồng 6: Phát hành E-Ticket QR Động & Chuyển nhượng Vé Chính chủ
- **Actor:** `CUSTOMER`
- **FE:** `/my-tickets` cho ví vé. Khách mở lịch sử đơn tại `/my-tickets/orders`.
- **Luồng chạy:**
  1. Mỗi vé hiển thị **QR Code TOTP** sinh từ `HMAC(qr_token_seed, ticket_id + floor(now / 30s))`, tự động xoay mỗi **30 giây** để vô hiệu hóa ảnh chụp màn hình.
  2. Nếu sự kiện cho phép chuyển nhượng: Chủ vé nhập Email/SĐT người nhận → `POST /api/tickets/{id}/transfer` → vé cũ chuyển `TRANSFERRED`, vô hiệu hóa `qr_token_seed` cũ, cấp vé mới cho người nhận.

### Luồng 7: Soát vé tại Cổng (Gatekeeper Check-in & Anti-Replay)
- **Actor:** `GATEKEEPER`
- **FE:** `/checkin`
- **API:** `POST /api/checkin/scan`
- **Luồng chạy:**
  1. Gatekeeper chọn cổng trực (`GATE VIP A1`, `GATE B2`,...) và quét mã QR.
  2. Server verify chữ ký TOTP trong cửa sổ ±30s.
  3. Thực thi **Atomic Update** trên DB/Redis: `UPDATE tickets SET status='CHECKED_IN', checked_in_at=NOW(), gate=$2 WHERE id=$1 AND status='UNUSED'`.
  4. Nếu đã quét trước đó → trả cảnh báo đỏ `ALREADY_CHECKED_IN` kèm thời gian và cổng đã quét.

### Luồng 8: Đối soát 3 Chiều, Auto-Refund & Graceful Degradation
- **Actor:** `FINANCE`, `SRE`
- **FE:** `/admin/reconciliation`, `/admin`, `/admin/campaigns`
- **Luồng chạy:**
  1. **Đối soát 3 chiều (`FINANCE`):** So khớp `Gateway Transactions` ↔ `Orders` ↔ `Tickets`.
     - Nếu IPN rớt nhưng kho còn → `MATCHED_AND_ISSUED` (cấp bù vé).
     - Nếu khách trả tiền sau khi đơn đã `EXPIRED_CANCELLED` (Late Payment) → `AUTO_REFUNDED` qua API cổng thanh toán + gửi email xin lỗi.
  2. **Graceful Degradation & Circuit Breaker (`SRE`):** Khi CPU ≥ 90% hoặc DB latency tăng đột biến, hệ thống tự động tắt các tính năng phụ (Reviews, Gợi ý, Video autoplay) hoặc mở Circuit Breaker để bảo vệ Database.

---

### Luồng quảng bá voucher trên trang chủ

- **Demo FE.** Quản trị tạo voucher tại `/admin/campaigns`, rồi bấm **Xuất bản** để hiển thị ở trang chủ. Khách sao chép mã, dùng tại checkout và tiêu thụ một lượt khi thanh toán thành công. Mã quá hạn hoặc hết lượt tự ẩn khỏi trang chủ. Gỡ quảng bá chỉ ẩn khỏi dải voucher.
- **Backend đề xuất.** Quản trị tạo mã qua `POST /api/admin/vouchers` và đổi trạng thái quảng bá qua `PATCH /api/admin/vouchers/{id}/publication`. Trang chủ lấy ưu đãi từ `GET /api/promotions?placement=home`. Checkout có thể gọi `POST /api/orders/{id}/voucher/quote` để xem mức giảm; backend kiểm tra lại điều kiện và số lượt khi chốt thanh toán.

## 3. Các phần liên quan cần có khi vận hành Doanh nghiệp

1. **Audit Log Bất biến:** Ghi nhận mọi thao tác của `EVENT_ORGANIZER`, `FINANCE`, `SRE` (thay đổi pool vé, pre-warm, hoàn tiền thủ công, bật/tắt Circuit Breaker).
2. **Giám sát & Cảnh báo (Observability):** Theo dõi Real-time P99 Latency, Redis Memory, RabbitMQ DLQ depth, và tỷ lệ lỗi IPN.
3. **Khôi phục sau sự cố (Disaster Recovery):** Job đối soát và đồng bộ lại tồn kho + quota từ PostgreSQL lên Redis nếu Redis node gặp sự cố.
4. **Kiểm thử chịu tải (Load Testing):** Chạy kịch bản k6 (20.000 – 100.000 VU) trước mỗi đợt mở bán lớn để xác nhận `Oversold = 0`.
