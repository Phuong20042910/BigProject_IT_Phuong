"use client";

import Link from "next/link";
import { Clock, Zap } from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatCountdownMMSS, formatVND } from "@/lib/utils";

export default function CustomerOrdersPage() {
  const { user, orders: allOrders } = useFlash();
  if (!user) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <h1 className="text-2xl font-bold text-fg">Đơn hàng</h1>
        <Link href="/login?next=%2Fmy-tickets%2Forders" className="mt-3 inline-block font-semibold text-accent">Đăng nhập để xem đơn hàng</Link>
      </div>
    );
  }

  const orders = allOrders.filter((order) => order.customerId === user.id);

  return (
    <div>
      <section className="space-y-4">
        <header className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">Đơn hàng</h1>
          <p className="mt-1 text-sm text-muted">Theo dõi trạng thái và tiếp tục thanh toán các đơn đang giữ chỗ.</p>
        </header>
        {orders.length === 0 && <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">Bạn chưa có đơn hàng.</p>}

        <div className="space-y-3">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="festival-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={ord.image}
                  alt={ord.title}
                  className="size-16 shrink-0 rounded-xl object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-muted">{ord.id}</span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                        ord.status === "PAID" &&
                          "bg-emerald-500/20 text-success ring-1 ring-emerald-400/30",
                        ord.status === "PENDING_PAYMENT" &&
                          "bg-amber-500/20 text-warning ring-1 ring-amber-400/30",
                        ord.status === "EXPIRED_CANCELLED" &&
                          "bg-rose-500/20 text-danger ring-1 ring-rose-400/30"
                      )}
                    >
                      {ord.status === "PENDING_PAYMENT"
                        ? `⏳ ĐANG GIỮ CHỖ (${formatCountdownMMSS(ord.holdSecondsLeft)})`
                        : ord.status === "EXPIRED_CANCELLED"
                        ? "🔄 HẾT HẠN 10P · ĐÃ HOÀN KHO REDIS"
                        : ord.status === "AUTO_REFUNDED"
                        ? "ĐÃ HOÀN TIỀN"
                        : "ĐÃ THANH TOÁN"}
                    </span>
                  </div>
                  <h3 className="mt-1 break-words font-display text-base font-bold text-fg">
                    {ord.title}
                  </h3>
                  <p className="text-xs text-muted">
                    {ord.subtitle} · Khóa kho Redis: {ord.redisLatencyMs}ms · Idempotency chặn lặp:{" "}
                    {ord.duplicateAttemptsBlocked} lần
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <div className="text-xs text-muted">Tổng cộng</div>
                  <div className="font-display text-lg font-black text-offer">
                    {formatVND(ord.totalAmount)}
                  </div>
                </div>

                <Link
                  href={`/checkout/${ord.id}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black transition",
                    ord.status === "PENDING_PAYMENT"
                      ? "bg-primary text-white shadow-sm"
                      : "border border-line bg-elevated text-fg hover:border-line-strong"
                  )}
                >
                  {ord.status === "PENDING_PAYMENT" ? (
                    <>
                      <Clock className="size-3.5" />
                      Thanh Toán Ngay
                    </>
                  ) : (
                    <>
                      <Zap className="size-3.5 text-accent" />
                      Chi Tiết Đơn
                    </>
                  )}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
