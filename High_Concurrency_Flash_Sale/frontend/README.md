# FlashStage — Hệ Thống Săn Vé Concert & Bán Hàng Flash Sale Chịu Tải Cao (Đề Tài 05)

Giao diện toàn diện (Buyer Storefront + SRE/Admin High-Concurrency Command Center) cho **Đề tài 05: High-Concurrency Flash Sale & Ticketing**.

## Khởi chạy giao diện

```bash
cd High_Concurrency_Flash_Sale/frontend
npm run dev
```

Truy cập: **http://localhost:3005**

## Các phân hệ & luồng nghiệp vụ đã thiết kế

### 1. Phân hệ Khách hàng (Storefront & Săn Vé)
- **Trang chủ (`/`)**: Hero Carousel đa sự kiện, đồng hồ đếm ngược mili-giây (`HH:MM:SS:MS`), Khung giờ vàng Flash Sale kèm thanh nhiệt tồn kho Redis động, danh sách Concert tâm điểm và khối Bình luận hỗ trợ tự động ẩn khi bật *Graceful Degradation*.
- **Danh mục Concert (`/events`) & Chọn ghế Sân vận động 360° (`/events/[slug]`)**: Bản đồ SVG Sân vận động tương tác trực tiếp theo tồn kho Redis, kiểm tra *Purchase Quota* (tối đa 2 vé/định danh).
- **Đấu trường Siêu Sale (`/flash-sale`)**: Lọc theo khung giờ vàng, ngành hàng, bảng kỷ lục cháy hàng nhanh nhất.
- **Phòng chờ ảo & Chống Bot (`/waiting-room` + Hộp thoại Săn vé)**: Kiểm tra *Anti-Scalping* (Device Fingerprint, Time-to-click, mCaptcha), xếp hàng FIFO trên *Redis ZSET* và mở van *Leaky Bucket 500 user/giây*.
- **Giữ chỗ 10 phút & Thanh toán Idempotent (`/checkout/[orderId]`)**: Đếm ngược 600 giây, giả lập hết hạn tự động hoàn kho Redis (*Stock Rollback*), và nút kiểm chứng chống trừ tiền 2 lần bằng *Idempotency-Key (UUID)*.
- **Ví Vé Điện Tử Hologram (`/my-tickets`)**: Cuống vé hiệu ứng Hologram lấp lánh kèm mã QR động tự xoay vòng mỗi 30 giây chống chụp màn hình chợ đen.

### 2. Phân hệ Quản trị & SRE Chịu tải cao (`/admin`)
- **War Room & Kiến trúc Live (`/admin`)**: Sơ đồ luồng gói tin thời gian thực (`Nginx -> Redis Lua 2ms -> RabbitMQ -> Worker -> PostgreSQL`) và mã nguồn `stock_decrement.lua`.
- **Phòng thí nghiệm Benchmark k6 (`/admin/stress-test`)**: Mô phỏng kịch bản bảo vệ đồ án `20.000 VU` tranh `1.000` sản phẩm trong `10 giây` chứng minh *Zero Overselling* & `P99 < 15ms`.
- **Chiến dịch, Anti-Bot & Cầu chì DB (`/admin/campaigns`)**: Điều khiển *Feature Degradation* (`CPU >= 90%`) và *Database Circuit Breaker* (`CLOSED / HALF_OPEN / OPEN`).
- **Đối soát 3 bên & Auto-Refund (`/admin/reconciliation`)**: Rà soát giao dịch mồ côi (*Orphan Transactions*) qua *Query DR* và tự động hoàn tiền trong 3 phút (`Δ Stock = 0`).
