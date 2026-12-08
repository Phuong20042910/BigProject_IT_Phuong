# FlashStage — Hệ Thống Săn Vé Concert & Bán Hàng Flash Sale Chịu Tải Cao (Đề Tài 05)

Giao diện toàn diện (Buyer Storefront + Stadium Gate Scanner + SRE/Admin High-Concurrency Command Center) cho **Đề tài 05: High-Concurrency Flash Sale & Ticketing**.

## Khởi chạy giao diện

```powershell
cd High_Concurrency_Flash_Sale/frontend
npm run dev
```

Truy cập: **http://localhost:3005**

## Toàn bộ 17 màn hình & tính năng đã xây dựng

### 1. Phân hệ Khách hàng & Nhân viên hiện trường
- `/` — Trang chủ Siêu Sale & Đại Nhạc Hội (Hero Carousel, đồng hồ mili-giây, Giờ vàng Flash Sale, tự ẩn Reviews khi bật *Graceful Degradation*).
- `/login` — Đăng nhập, đổi nhanh 4 tài khoản/vai trò mẫu & xác thực SĐT OTP + eKYC mở khóa hạn mức mua.
- `/events` — Danh mục Concert, EDM Festival & Chung kết Esports.
- `/events/[slug]` — Chi tiết Concert tích hợp **Sơ đồ Sân vận động 360°** kết hợp **Ma trận chọn từng số ghế theo Hàng/Cột** và đặt lịch nhắc SMS.
- `/flash-sale` — Đấu trường Giờ Vàng Flash Sale kèm bảng Kỷ lục cháy hàng nhanh nhất.
- `/flash-sale/[id]` — Chi tiết sản phẩm Flash Sale kèm **Biểu đồ lịch sử giá 30 ngày** và thông số kỹ thuật.
- `/vouchers` — Kho săn mã giảm giá & Coupon giới hạn tồn kho trên Redis.
- `/waiting-room` — Phòng chờ ảo *Redis ZSET FIFO* & van *Leaky Bucket 500 user/giây*.
- `/checkout/[orderId]` — Giữ chỗ 10 phút, áp Voucher đã săn, giả lập hết hạn hoàn kho (*Stock Rollback*) và test bấm lặp 5 lần chứng minh *Idempotency-Key*.
- `/my-tickets` — Ví vé điện tử phủ màng *Hologram* với mã QR động xoay vòng mỗi 30 giây.
- `/gate-scanner` — Máy quét QR tại cổng sân vận động chặn ảnh chụp màn hình quá hạn 30s, vé dùng lại lần 2 và chữ ký giả mạo.

### 2. Phân hệ Quản trị Sự kiện & SRE Chịu tải cao (`/admin`)
- `/admin` — War Room theo dõi RPS, P99 Latency, sơ đồ luồng dữ liệu trực tuyến & trình xem `stock_decrement.lua`.
- `/admin/stress-test` — Phòng thí nghiệm Benchmark **k6** (`20.000 VU / 10 giây`) chứng minh *Zero Overselling* & `P99 < 15ms`.
- `/admin/campaigns/new` — Wizard tạo mới sự kiện Concert / Deal Flash Sale & *Pre-warm* trực tiếp lên Redis.
- `/admin/campaigns` — Điều khiển *Feature Degradation* (`CPU >= 90%`), *Database Circuit Breaker* (`CLOSED / HALF_OPEN / OPEN`) & Radar Anti-Bot.
- `/admin/webhooks` — Giám sát sức khỏe cụm Cluster, kiểm tra gói tin *Webhook IPN* (hỗ trợ Replay test Idempotency) & thêm/gỡ chặn IP Blacklist.
- `/admin/reconciliation` — Đối soát 3 bên cuối phiên & xử lý Giao dịch mồ côi *Auto-Refund* trong 3 phút (`Δ Stock = 0`).

## Tài liệu đi kèm
- [CAC_FLOW_HE_THONG.md](../CAC_FLOW_HE_THONG.md) — Đặc tả chi tiết 9 luồng hoạt động End-to-End bằng sơ đồ Mermaid.
- [phan_tich_nghiep_vu_high_concurrency_flash_sale_v2.md](../phan_tich_nghiep_vu_high_concurrency_flash_sale_v2.md) — Phân tích nghiệp vụ v2, ma trận RBAC, Redis Keyspace & Database Schema.
