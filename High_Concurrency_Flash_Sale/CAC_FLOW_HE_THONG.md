# CÁC LUỒNG HOẠT ĐỘNG HỆ THỐNG — FLASHSTAGE (ĐỀ TÀI 05)
## Hệ Thống Săn Vé Concert & Bán Hàng Flash Sale Chịu Tải Cao (15.000 RPS)

Tài liệu này mô tả chi tiết **9 luồng hoạt động cốt lõi** của hệ thống **FlashStage** từ góc độ nghiệp vụ và kỹ thuật phân tán, đồng thời ánh xạ trực tiếp tới từng màn hình giao diện trong `High_Concurrency_Flash_Sale/frontend`.

---

## 1. Luồng Định Danh SĐT OTP & eKYC Chống Gom Vé (`Phone + Identity Quota`)
- **Màn hình tương ứng:** `/login` (`src/app/login/page.tsx`)
- **Mục tiêu:** Đảm bảo quy tắc bất biến Mục 5.2 — mỗi người dùng thật (`user_id` + Số điện thoại chính chủ) chỉ được mua tối đa theo hạn mức (VD: 2 vé/sự kiện), ngăn chặn bot tạo hàng vạn tài khoản rác.

```mermaid
sequenceDiagram
    actor Buyer as Khách Hàng
    participant UI as Giao diện (/login)
    participant Auth as Auth & eKYC Service
    participant Redis as Redis Quota Registry

    Buyer->>UI: Nhập SĐT 10 số & Yêu cầu OTP
    UI->>Auth: POST /api/auth/send-otp
    Auth-->>Buyer: Gửi SMS OTP 6 chữ số (TTL 120s)
    Buyer->>UI: Nhập mã OTP + Xác thực CCCD eKYC
    Auth->>Redis: HSET user:trust:{userId} phoneVerified=1 trustScore=98
    Redis-->>UI: Mở khóa quyền gọi API Săn Vé & Cướp Voucher
```

---

## 2. Luồng Chống Bot Đầu Cơ & Phòng Chờ Ảo (`Anti-Scalping -> Redis ZSET -> Leaky Bucket`)
- **Màn hình tương ứng:** `/waiting-room` (`src/app/waiting-room/page.tsx`) & Hộp thoại Săn vé (`src/components/hunting/hunt-flow-modal.tsx`)
- **Mục tiêu:** Lọc sạch >70% lưu lượng Bot chợ đen tại biên và điều tiết công bằng lưu lượng vượt 10.000 RPS bằng hàng đợi FIFO.

```mermaid
flowchart TD
    A["Khách bấm Săn Vé / Săn Deal"] --> B["WAF & Fingerprint Check (Canvas, WebGL, IP ASN)"]
    B -->|"IP Velocity > 10 req/s hoặc Click < 50ms"| C["Chặn HTTP 403 & Đưa vào Blacklist 24h"]
    B -->|"Nghi vấn nhẹ"| D["Yêu cầu xác thực mCaptcha / Turnstile"]
    B -->|"Người thật hợp lệ"| E["Đẩy vào Phòng chờ Redis ZSET (Score = Timestamp ms)"]
    D -->|"Thành công"| E
    E --> F["Van điều tiết Leaky Bucket mở 500 user/giây"]
    F --> G["Cấp Queue Pass Token (TTL 60s) vào thực thi Redis Lua"]
```

---

## 3. Luồng Trừ Kho Nguyên Tử Bằng Redis Lua & Bất Đồng Bộ Hóa Đơn Hàng
- **Màn hình tương ứng:** `/events/[slug]`, `/flash-sale/[id]`, `/vouchers`
- **Mục tiêu:** Tránh hoàn toàn hiện tượng **Bán âm hàng (Overselling)** với thời gian phản hồi chỉ `~2ms`, tách rời tải ghi đĩa PostgreSQL qua RabbitMQ.

```mermaid
sequenceDiagram
    actor Buyer as Khách Hàng
    participant GW as API Gateway
    participant Redis as Redis 7 (Lua Atomic)
    participant MQ as RabbitMQ Exchange
    participant Worker as Batch Order Worker
    participant DB as PostgreSQL 16 ACID

    Buyer->>GW: POST /api/orders (kèm Idempotency-Key & selectedSeats)
    GW->>Redis: EVALSHA stock_decrement.lua (SISMEMBER Quota + GET/DECR Stock)
    alt Hết hàng (Stock <= 0) hoặc vượt Quota
        Redis-->>Buyer: HTTP 400 / 409 (Phản hồi tức thì trong 1.8ms)
    else Khóa kho thành công (Return 1)
        GW->>MQ: Publish OrderCreatedEvent + TTL Hold 600s
        GW-->>Buyer: HTTP 202 Accepted (Chuyển sang giữ chỗ 10 phút)
        MQ->>Worker: Batch Consume (250 đơn/lô)
        Worker->>DB: INSERT orders (status = PENDING_PAYMENT)
    end
```

---

## 4. Luồng Áp Mã Voucher, Thanh Toán Idempotent & Webhook IPN
- **Màn hình tương ứng:** `/vouchers`, `/checkout/[orderId]`, `/admin/webhooks`
- **Mục tiêu:** Khách hàng không bao giờ bị trừ tiền 2 lần khi bấm nút liên tục hoặc khi cổng VNPay/MoMo bắn lặp gói tin IPN.

```mermaid
sequenceDiagram
    actor Buyer as Khách Hàng
    participant Checkout as Trang Thanh Toán (/checkout/[orderId])
    participant Redis as Redis Idempotency Cache (TTL 5m)
    participant PayGW as VNPay / MoMo Gateway
    participant Webhook as IPN Webhook Endpoint

    Buyer->>Checkout: Chọn Voucher đã săn & Bấm Thanh Toán (kèm UUID Key)
    Checkout->>Redis: SETNX idem:pay:{UUID} "PROCESSING" EX 300
    alt Gửi trùng lần 2..N (SETNX thất bại)
        Redis-->>Checkout: Trả ngay biên lai kết quả cũ trong 1.1ms (0 trừ tiền đôi!)
    else Lần đầu tiên hợp lệ
        Checkout->>PayGW: Khởi tạo QR Thanh toán
        Buyer->>PayGW: Quét mã thanh toán thành công
        PayGW->>Webhook: POST /api/webhooks/ipn (HMAC-SHA512)
        Webhook->>Webhook: Xác thực chữ ký HMAC & Idempotency
        Webhook-->>Buyer: Chuyển đơn sang PAID & Phát hành Hologram E-Ticket
    end
```

---

## 5. Luồng Hết Hạn Giữ Chỗ 10 Phút & Tự Động Hoàn Tồn Kho (`Stock Rollback`)
- **Màn hình tương ứng:** `/checkout/[orderId]` (Nút *"⏩ Tua nhanh hết 10 phút"*), `/my-tickets`
- **Các bước xử lý:**
  1. Đơn hàng ở trạng thái `PENDING_PAYMENT` được gắn hẹn giờ 600 giây qua **RabbitMQ Delayed Exchange (`x-delayed-message`)**.
  2. Khi hết 600 giây mà đơn chưa chuyển sang `PAID`:
     - Consumer cập nhật đơn trong PostgreSQL sang `EXPIRED_CANCELLED`.
     - Thực thi lệnh Redis `INCRBY stock_key quantity` để cộng trả vé/hàng về kho.
     - Thực thi `SREM buyers_set user_id` để giải phóng hạn mức mua (Quota) cho khách.

---

## 6. Luồng Phát Hành Vé Điện Tử Hologram & Quét QR Động 30 Giây Tại Sân Vận Động
- **Màn hình tương ứng:** `/my-tickets` & `/gate-scanner`
- **Cơ chế chống phe vé chụp màn hình:**
  - Mã QR trên E-Ticket kết hợp `ticket_id + TOTP_30s_Window + HMAC_Signature`.
  - Cứ mỗi **30 giây**, mã QR tự động sinh chuỗi mới.
  - Tại `/gate-scanner`, máy quét kiểm tra trên Redis:
    - Nếu là ảnh chụp màn hình cũ (>30s): Báo động đỏ `EXPIRED_SCREENSHOT_QR`.
    - Nếu vé đã quét vào cổng trước đó: Chặn `ALREADY_CHECKED_IN`.
    - Nếu chữ ký giả mạo: Chặn `INVALID_HMAC_FORGERY`.

---

## 7. Luồng Hạ Tải Chủ Động & Cầu Chì Bảo Vệ Database (`Graceful Degradation & Circuit Breaker`)
- **Màn hình tương ứng:** Thanh công cụ nổi góc trái dưới, `/` (Trang chủ) & `/admin/campaigns`
- **Cơ chế bảo vệ sống còn (Mục 5.7):**
  - **Feature Degradation (`CPU >= 90%`):** Tự động tạm ngắt `ReviewService`, `RecommendationService` và `PushNotification` — giao diện Trang chủ và Chi tiết Deal lập tức ẩn khối đánh giá/gợi ý để dành 100% tài nguyên cho Checkout.
  - **Database Circuit Breaker (`OPEN`):** Khi độ trễ PostgreSQL > 500ms liên tục, Gateway ngắt mạch trả `HTTP 503` sớm để bảo vệ DB khỏi sập dây chuyền.

---

## 8. Luồng Đối Soát 3 Bên Cuối Phiên & Hoàn Tiền Tự Động Trong 3 Phút
- **Màn hình tương ứng:** `/admin/reconciliation`
- **Công thức bất biến:**
  $$\Delta \text{Stock} = \text{Initial Stock} - (\sum \text{Orders PAID} + \text{Redis Remaining Stock})$$
- Nếu phát hiện **Giao dịch mồ côi (Orphan Transactions)** do rớt mạng Webhook IPN:
  - Gọi `Query DR API` sang VNPay/MoMo xác minh trạng thái thu tiền thực tế.
  - Nếu kho còn dư: Tự động cấp bù vé (`MATCHED_AND_ISSUED`).
  - Nếu kho đã bán hết cho người khác sau khi quá hạn 10 phút: Kích hoạt **Auto-Refund 100%** về tài khoản khách kèm gửi email xin lỗi trong vòng 3 phút!

---

## 9. Luồng Khởi Tạo Chiến Dịch & Kiểm Thử Bắn Tải Benchmark k6 (20.000 VU)
- **Màn hình tương ứng:** `/admin/campaigns/new` & `/admin/stress-test`
- Ban tổ chức tạo sự kiện mới → Hệ thống thực thi `MULTI / EXEC` nạp tồn kho lên RAM Redis (*Pre-warm*) → Chạy bài test k6 bắn `20.000 Virtual Users` tranh `1.000` sản phẩm trong `10 giây` → Đúng `1.000` đơn nhận `HTTP 202`, `19.000` request nhận `HTTP 400` với `P99 = 11.4ms (< 15ms)`, `Oversold = 0`.
