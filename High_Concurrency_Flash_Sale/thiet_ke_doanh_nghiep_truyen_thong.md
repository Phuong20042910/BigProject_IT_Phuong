# Thiết kế Hệ thống Flash Sale & Bán vé Sự kiện chuẩn Doanh nghiệp Truyền thông

> **Bối cảnh:** Tài liệu này thiết kế nâng cấp dự án `High_Concurrency_Flash_Sale` (hiện đang là bản mô phỏng Frontend Next.js tại [frontend/](frontend/)) thành sản phẩm vận hành thực tế cho **Doanh nghiệp Truyền thông & Tổ chức Sự kiện** (Concert, Festival, Fan Meeting, Show truyền hình, Flash Sale Merch/Combo).

---

## Phạm vi tài liệu

Tài liệu này mô tả kiến trúc đích cho FlashStage. Frontend hiện là bản demo web responsive với ba nhóm vai trò, dùng React state cho nghiệp vụ mô phỏng và localStorage cho hồ sơ đăng ký, tên hiển thị. Backend, dịch vụ thanh toán, hàng đợi và PostgreSQL là phần thiết kế. [Hướng dẫn sử dụng frontend](frontend/README.md) · [Đặc tả nghiệp vụ](dac_ta_nghiep_vu_va_luong_chay_doanh_nghiep.md)

## 1. Đặc thù của Doanh nghiệp Truyền thông & Sự kiện

Khác với sàn TMĐT thông thường, doanh nghiệp truyền thông có các yêu cầu đặc thù:
1. **Traffic tăng đột biến theo giờ G (Spike Traffic):** Hàng chục nghìn đến trăm nghìn fan truy cập cùng một giây khi mở bán vé hoặc tung MV/chương trình.
2. **Trải nghiệm thương hiệu (Media-First Storefront):** Giao diện phải truyền tải được hình ảnh nghệ sĩ, teaser/trailer, line-up, sơ đồ sân khấu và nhà tài trợ, nhưng vẫn phải **tự động hạ tải (Graceful Degradation)** các phần media nặng khi hệ thống quá tải.
3. **Phân bổ nhiều nhóm vé (Inventory Pools):** Không chỉ bán Public, mà còn phải quản lý vé **Fanclub Pre-sale** (nhập mã ưu tiên), **Early Bird**, và **Vé mời Đối tác / Nhà tài trợ (Complimentary/VIP Pool)**.
4. **Chống phe vé (Anti-Scalping) & Soát vé tại hiện trường (Gatekeeping):** Vé gắn định danh, QR động chống chụp màn hình, và quy trình check-in nhanh tại cổng sân vận động.

---

## 2. Kiến trúc Tổng thể (Enterprise Architecture)

```text
[User / Fan Browser]
       │
       ▼
[CDN + WAF + Cloudflare Turnstile / Rate Limit]
       │
       ├──► Static / Media Assets (Offload khỏi Origin)
       ▼
[API Gateway / Load Balancer] ──► [Auth & OTP Service]
       │
       ├──► [Waiting Room Service] (Redis ZSET + Leaky Bucket)
       │
       ▼
[Flash Sale / Lock Service] ──► [Redis Cluster + Lua Script (stock_decrement.lua)]
       │                              │ (Atomic Check Quota + Decr Stock)
       │ (HTTP 202 + Lock Token)      ▼
       └──────────────────────► [RabbitMQ / Kafka]
                                      ├──► [Order Worker] ──► [PostgreSQL 16 (ACID + Outbox)]
                                      ├──► [Delayed Queue 10m] ──► (Hết hạn → Nhả kho Redis + Cancel Order)
                                      └──► [DLQ] ──► (Cảnh báo SRE / Đối soát)

[Payment Gateway (VNPay/MoMo/ZaloPay/Card)] ──(IPN Webhook + HMAC)──► [Payment & Reconciliation Service]
[Gatekeeper Scanner App] ──(Verify TOTP 30s)──► [Check-in Service]
```

---

## 3. Thiết kế lại Giao diện (FE Refactor & Màn hình mới)

### 3.1. Tách biệt Storefront Production và Công cụ Giả lập
- **Gỡ khỏi Production:** Thanh `LiveChaosControlBar` trong [layout.tsx](frontend/src/app/layout.tsx) và các nút test giả lập (*"Test Giả Lập Bot (403)"*, *"Tua Nhanh Hết 10 Phút"*, *"Bấm Lặp Liên Tiếp 5 Lần"*) cần được giới hạn bằng cấu hình môi trường Dev/Staging. Demo hiện điều khiển bằng `simulationMode` và hiển thị thanh vận hành trong khu quản trị.
- **Bảo vệ Route Admin:** Khi tích hợp backend, kiểm tra phiên và vai trò cho route nội bộ và API quản trị (`ORGANIZER`, `SRE`, `FINANCE`), đồng thời giới hạn API check-in cho nhân sự được cấp quyền.

### 3.2. Storefront (Dành cho Khán giả & Truyền thông)
| Route | Hiện trạng (Mock) | Thiết kế chuẩn Doanh nghiệp |
| :--- | :--- | :--- |
| `/login`, `/register` | Đăng nhập bằng email hoặc số điện thoại, đăng ký khách hàng và OTP mô phỏng | Đăng nhập/Đăng ký + **Xác thực SĐT (OTP)** + liên kết tài khoản mạng xã hội. |
| `/` và `/events` | Trang công khai có banner sự kiện, dải voucher xuất bản, lịch flash sale và danh mục | Bổ sung **Media Banner / Teaser**, lọc theo Tour/Chương trình, hiển thị badge trạng thái mở bán (*Sắp mở bán / Pre-sale / Đang bán / Sold Out*). Đồng bộ đếm ngược theo **giờ Server** (`serverTimeOffset`). |
| `/events/[slug]` | Tra cứu theo slug, thông báo khi không tìm thấy và chọn hạng vé theo khu vực | Trả về 404 nếu không tìm thấy. Thêm **Media Kit** (Line-up nghệ sĩ, Lịch trình, Nhà tài trợ), ô nhập **Mã Pre-sale / Fanclub**, và hỗ trợ 2 chế độ bản đồ sân khấu: **Standing Zone** hoặc **Seated** (drill-down chọn từng ghế `AVAILABLE / LOCKED / SOLD`). |
| `/waiting-room` | Trang mô phỏng riêng dùng sự kiện mẫu đầu tiên; hộp thoại giữ chỗ theo sự kiện đang chọn | Lưu đúng `eventId`, `zoneId/seatIds`, `quantity` trong session/token; cập nhật thứ tự hàng đợi realtime qua **SSE / WebSocket**. |
| `/checkout/[orderId]` | Chỉ hiển thị đơn thuộc tài khoản demo, có form người tham dự, voucher, VAT và hủy giữ chỗ | Trả về lỗi/404 nếu đơn không thuộc user hoặc không tồn tại. Bổ sung: **(1)** Form thông tin định danh người tham dự (Họ tên, Email, CCCD), **(2)** Ô nhập **Voucher/Mã đối tác**, **(3)** Tùy chọn **Xuất hóa đơn VAT**, **(4)** Nút **Hủy giữ chỗ** để nhả vé ngay lập tức. |
| `/my-tickets` | Ví vé SVG mô phỏng thay đổi mẫu theo chu kỳ và có thao tác chuyển nhượng | Render **QR Code thật** theo TOTP 30s riêng cho từng `ticket_id`, hiển thị trạng thái (`UNUSED`, `CHECKED_IN`, `TRANSFERRED`, `REFUNDED`) và nút **Chuyển nhượng vé chính chủ** (nếu sự kiện cho phép). |

| `/customer/dashboard`, `/my-tickets/orders`, `/my-tickets/profile` | Tổng quan riêng, lịch sử đơn ở route riêng và hồ sơ theo tài khoản | Lấy đơn và vé từ API có xác thực; hồ sơ do backend lưu và kiểm tra quyền. |

Sidebar dùng chung giữa các dashboard. Trên màn hình hẹp, menu thu gọn và thanh điều hướng công khai chuyển xuống dưới. Giao diện dùng navy và nền trung tính, xanh dương cho thao tác chính, cam cho ưu đãi và màu trạng thái theo ngữ nghĩa. CSS hỗ trợ vùng an toàn theo màn hình và cài đặt giảm chuyển động.

### 3.3. Backoffice & Vận hành (`/admin/*` và `/checkin`)
Quản trị demo dùng vai trò `ORGANIZER_ADMIN` cho các màn hình hiện có tại `/admin`, `/admin/campaigns`, `/admin/reconciliation` và `/admin/stress-test`. Nhân viên soát vé dùng `/checkin`; hai vai trò có trang hồ sơ và đăng xuất từ sidebar. Trang tạo sự kiện `/admin/events` và quyền Finance/SRE riêng thuộc thiết kế đích.

1. **Organizer / Media Portal (`/admin/events`, `/admin/campaigns`):**
   - Tạo sự kiện, upload sơ đồ sân khấu, cấu hình **nhiều đợt mở bán** (Fanclub Pre-sale → Early Bird → Public Sale).
   - Quản lý **Pool vé**: tách riêng số lượng vé Public vs vé VIP/Nhà tài trợ (phát hành vé mời hàng loạt qua email).
   - Demo cho phép tạo voucher, xuất bản hoặc ẩn khỏi trang chủ, giới hạn lượt và thời hạn. Khi tích hợp backend, quản lý ngân sách và kiểm tra lượt dùng tại giao dịch thanh toán.
2. **SRE Mission Control (`/admin`, `/admin/stress-test`):**
   - Kết nối metrics thật (Prometheus/Grafana hoặc WebSocket telemetry): RPS thực tế, Redis Latency, Queue Lag, Error Rate.
   - Bật/tắt **Circuit Breaker** và **Graceful Degradation** (tự động ẩn block Review, Video autoplay khi CPU/RPS vượt ngưỡng).
3. **Finance & Reconciliation (`/admin/reconciliation`):**
   - Đối soát 3 chiều theo từng chiến dịch (Gateway – Order – Ticket).
   - Xem danh sách đơn **Late Payment** đã tự động hoàn tiền, xuất file đối soát kế toán & xem **Audit Log**.
4. **Gatekeeper / Check-in Portal (`/checkin`):**
   - Giao diện tối giản cho nhân viên tại cổng: quét QR (Camera/Máy quét), hiển thị tức thì kết quả (`HỢP LỆ - MỜI VÀO`, `VÉ ĐÃ QUÉT LÚC ...`, `MÃ QR HẾT HẠN / GIẢ MẠO`), kèm bộ đếm lưu lượng check-in theo từng cổng.

---

## 4. Business Rules bổ sung cho Doanh nghiệp Truyền thông

### BR-01: Phân tầng Đợt bán & Tách Pool Tồn kho (Tiered Release & Inventory Pools)
- Mỗi sự kiện chia thành các Pool độc lập trên Redis/DB: `PUBLIC_POOL`, `PRESALE_POOL`, `SPONSOR_VIP_POOL`.
- Vé mời đối tác/nhà tài trợ xuất từ `SPONSOR_VIP_POOL` không được phép ảnh hưởng đến `PUBLIC_POOL`.
- Đợt `PRESALE` yêu cầu verify `presale_code` (gắn giới hạn lượt dùng/mã) trước khi cho phép gọi Lua script trừ kho.

### BR-02: Định danh & Chống phe vé (Anti-Scalping & KYC)
- **Quota trên Server:** Giới hạn số vé (`maxQuotaPerUser`) kiểm tra nguyên tử trong Redis (`SISMEMBER` / Hash counter) theo **`user_id` + `verified_phone`** (và CCCD nếu là vé định danh cao), không dựa vào state trình duyệt.
- **Bot Defense:** Bắt buộc vượt qua **Cloudflare Turnstile / CAPTCHA** trước khi nhận Queue Token vào Waiting Room.
- **Chuyển nhượng chính chủ (Official Transfer):** Nếu bật tính năng chuyển nhượng, vé cũ bị vô hiệu hóa (`TRANSFERRED`) và sinh `ticket_id` + `qr_token_seed` mới cho người nhận, giới hạn tối đa 1 lần chuyển để tránh đầu cơ.

### BR-03: Giữ chỗ 10 phút, Hủy chủ động & Phục hồi Kho (Hold & Stock Recovery)
- **Hold 600s:** Khi lock thành công trên Redis, đẩy message vào **RabbitMQ Delayed Queue (TTL 10 phút)**. Hết 10 phút nếu đơn chưa `PAID` → Worker chuyển `EXPIRED_CANCELLED` và cộng trả tồn kho vào Redis + giảm counter quota của user.
- **Hủy chủ động:** User bấm hủy tại trang Checkout → nhả kho Redis ngay lập tức mà không cần đợi 10 phút.
- **Redis Failover Sync:** Có cơ chế **Pre-warm / Re-sync** tính lại `remaining_stock = total_pool - count(PAID + active PENDING_PAYMENT)` từ PostgreSQL đẩy lại vào Redis nếu Redis node gặp sự cố.

### BR-04: Thanh toán, Voucher, VAT & Late Payment Auto-Refund
- **Bảo mật IPN/Webhook:** Mọi callback từ VNPay/MoMo/ZaloPay bắt buộc verify chữ ký `HMAC-SHA256` / `RSA` và kiểm tra số tiền khớp 100% với `order.total_amount`.
- **Idempotency:** Giữ nguyên cơ chế `Idempotency-Key` (UUID/order) để chống trừ tiền/tạo vé 2 lần khi mạng chập chờn.
- **Voucher Race Condition:** Trừ lượt sử dụng Voucher nguyên tử trên Redis trước khi tạo payment link; hoàn lại lượt nếu đơn hết hạn 10 phút.
- **Late Payment:** Nếu IPN báo thành công nhưng đơn hàng đã chuyển `EXPIRED_CANCELLED` (do user trả tiền ở giây thứ 605):
  - Nếu kho vẫn còn → Có thể khớp vé hoặc ưu tiên an toàn là **Auto-Refund** qua API cổng thanh toán và ghi log vào `reconciliation_logs`.

### BR-05: Check-in tại cổng & Chống dùng lại vé (Anti-Replay)
- QR Code của vé chứa payload: `ticket_id + timestamp_bucket + HMAC(qr_token_seed, ticket_id + timestamp_bucket)` xoay mỗi **30 giây**.
- Khi Gatekeeper quét QR, Backend verify chữ ký trong cửa sổ ±30s và thực hiện **atomic update** (`UPDATE tickets SET status = 'CHECKED_IN', checked_in_at = NOW() WHERE id = $1 AND status = 'UNUSED'`).
- Nếu 2 người dùng chung 1 ảnh chụp QR quét cùng lúc ở 2 cổng, chỉ yêu cầu đầu tiên thành công, yêu cầu thứ hai nhận cảnh báo `ALREADY_CHECKED_IN`.

### BR-06: Graceful Degradation & Audit Log (Tuân thủ Doanh nghiệp)
- Khi hệ thống quá tải (CPU ≥ 90% hoặc DB latency cao):
  - Tự động tắt các API không thiết yếu (Reviews, Gợi ý sự kiện, Thống kê lượt xem) để dồn 100% tài nguyên cho luồng **Waiting Room → Lock → Checkout**.
- Mọi thao tác của Admin/SRE/Finance (điều chỉnh pool vé, bật/tắt Circuit Breaker, kích hoạt hoàn tiền thủ công) phải ghi **Audit Log bất biến** (`actor_id`, `action`, `before_state`, `after_state`, `ip_address`, `created_at`).

---

## 5. Mô hình Dữ liệu Cốt lõi (PostgreSQL Schema đề xuất)

| Bảng | Vai trò chính |
| :--- | :--- |
| `users` | Lưu `id`, `email`, `phone_verified`, `cccd_hash`, `role` (`CUSTOMER`, `ORGANIZER`, `SRE`, `FINANCE`, `GATEKEEPER`). |
| `events` | Thông tin sự kiện, media URL, `sale_start_at`, `presale_start_at`, `max_quota_per_user`, `allow_transfer`. |
| `ticket_pools` | Chia pool vé theo sự kiện & hạng vé (`zone_code`, `pool_type`: `PUBLIC`/`PRESALE`/`SPONSOR`, `total_qty`, `price`). |
| `seats` *(tùy chọn)* | Dành cho sự kiện có số ghế (`pool_id`, `row_label`, `seat_number`, `status`). |
| `vouchers` | Mã giảm giá / Pre-sale code (`code`, `type`, `discount_value`, `max_uses`, `used_count`, `valid_from`, `valid_to`). |
| `orders` | Đơn hàng (`id`, `user_id`, `event_id`, `idempotency_key` UNIQUE, `status`, `total_amount`, `vat_info`, `expires_at`). |
| `tickets` | Vé điện tử phát hành sau khi `PAID` (`id`, `order_id`, `pool_id`, `seat_id`, `holder_name`, `holder_cccd`, `qr_token_seed`, `status`, `checked_in_at`). |
| `payment_transactions` | Log giao dịch từ cổng thanh toán (`order_id`, `gateway`, `gateway_tx_id` UNIQUE, `amount`, `ipn_raw_payload`, `status`). |
| `reconciliation_logs` | Ghi nhận sai lệch đối soát 3 chiều & trạng thái `AUTO_REFUNDED` / `MATCHED_AND_ISSUED`. |
| `audit_logs` | Nhật ký bất biến các thao tác quản trị & vận hành. |

---

## 6. Lộ trình Triển khai Đề xuất

1. **Giai đoạn 1 — Chuẩn hóa FE:** Các màn hình tài khoản, dashboard, hồ sơ, checkout, voucher và check-in đã có ở mức demo. Tiếp tục QA trên thiết bị thật và giới hạn công cụ QA khi triển khai.
2. **Giai đoạn 2 — Backend Core & High-Concurrency:** Xây dựng API Gateway, Auth, Waiting Room (Redis ZSET), Lua Script trừ kho nguyên tử, và RabbitMQ Delayed Queue giữ chỗ 10 phút.
3. **Giai đoạn 3 — Payment, Reconciliation & Gatekeeper:** Tích hợp cổng thanh toán (IPN + HMAC), Auto-Refund Late Payment, và kết nối `/checkin` với QR TOTP thật cùng quy trình xác nhận tại cổng.
4. **Giai đoạn 4 — Load Test & Chaos Engineering:** Chạy kịch bản k6 (20k–100k VU) kiểm chứng Zero Overselling, Graceful Degradation và Circuit Breaker trước khi Go-live.

## 7. Phạm vi mở rộng

FlashStage vận hành dưới dạng ứng dụng web. Kiosk tự phục vụ có thể là một trang web chạy toàn màn hình để tra cứu vé, cổng và hướng dẫn. Tính năng AI hỏi đáp có thể dùng nội dung sự kiện đã xác thực. Cả hai là hướng mở rộng; demo hiện chưa có route kiosk hoặc tích hợp AI.
