# Bản đồ mã nguồn frontend

Frontend dùng Next.js App Router. Bắt đầu từ URL trong `src/app` rồi lần đến tính năng hoặc state dùng chung. [Cách chạy và tiến độ](README.md)

| Khi cần sửa | Điểm bắt đầu |
|---|---|
| Đăng nhập, đăng ký và phiên hiện tại | [Form xác thực](src/app/%28auth%29) · [Phiên và hồ sơ](src/features/auth/use-flash-session.ts) |
| Đặt vé qua API | [Route booking](src/app/%28customer%29/booking/page.tsx) · [Đọc dữ liệu](src/features/booking/booking-api.ts) · [Thao tác trên đơn](src/features/booking/booking-order-card.tsx) |
| Sự kiện qua API | [Danh mục](src/features/events/live-events-catalog.tsx) · [Chi tiết](src/features/events/live-event-detail.tsx) · [Quản lý theo tổ chức](src/features/events/manager-events.tsx) · [API sự kiện](src/features/events/events-api.ts) |
| State và hợp đồng dùng chung | [FlashProvider](src/context/flash-context.tsx) · [Kiểu context](src/context/flash-context-types.ts) |
| Săn vé, vòng đời đơn và chiến dịch mô phỏng | [Săn vé](src/context/use-demo-hunting.ts) · [Đơn hàng](src/context/use-demo-orders.ts) · [Chiến dịch](src/context/use-demo-campaigns.ts) |
| QA và cấu hình môi trường | [Điều kiện bật QA](src/lib/environment.ts) · [Telemetry mô phỏng](src/context/use-flash-telemetry.ts) |
| Dữ liệu mẫu | [Sự kiện](src/data/demo-events.ts) · [Flash Sale](src/data/demo-flash-sales.ts) · [Voucher](src/data/demo-vouchers.ts) · [Tài khoản](src/data/demo-users.ts) · [Đơn mẫu](src/data/demo-orders.ts) · [Trang chủ](src/data/demo-storefront.ts) · [Vận hành](src/data/demo-operations.ts) |

`mock-data.ts` tập hợp các export dữ liệu để những màn hình hiện có giữ nguyên đường dẫn import. `flash-context.tsx` kết nối các hook nghiệp vụ với các màn hình gọi `useFlash()`.

## Danh mục file

### Cấu hình dự án

- [next.config.ts](next.config.ts)
- [tsconfig.json](tsconfig.json)
- [package.json](package.json)
- [scripts/next-profile.cjs](scripts/next-profile.cjs)

### Route (auth)

- [src/app/(auth)/login/page.tsx](src/app/%28auth%29/login/page.tsx)
- [src/app/(auth)/register/page.tsx](src/app/%28auth%29/register/page.tsx)

### Route (customer)

- [src/app/(customer)/booking/page.tsx](src/app/%28customer%29/booking/page.tsx)
- [src/app/(customer)/checkout/\[orderId\]/page.tsx](src/app/%28customer%29/checkout/%5BorderId%5D/page.tsx)
- [src/app/(customer)/customer/dashboard/layout.tsx](src/app/%28customer%29/customer/dashboard/layout.tsx)
- [src/app/(customer)/customer/dashboard/page.tsx](src/app/%28customer%29/customer/dashboard/page.tsx)
- [src/app/(customer)/events/\[slug\]/page.tsx](src/app/%28customer%29/events/%5Bslug%5D/page.tsx)
- [src/app/(customer)/events/page.tsx](src/app/%28customer%29/events/page.tsx)
- [src/app/(customer)/flash-sale/page.tsx](src/app/%28customer%29/flash-sale/page.tsx)
- [src/app/(customer)/my-tickets/layout.tsx](src/app/%28customer%29/my-tickets/layout.tsx)
- [src/app/(customer)/my-tickets/orders/page.tsx](src/app/%28customer%29/my-tickets/orders/page.tsx)
- [src/app/(customer)/my-tickets/page.tsx](src/app/%28customer%29/my-tickets/page.tsx)
- [src/app/(customer)/my-tickets/profile/page.tsx](src/app/%28customer%29/my-tickets/profile/page.tsx)
- [src/app/(customer)/page.tsx](src/app/%28customer%29/page.tsx)
- [src/app/(customer)/waiting-room/page.tsx](src/app/%28customer%29/waiting-room/page.tsx)

### Route (gatekeeper)

- [src/app/(gatekeeper)/checkin/layout.tsx](src/app/%28gatekeeper%29/checkin/layout.tsx)
- [src/app/(gatekeeper)/checkin/page.tsx](src/app/%28gatekeeper%29/checkin/page.tsx)
- [src/app/(gatekeeper)/checkin/profile/page.tsx](src/app/%28gatekeeper%29/checkin/profile/page.tsx)

### Route (organizer-admin)

- [src/app/(organizer-admin)/admin/campaigns/new/page.tsx](src/app/%28organizer-admin%29/admin/campaigns/new/page.tsx)
- [src/app/(organizer-admin)/admin/campaigns/page.tsx](src/app/%28organizer-admin%29/admin/campaigns/page.tsx)
- [src/app/(organizer-admin)/admin/events/page.tsx](src/app/%28organizer-admin%29/admin/events/page.tsx)
- [src/app/(organizer-admin)/admin/layout.tsx](src/app/%28organizer-admin%29/admin/layout.tsx)
- [src/app/(organizer-admin)/admin/page.tsx](src/app/%28organizer-admin%29/admin/page.tsx)
- [src/app/(organizer-admin)/admin/profile/page.tsx](src/app/%28organizer-admin%29/admin/profile/page.tsx)
- [src/app/(organizer-admin)/admin/reconciliation/page.tsx](src/app/%28organizer-admin%29/admin/reconciliation/page.tsx)
- [src/app/(organizer-admin)/admin/stress-test/page.tsx](src/app/%28organizer-admin%29/admin/stress-test/page.tsx)
- [src/app/(organizer-admin)/admin/stress-test/stress-test-lab.tsx](src/app/%28organizer-admin%29/admin/stress-test/stress-test-lab.tsx)
- [src/app/(organizer-admin)/admin/webhooks/page.tsx](src/app/%28organizer-admin%29/admin/webhooks/page.tsx)

### Route công khai và cấu trúc trang

- [src/app/demo-personas/page.tsx](src/app/demo-personas/page.tsx)
- [src/app/flash-sale/\[id\]/page.tsx](src/app/flash-sale/%5Bid%5D/page.tsx)
- [src/app/gate-scanner/layout.tsx](src/app/gate-scanner/layout.tsx)
- [src/app/gate-scanner/page.tsx](src/app/gate-scanner/page.tsx)
- [src/app/globals.css](src/app/globals.css)
- [src/app/layout.tsx](src/app/layout.tsx)
- [src/app/not-found.tsx](src/app/not-found.tsx)
- [src/app/vouchers/page.tsx](src/app/vouchers/page.tsx)

### Thành phần giao diện

- [src/components/dashboard/role-dashboard.tsx](src/components/dashboard/role-dashboard.tsx)
- [src/components/dashboard/role-profile.tsx](src/components/dashboard/role-profile.tsx)
- [src/components/layout/confetti-celebration.tsx](src/components/layout/confetti-celebration.tsx)
- [src/components/layout/navbar.tsx](src/components/layout/navbar.tsx)
- [src/components/layout/toast-and-dock.tsx](src/components/layout/toast-and-dock.tsx)

### Context và hook nghiệp vụ

- [src/context/flash-context-types.ts](src/context/flash-context-types.ts)
- [src/context/flash-context.tsx](src/context/flash-context.tsx)
- [src/context/use-demo-campaigns.ts](src/context/use-demo-campaigns.ts)
- [src/context/use-demo-hunting.ts](src/context/use-demo-hunting.ts)
- [src/context/use-demo-orders.ts](src/context/use-demo-orders.ts)
- [src/context/use-flash-telemetry.ts](src/context/use-flash-telemetry.ts)

### Dữ liệu mô phỏng

- [src/data/demo-catalog.ts](src/data/demo-catalog.ts)
- [src/data/demo-events.ts](src/data/demo-events.ts)
- [src/data/demo-flash-sales.ts](src/data/demo-flash-sales.ts)
- [src/data/demo-operations.ts](src/data/demo-operations.ts)
- [src/data/demo-orders.ts](src/data/demo-orders.ts)
- [src/data/demo-storefront.ts](src/data/demo-storefront.ts)
- [src/data/demo-users.ts](src/data/demo-users.ts)
- [src/data/demo-vouchers.ts](src/data/demo-vouchers.ts)
- [src/data/mock-data.ts](src/data/mock-data.ts)

### Thành phần theo tính năng

- [src/features/auth/auth-form.tsx](src/features/auth/auth-form.tsx)
- [src/features/auth/auth-fields.tsx](src/features/auth/auth-fields.tsx)
- [src/features/auth/demo-auth.ts](src/features/auth/demo-auth.ts)
- [src/features/auth/use-flash-session.ts](src/features/auth/use-flash-session.ts)
- [src/features/booking/booking-api.ts](src/features/booking/booking-api.ts)
- [src/features/booking/booking-order-card.tsx](src/features/booking/booking-order-card.tsx)
- [src/features/booking/booking-ui.ts](src/features/booking/booking-ui.ts)
- [src/features/checkout/order-summary.tsx](src/features/checkout/order-summary.tsx)
- [src/features/events/interactive-stadium-map.tsx](src/features/events/interactive-stadium-map.tsx)
- [src/features/events/events-api.ts](src/features/events/events-api.ts)
- [src/features/events/featured-events.tsx](src/features/events/featured-events.tsx)
- [src/features/events/live-event-card.tsx](src/features/events/live-event-card.tsx)
- [src/features/events/live-event-detail.tsx](src/features/events/live-event-detail.tsx)
- [src/features/events/live-events-catalog.tsx](src/features/events/live-events-catalog.tsx)
- [src/features/events/manager-event-form.tsx](src/features/events/manager-event-form.tsx)
- [src/features/events/manager-events.tsx](src/features/events/manager-events.tsx)
- [src/features/events/seat-picker-matrix.tsx](src/features/events/seat-picker-matrix.tsx)
- [src/features/hunting/hunt-flow-modal.tsx](src/features/hunting/hunt-flow-modal.tsx)
- [src/features/vouchers/demo-vouchers.ts](src/features/vouchers/demo-vouchers.ts)
- [src/features/vouchers/voucher-manager.tsx](src/features/vouchers/voucher-manager.tsx)
- [src/features/vouchers/voucher-strip.tsx](src/features/vouchers/voucher-strip.tsx)

### Kiểu và tiện ích

- [src/lib/backend-api.ts](src/lib/backend-api.ts)
- [src/lib/environment.ts](src/lib/environment.ts)
- [src/lib/types.ts](src/lib/types.ts)
- [src/lib/utils.ts](src/lib/utils.ts)
