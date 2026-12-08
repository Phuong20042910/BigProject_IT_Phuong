# PHÂN TÍCH NGHIỆP VỤ & KIẾN TRÚC KỸ THUẬT CHUYÊN SÂU (V2)
## Dự Án: FlashStage — High-Concurrency Concert Ticketing & Super Flash Sale

---

## 1. BÀI TOÁN THỰC TIỄN & MỤC TIÊU HỆ THỐNG

Trong các sự kiện mở bán vé đại nhạc hội (*Anh Trai Say Hi*, *World Tour K-Pop*, *Chung kết Esports*) hoặc chiến dịch Siêu Sale 11.11 / 12.12:
1. **Đột biến lưu lượng cực đoan (Thundering Herd):** Hàng trăm nghìn người dùng cùng nhấn nút mua tại đúng mili-giây `00:00:00.000`.
2. **Nguy cơ bán âm tồn kho (Overselling):** Các câu lệnh SQL truyền thống gây khóa dòng (`Row Lock Contention`) làm cạn kiệt Connection Pool hoặc đọc dữ liệu cũ dẫn đến bán vượt số lượng trong kho.
3. **Nạn Bot gom vé chợ đen (Ticket Scalping):** Phe vé dùng cụm máy chủ Cloud + Headless Browser bắn hàng trăm request/giây chiếm hết suất của khách hàng thật.
4. **Rủi ro thanh toán trùng & rớt mạng Webhook:** Người dùng sốt ruột bấm thanh toán nhiều lần gây trừ tiền đôi, hoặc tiền đã trừ ở cổng VNPay/MoMo nhưng rớt gói tin IPN.

---

## 2. MA TRẬN VAI TRÒ & PHÂN QUYỀN (RBAC)

| Mã Vai Trò | Tên Vai Trò | Nghiệp Vụ Cốt Lõi Trên Giao Diện | Màn Hình Chính |
| :--- | :--- | :--- | :--- |
| `UNVERIFIED_BUYER` | Khách mới đăng ký | Xem sự kiện, xem sơ đồ ghế, bắt buộc xác thực OTP + eKYC trước khi săn vé | `/`, `/events`, `/login` |
| `VIP_BUYER` | Khách hàng đã eKYC | Săn Voucher, chọn từng ghế trên ma trận, xếp hàng phòng chờ ảo, giữ chỗ 10p, áp mã thanh toán, quản lý Ví E-Ticket QR động | `/events/[slug]`, `/flash-sale/[id]`, `/vouchers`, `/checkout/[orderId]`, `/my-tickets` |
| `GATE_STAFF` | Nhân viên soát vé sân vận động | Quét mã QR động chu kỳ 30s tại barie, phát hiện ảnh chụp màn hình quá hạn, vé quét vòng 2 và chữ ký giả mạo | `/gate-scanner` |
| `EVENT_ADMIN` | Ban tổ chức & Kỹ sư SRE | Khởi tạo chiến dịch & Pre-warm Redis, giám sát War Room, bắn tải k6, điều khiển Hạ tải/Cầu chì DB, Replay Webhook IPN & Đối soát 3 bên | `/admin`, `/admin/campaigns/new`, `/admin/stress-test`, `/admin/webhooks`, `/admin/reconciliation` |

---

## 3. THIẾT KẾ CẤU TRÚC REDIS KEYSPACE (TRÁI TIM CHỊU TẢI 15.000 RPS)

| Redis Key Pattern | Kiểu Dữ Liệu | TTL | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| `stock:item:{itemId}` | `STRING (Integer)` | Không giới hạn | Lưu số lượng tồn kho nguyên tử được Pre-warm trước giờ mở bán (`DECR` / `INCR`) |
| `buyers:item:{itemId}` | `HASH / SET` | 24 giờ | Lưu số lượng suất mỗi định danh `userId:phone` đã giữ/mua để kiểm tra Quota trong Lua |
| `seat:bitmap:{zoneId}` | `HASH / BITMAP` | 24 giờ | Trạng thái từng ghế cụ thể (`AVAILABLE`, `TTL_HOLD`, `SOLD`) trên Ma trận sân vận động |
| `waiting_room:{campaignId}` | `ZSET` | 2 giờ | Hàng đợi FIFO công bằng với `Score = unix_timestamp_ms` điều tiết qua Leaky Bucket |
| `idem:order:{uuid}` | `STRING (JSON)` | 300 giây (5p) | Lưu kết quả xử lý Idempotency-Key chống tạo đơn trùng hoặc trừ tiền 2 lần |
| `blacklist:ip:{ipAddr}` | `STRING` | 86.400 giây (24h) | Danh sách chặn nhanh IP Bot/Datacenter ngay từ API Gateway |
| `totp:ticket:{orderId}` | `STRING` | 30 giây | Seed đối chiếu mã QR động xoay vòng của E-Ticket tại cổng sân vận động |

---

## 4. LƯỢC ĐỒ CƠ SỞ DỮ LIỆU POSTGRESQL 16 (ACID PERSISTENCE)

1. **`users`**: `id (UUID PK)`, `full_name`, `email`, `phone (UNIQUE)`, `phone_verified`, `ekyc_verified`, `trust_score`, `role`.
2. **`campaigns`**: `id`, `type (CONCERT | FLASH_DEAL)`, `slug`, `title`, `max_quota_per_user`, `start_at`, `end_at`, `waiting_room_rps_threshold`.
3. **`inventory_zones`**: `id`, `campaign_id (FK)`, `code`, `name`, `price`, `initial_stock`, `db_sold_count`, `version (Optimistic Lock)`.
4. **`orders`**: `id`, `user_id (FK)`, `campaign_id (FK)`, `zone_id`, `idempotency_key (UNIQUE)`, `seat_codes (JSONB)`, `quantity`, `unit_price`, `voucher_code`, `discount_amount`, `total_amount`, `status (PENDING_PAYMENT | PAID | EXPIRED_CANCELLED | AUTO_REFUNDED)`, `hold_expires_at`, `checked_in_at`.
5. **`payment_webhooks`**: `id`, `order_id`, `gateway`, `gateway_txn_ref (UNIQUE)`, `raw_payload (JSONB)`, `hmac_valid`, `processed_at`.
6. **`reconciliation_logs`**: `id`, `campaign_id`, `initial_stock`, `paid_sum`, `redis_remaining`, `delta_stock`, `orphan_tx_resolved_count`, `executed_at`.

---

## 5. DANH MỤC 15 MÀN HÌNH ĐÃ XÂY DỰNG TRONG FRONTEND

### Phân hệ Khách hàng & Nhân viên hiện trường
1. `/` — Trang chủ Siêu Sale & Đại Nhạc Hội (Hero Carousel, đồng hồ mili-giây, Giờ vàng Flash Sale, Graceful Degradation).
2. `/login` — Đăng nhập, chuyển đổi nhanh 4 Persona Demo & xác thực SĐT OTP + eKYC.
3. `/events` — Danh mục tìm kiếm & lọc sự kiện Concert / EDM / Esports toàn quốc.
4. `/events/[slug]` — Chi tiết Concert tích hợp **Sơ đồ Sân vận động 360°** + **Ma trận chọn từng số ghế theo hàng** + Nhắc lịch.
5. `/flash-sale` — Đấu trường Giờ Vàng Flash Sale kèm bảng Kỷ lục bốc hơi nhanh nhất.
6. `/flash-sale/[id]` — Chi tiết sản phẩm Flash Sale kèm **Biểu đồ lịch sử giá 30 ngày** chứng minh giảm giá thật.
7. `/vouchers` — Đấu trường cướp mã Voucher & Coupon giới hạn trên Redis.
8. `/waiting-room` — Trải nghiệm Phòng chờ ảo Redis ZSET FIFO & Leaky Bucket 500 user/giây.
9. `/checkout/[orderId]` — Giữ chỗ 10 phút, áp Voucher, mã QR VNPay/MoMo, nút Tua nhanh hết hạn hoàn kho & nút Test bấm lặp 5 lần Idempotency.
10. `/my-tickets` — Ví E-Ticket phủ màng cầu vồng Hologram kèm mã QR động tự xoay token mỗi 30 giây.
11. `/gate-scanner` — Máy quét QR soát vé sân vận động (test vé thật, ảnh chụp màn hình quá hạn, vé quét lần 2, vé giả mạo).

### Phân hệ Quản trị Sự kiện & SRE Chịu tải cao
12. `/admin` — War Room theo dõi RPS, P99 Latency, sơ đồ hạt dữ liệu kiến trúc trực tuyến & mã `stock_decrement.lua`.
13. `/admin/stress-test` — Phòng thí nghiệm bắn tải **Grafana k6** (`20.000 VU / 10s`) chứng minh Zero Overselling.
14. `/admin/campaigns/new` — Trình khởi tạo sự kiện Concert / Deal Flash Sale mới & Pre-warm trực tiếp lên Redis.
15. `/admin/campaigns` — Điều khiển Hạ tải chủ động (`Feature Degradation`), Cầu chì Database (`Circuit Breaker`) & Radar Anti-Bot.
16. `/admin/webhooks` — Giám sát cụm Cluster, kiểm tra gói tin JSON Webhook IPN (có nút Replay kiểm thử Idempotency) & Quản lý WAF IP Blacklist.
17. `/admin/reconciliation` — Đối soát 3 bên cuối phiên & tự động hoàn tiền Giao dịch mồ côi trong 3 phút.
