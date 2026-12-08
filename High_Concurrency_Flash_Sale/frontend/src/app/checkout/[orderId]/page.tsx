"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FastForward,
  KeyRound,
  QrCode,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { PaymentMethod } from "@/lib/types";
import { cn, formatCountdownMMSS, formatVND } from "@/lib/utils";

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  name: string;
  desc: string;
  badge: string;
  color: string;
}[] = [
  {
    id: "VNPAY_QR",
    name: "Cổng VNPay QR (Khuyên dùng)",
    desc: "Quét mã QR ngân hàng, Webhook IPN xác nhận tự động trong 1.2 giây",
    badge: "MIỄN PHÍ GD",
    color: "from-blue-500 to-cyan-500",
  },
  {
    id: "MOMO_WALLET",
    name: "Ví Điện Tử MoMo Siêu Tốc",
    desc: "Xác thực sinh trắc học, đối soát tức thì chống rớt đơn",
    badge: "HOÀN 20K",
    color: "from-pink-500 to-rose-500",
  },
  {
    id: "ZALOPAY",
    name: "ZaloPay QR Đa Năng",
    desc: "Liên kết 40 ngân hàng nội địa NAPAS 24/7",
    badge: "NHANH",
    color: "from-emerald-500 to-teal-500",
  },
  {
    id: "VISA_CARD",
    name: "Thẻ Quốc Tế Visa / Mastercard / JCB",
    desc: "Bảo mật 3D-Secure 2.0 chống gian lận thẻ",
    badge: "GLOBAL",
    color: "from-violet-500 to-indigo-500",
  },
];

export default function CheckoutOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const {
    orders,
    vouchers,
    claimedVouchers,
    applyVoucherToOrder,
    completePayment,
    simulateDuplicatePaymentSpam,
    forceExpireOrderHold,
    pushToast,
  } = useFlash();

  const [method, setMethod] = useState<PaymentMethod>("VNPAY_QR");
  const order = orders.find((o) => o.id === orderId) || orders[0];

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-black text-fg">
          Chưa có đơn hàng nào đang giữ chỗ
        </h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-5 py-3 text-sm font-bold text-white"
        >
          Quay về Trang chủ Săn Vé
        </Link>
      </div>
    );
  }

  const isPending = order.status === "PENDING_PAYMENT";
  const isPaid = order.status === "PAID";
  const isExpired = order.status === "EXPIRED_CANCELLED";
  const urgent = isPending && order.holdSecondsLeft < 120;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Top 10-Minute Order Hold Banner (Section 5.2 & 5.4) */}
      {isPending && (
        <div
          className={cn(
            "rounded-3xl border p-5 sm:p-6 shadow-xl transition-all",
            urgent
              ? "border-rose-400 bg-gradient-to-r from-rose-600/25 via-orange-600/20 to-amber-500/20"
              : "border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-violet-500/15"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff2e55] to-[#ffb800] font-mono text-white shadow-lg">
                <Clock className="size-4" />
                <span className="text-lg font-black">
                  {formatCountdownMMSS(order.holdSecondsLeft)}
                </span>
              </div>
              <div>
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  ORDER HOLD TIMEOUT · 600 GIÂY TRÊN RABBITMQ DELAYED QUEUE
                </span>
                <h1 className="mt-1 font-display text-xl font-black text-fg sm:text-2xl">
                  Suất Của Bạn Đang Được Khóa Độc Quyền Trong 10 Phút!
                </h1>
                <p className="text-xs text-muted sm:text-sm">
                  Nếu quá 10:00 chưa thanh toán, Worker sẽ tự chuyển đơn sang{" "}
                  <code>EXPIRED_CANCELLED</code> và cộng trả <code>+{order.quantity}</code> suất về
                  kho Redis cho người tiếp theo.
                </p>
              </div>
            </div>

            <button
              onClick={() => forceExpireOrderHold(order.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
              title="Dùng để chứng minh Luồng 5.4: Tự động hủy đơn & hoàn kho Redis khi hết 10 phút"
            >
              <FastForward className="size-4" />
              ⏩ Tua Nhanh Hết 10 Phút (Test Hoàn Kho)
            </button>
          </div>
        </div>
      )}

      {/* EXPIRED & STOCK ROLLED BACK BANNER */}
      {isExpired && (
        <div className="rounded-3xl border border-rose-500/50 bg-rose-950/40 p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
            <RefreshCcw className="size-8" />
          </div>
          <span className="rounded-full bg-rose-500/20 px-3 py-1 font-mono text-xs font-bold text-rose-300">
            STATUS = EXPIRED_CANCELLED · REDIS STOCK ROLLBACK (+{order.quantity}) COMPLETED
          </span>
          <h2 className="font-display text-2xl font-black text-fg">
            Đơn Hàng Đã Hết Thời Gian Giữ Chỗ 10 Phút
          </h2>
          <p className="mx-auto max-w-xl text-sm text-muted">
            Đúng theo <strong>Luồng 5.4</strong>: RabbitMQ Delayed Exchange đã kích hoạt Consumer
            thu hồi đơn chưa thanh toán, thực thi <code>INCR stock_key</code> hoàn trả{" "}
            <strong>+{order.quantity}</strong> suất về RAM Redis và xóa <code>user_id</code> khỏi
            Set để giải phóng Quota mua vé cho bạn!
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-6 py-3 text-sm font-black text-white"
          >
            Săn Lại Ngay (Quota Đã Được Giải Phóng) →
          </Link>
        </div>
      )}

      {/* PAID SUCCESS BANNER */}
      {isPaid && (
        <div className="rounded-3xl border border-emerald-400/45 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  WEBHOOK IPN VERIFIED · ORDER STATUS = PAID
                </span>
                <h2 className="font-display text-2xl font-black text-fg">
                  🎉 Thanh Toán Hoàn Tất & Đã Phát Hành E-Ticket!
                </h2>
                <p className="text-xs text-muted sm:text-sm">
                   Thanh toán lúc: {order.paidAt} · Đã chặn{" "}
                  <strong className="text-amber-300">{order.duplicateAttemptsBlocked}</strong> lần
                  gửi trùng Idempotency-Key.
                </p>
              </div>
            </div>
            <Link
              href="/my-tickets"
              className="btn-shimmer inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3.5 text-sm font-black text-slate-950 shadow-xl"
            >
              <Ticket className="size-5" />
              Mở Ví Xem Vé Hologram QR Động
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Main 2-Column Payment & Idempotency Verification Workspace */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 7 Columns: Payment Gateway Selection & Idempotency Lab */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-line bg-surface/90 p-6 space-y-5">
            <h2 className="font-display text-lg font-black text-fg">
              1. Chọn Cổng Thanh Toán Trực Tuyến (Webhook IPN)
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setMethod(opt.id)}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-all",
                      active
                        ? "border-[#ff3b5c] bg-gradient-to-br from-[#ff3b5c]/15 to-violet-500/10 ring-1 ring-[#ff3b5c]/50"
                        : "border-line bg-elevated/40 hover:border-line-strong"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex rounded-lg bg-gradient-to-r px-2 py-0.5 text-[10px] font-black text-white",
                          opt.color
                        )}
                      >
                        {opt.badge}
                      </span>
                      {opt.id === "VISA_CARD" ? (
                        <CreditCard className="size-4 text-muted" />
                      ) : (
                        <Smartphone className="size-4 text-muted" />
                      )}
                    </div>
                    <div className="mt-2 font-display text-sm font-bold text-fg">
                      {opt.name}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Simulated QR Scan Box */}
            {!isExpired && (
              <div className="grid items-center gap-5 rounded-2xl border border-line bg-elevated/50 p-5 sm:grid-cols-12">
                <div className="mx-auto flex size-36 flex-col items-center justify-center rounded-2xl bg-white p-3 text-slate-950 shadow-lg sm:col-span-4">
                  <QrCode className="size-24 stroke-[1.75]" />
                  <span className="mt-1 font-mono text-[10px] font-bold">
                    {method}
                  </span>
                </div>
                <div className="space-y-3 sm:col-span-8">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Quét mã QR hoặc bấm xác nhận giả lập IPN Callback
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    Trong môi trường thực tế, cổng VNPay/MoMo sẽ bắn{" "}
                    <strong>Webhook IPN</strong> có chữ ký HMAC-SHA512 về Server để chốt trạng thái{" "}
                    <code>PAID</code>.
                  </p>
                  <button
                    onClick={() => completePayment(order.id, method)}
                    className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] py-3.5 font-display text-sm font-black text-white shadow-lg"
                  >
                    <ShieldCheck className="size-5" />
                    {isPaid
                      ? "Thử Gửi Lại Request Thanh Toán (Kiểm Tra Idempotency)"
                      : `Xác Nhận Thanh Toán ${formatVND(order.totalAmount)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* IDEMPOTENCY KEY TECHNICAL PROOF BOX (Section 3.2) */}
          <div className="rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/10 via-violet-500/10 to-transparent p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                  <KeyRound className="size-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-black text-fg">
                    Chứng Minh Kỹ Thuật Idempotency-Key (Chống Trừ Tiền 2 Lần)
                  </h3>
                  <p className="text-xs text-muted">
                    Mục 3.2: Lưu UUID vào Redis với TTL 5 phút — Bấm nút nhiều lần chỉ tính tiền đúng 1 lần!
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-card/80 px-3.5 py-2.5 font-mono text-xs">
              <span className="truncate text-amber-300">
                Idempotency-Key: {order.idempotencyKey}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(order.idempotencyKey);
                  pushToast({
                    title: "Đã sao chép Idempotency-Key",
                    description: order.idempotencyKey,
                    tone: "info",
                  });
                }}
                className="shrink-0 rounded-lg bg-elevated px-2.5 py-1 text-[11px] text-fg hover:bg-line"
              >
                <Copy className="size-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-muted">
                Số request trùng lặp đã bị Redis chặn:{" "}
                <strong className="font-mono text-sm text-emerald-400">
                  {order.duplicateAttemptsBlocked} lần
                </strong>
              </div>
              {!isExpired && (
                <button
                  onClick={() => simulateDuplicatePaymentSpam(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                >
                  <Sparkles className="size-4" />
                  🔥 Bấm Lặp Liên Tiếp 5 Lần (Test Chống Trừ Tiền Đôi)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Order Summary Receipt */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-3xl border border-line-strong bg-surface/95 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="font-mono text-xs font-bold text-muted">{order.id}</span>
              <span
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-xs font-bold",
                  isPaid
                    ? "bg-emerald-500/20 text-emerald-300"
                    : isExpired
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-amber-500/20 text-amber-300"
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
                        className="rounded-md bg-violet-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-violet-300"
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
                <span className="font-mono font-bold text-emerald-400">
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
                <span className="font-semibold text-emerald-400">Miễn phí (0đ)</span>
              </div>
              {order.discountAmount && order.discountAmount > 0 ? (
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Voucher ({order.appliedVoucherCode}):</span>
                  <span>-{formatVND(order.discountAmount)}</span>
                </div>
              ) : null}

              {/* Quick Voucher Selector */}
              {isPending && (
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                    <span>🎁 Áp Voucher Giờ Vàng Đã Săn</span>
                    <Link href="/vouchers" className="underline hover:text-white">
                      Săn thêm mã
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {vouchers
                      .filter((v) => claimedVouchers.includes(v.code))
                      .map((v) => (
                        <button
                          key={v.code}
                          onClick={() => applyVoucherToOrder(order.id, v.code)}
                          className={cn(
                            "rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition",
                            order.appliedVoucherCode === v.code
                              ? "bg-emerald-400 text-slate-950"
                              : "bg-card text-fg ring-1 ring-line hover:ring-amber-400"
                          )}
                        >
                          {v.code}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="font-display text-sm font-bold text-fg">Tổng thanh toán:</span>
                <span className="font-display text-2xl font-black text-[#ff3b5c]">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
            </div>

            {urgent && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 p-3 text-xs font-semibold text-rose-300">
                <AlertTriangle className="size-4 shrink-0" />
                Sắp hết hạn giữ chỗ! Vui lòng xác nhận thanh toán ngay để tránh mất vé.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
