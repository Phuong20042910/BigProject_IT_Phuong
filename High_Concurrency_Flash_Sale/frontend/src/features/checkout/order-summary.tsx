import { AlertTriangle } from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import { cn, formatVND } from "@/lib/utils";

export function OrderSummary({
  order,
  isPaid,
  isExpired,
  urgent,
  discount,
}: {
  order: OrderRecord;
  isPaid: boolean;
  isExpired: boolean;
  urgent: boolean;
  discount: number;
}) {
  const displayedDiscount = discount || order.discountAmount || 0;
  const total = Math.max(0, order.totalAmount - discount);

  return (
    <div className="min-w-0 lg:col-span-5">
      <div className="space-y-5 rounded-3xl border border-line-strong bg-surface p-4 shadow-sm sm:p-6 lg:sticky lg:top-28">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <span className="font-mono text-xs font-bold text-muted">{order.id}</span>
          <span
            className={cn(
              "rounded-full px-3 py-1 font-mono text-xs font-bold",
              isPaid
                ? "bg-emerald-500/20 text-success"
                : isExpired
                ? "bg-rose-500/20 text-danger"
                : "bg-amber-500/20 text-warning"
            )}
          >
            {order.status}
          </span>
        </div>

        <div className="flex gap-4">
          <img
            src={order.image}
            alt={order.title}
            className="size-20 rounded-2xl object-cover ring-2 ring-[#ff3b5c]/40"
          />
          <div>
            <h3 className="font-display text-base font-black text-fg">{order.title}</h3>
            <p className="mt-0.5 text-xs text-muted">{order.subtitle}</p>
            {order.seatCodes && (
              <div className="mt-2 flex flex-wrap gap-1">
                {order.seatCodes.map((sc) => (
                  <span
                    key={sc}
                    className="rounded-md bg-violet-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-accent"
                  >
                    Ghế {sc}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-line pt-4 text-xs">
          <div className="flex justify-between text-muted">
            <span>Thời gian khóa kho Redis Lua:</span>
            <span className="font-mono font-bold text-success">
              {order.redisLatencyMs} ms
            </span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Đơn giá ({order.quantity} suất):</span>
            <span className="font-semibold text-fg">
              {formatVND(order.unitPrice)} x {order.quantity}
            </span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Phí xử lý hàng đợi cao điểm:</span>
            <span className="font-semibold text-success">Miễn phí (0đ)</span>
          </div>
          {displayedDiscount > 0 && (
            <div key={displayedDiscount} className="voucher-feedback flex justify-between rounded-lg bg-success/8 px-2 py-1 text-success">
              <span>Giảm từ voucher</span>
              <span>−{formatVND(displayedDiscount)}</span>
            </div>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-3">
            <span className="font-display text-sm font-bold text-fg">Tổng thanh toán:</span>
            <span aria-live="polite" aria-atomic="true" className="font-display text-2xl font-black tabular-nums text-offer">
              <span key={total} className={discount > 0 ? "voucher-feedback inline-block" : undefined}>
                {formatVND(total)}
              </span>
            </span>
          </div>
        </div>

        {urgent && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 p-3 text-xs font-semibold text-danger">
            <AlertTriangle className="size-4 shrink-0" />
            Sắp hết hạn giữ chỗ! Vui lòng xác nhận thanh toán ngay để tránh mất vé.
          </div>
        )}
      </div>
    </div>
  );
}
