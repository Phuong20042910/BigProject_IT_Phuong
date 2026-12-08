"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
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
<<<<<<< HEAD
import { quoteVoucher } from "@/features/vouchers/demo-vouchers";
import { OrderSummary } from "@/features/checkout/order-summary";
=======
import { quoteCheckoutVoucher } from "@/lib/demo-vouchers";
import { OrderSummary } from "./order-summary";
>>>>>>> origin/main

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
    goldenVouchers,
    claimedVouchers,
    user,
    simulationMode,
    completePayment,
    cancelOrderHold,
    simulateDuplicatePaymentSpam,
    forceExpireOrderHold,
    pushToast,
  } = useFlash();

  const [method, setMethod] = useState<PaymentMethod>("VNPAY_QR");
  const [attendeeName, setAttendeeName] = useState(user?.fullName || "Nguyễn Minh Anh");
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || "minhanh@media.vn");
  const [attendeePhone, setAttendeePhone] = useState(user?.phone || "0909 123 882");
  const [attendeeCccd, setAttendeeCccd] = useState("079098001412");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [needVat, setNeedVat] = useState(false);
  const [vatCompany, setVatCompany] = useState("");
  const [vatTaxCode, setVatTaxCode] = useState("");
  const [vatEmail, setVatEmail] = useState("");

  const order = orders.find((o) => o.id === orderId && o.customerId === user?.id);

  const handleApplyVoucher = (input = voucherInput) => {
    if (!order) return;
    const code = input.trim().toUpperCase();
    const quote = quoteCheckoutVoucher(code, vouchers, goldenVouchers, claimedVouchers, orders, order, Date.now());
    if ("error" in quote) {
      setAppliedVoucher(null);
      pushToast({ title: "Không áp dụng được voucher", description: quote.error, tone: "warning" });
      return;
    }
    setAppliedVoucher({ code, discount: quote.discount });
    pushToast({ title: `Đã áp dụng mã ${code}`, description: `Giảm ${formatVND(quote.discount)}.`, tone: "success" });
  };

  const handleConfirmPayment = () => {
    if (!order) return;
    completePayment(order.id, method, {
      attendee: {
        fullName: attendeeName,
        email: attendeeEmail,
        phone: attendeePhone,
        cccd: attendeeCccd,
      },
      voucherCode: appliedVoucher?.code,
      vatInfo: needVat
        ? { companyName: vatCompany, taxCode: vatTaxCode, email: vatEmail }
        : undefined,
    });
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <Link className="font-bold text-accent" href={`/login?next=${encodeURIComponent(`/checkout/${orderId}`)}`}>
          Đăng nhập để xem đơn hàng
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-black text-fg">
          Chưa có đơn hàng nào đang giữ chỗ
        </h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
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
              ? "border-danger/40 bg-danger/8"
              : "border-warning/35 bg-warning/8"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary font-mono text-white shadow-sm">
                <Clock className="size-4" />
                <span className="text-lg font-black">
                  {formatCountdownMMSS(order.holdSecondsLeft)}
                </span>
              </div>
              <div>
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-warning">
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-danger hover:bg-rose-500/25"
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
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-rose-500/20 text-danger">
            <RefreshCcw className="size-8" />
          </div>
          <span className="rounded-full bg-rose-500/20 px-3 py-1 font-mono text-xs font-bold text-danger">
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
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-black text-white"
          >
            Săn Lại Ngay (Quota Đã Được Giải Phóng) →
          </Link>
        </div>
      )}

      {/* PAID SUCCESS BANNER */}
      {isPaid && (
        <div className="rounded-3xl border border-success/30 bg-success/8 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <span className="font-mono text-xs font-bold text-success">
                  WEBHOOK IPN VERIFIED · ORDER STATUS = PAID
                </span>
                <h2 className="font-display text-2xl font-black text-fg">
                  🎉 Thanh Toán Hoàn Tất & Đã Phát Hành E-Ticket!
                </h2>
                <p className="text-xs text-muted sm:text-sm">
                   Thanh toán lúc: {order.paidAt} · Đã chặn{" "}
                  <strong className="text-warning">{order.duplicateAttemptsBlocked}</strong> lần
                  gửi trùng Idempotency-Key.
                </p>
              </div>
            </div>
            <Link
              href="/my-tickets"
              className="btn-shimmer inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-black text-white shadow-sm"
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
        <div className="min-w-0 space-y-6 lg:col-span-7">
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

            {/* Enterprise Attendee Info, Voucher & VAT */}
            {isPending && (
              <div className="space-y-4 rounded-2xl border border-line bg-elevated/40 p-5">
                <h3 className="font-display text-sm font-bold text-fg">
                  2. Thông Tin Định Danh Người Tham Dự & Hóa Đơn VAT
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <input
                    type="text"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="Họ tên trên vé"
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-fg outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={attendeePhone}
                    onChange={(e) => setAttendeePhone(e.target.value)}
                    placeholder="Số điện thoại"
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-fg outline-none focus:border-accent"
                  />
                  <input
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="Email nhận E-Ticket"
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-fg outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={attendeeCccd}
                    onChange={(e) => setAttendeeCccd(e.target.value)}
                    placeholder="Số CCCD / Hộ chiếu (chống phe vé)"
                    className="rounded-xl border border-line bg-surface px-3 py-2 font-mono text-fg outline-none focus:border-accent"
                  />
                </div>

                {/* Voucher */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Mã ưu đãi"
                    value={voucherInput}
                    onChange={(e) => { setVoucherInput(e.target.value); setAppliedVoucher(null); }}
                    placeholder="Nhập mã ưu đãi (VD: MEDIA50K, VIP100K)"
                    className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-fg focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyVoucher()}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold motion-safe:transition-colors motion-safe:duration-200",
                      appliedVoucher ? "border-success/30 bg-success/8 text-success" : "border-line bg-surface text-accent hover:bg-accent/8"
                    )}
                  >
                    {appliedVoucher && <CheckCircle2 aria-hidden="true" className="voucher-feedback size-4" />}
                    {appliedVoucher ? "Đã áp dụng" : "Áp dụng"}
                  </button>
                </div>

                {/* VAT Toggle */}
                <label className="flex items-center gap-2 text-xs font-semibold text-fg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needVat}
                    onChange={(e) => setNeedVat(e.target.checked)}
                    className="rounded border-line accent-[#ff3b5c]"
                  />
                  Xuất hóa đơn VAT cho Doanh nghiệp / Đối tác
                </label>

                {needVat && (
                  <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
                    <input
                      type="text"
                      value={vatCompany}
                      onChange={(e) => setVatCompany(e.target.value)}
                      placeholder="Tên công ty"
                      className="rounded-xl border border-line bg-surface px-3 py-2 text-fg outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={vatTaxCode}
                      onChange={(e) => setVatTaxCode(e.target.value)}
                      placeholder="Mã số thuế"
                      className="rounded-xl border border-line bg-surface px-3 py-2 font-mono text-fg outline-none focus:border-accent"
                    />
                    <input
                      type="email"
                      value={vatEmail}
                      onChange={(e) => setVatEmail(e.target.value)}
                      placeholder="Email nhận hóa đơn"
                      className="rounded-xl border border-line bg-surface px-3 py-2 text-fg outline-none focus:border-accent"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Simulated QR Scan Box */}
            {!isExpired && (
              <div className="grid items-center gap-5 rounded-2xl border border-line bg-elevated/50 p-3 sm:grid-cols-12 sm:p-5">
                <div className="mx-auto flex size-36 flex-col items-center justify-center rounded-2xl bg-white p-3 text-slate-950 shadow-lg sm:col-span-4">
                  <QrCode className="size-24 stroke-[1.75]" />
                  <span className="mt-1 font-mono text-[10px] font-bold">
                    {method}
                  </span>
                </div>
                <div className="space-y-3 sm:col-span-8">
                  <div className="text-xs font-bold uppercase tracking-wider text-accent">
                    Thanh toán trực tuyến an toàn ({formatVND(Math.max(0, order.totalAmount - (appliedVoucher?.discount || 0)))})
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    Quét mã QR hoặc xác nhận thanh toán qua cổng{" "}
                    <strong>{method}</strong>. Vé điện tử sẽ được phát hành ngay lập tức vào Ví vé của bạn.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleConfirmPayment}
                      className="motion-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm sm:w-auto"
                    >
                      <CheckCircle2 className="size-4" />
                      {isPaid ? "Thanh toán lại (Idempotent)" : "Xác Nhận Thanh Toán"}
                    </button>

                    {isPending && (
                      <button
                        type="button"
                        onClick={() => cancelOrderHold(order.id)}
                        className="rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-muted hover:border-rose-400 hover:text-danger"
                      >
                        Hủy giữ chỗ
                      </button>
                    )}

                    {simulationMode && (
                      <button
                        onClick={() => simulateDuplicatePaymentSpam(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-accent hover:bg-cyan-500/25"
                      >
                        <RefreshCcw className="size-3.5" />
                        QA: Bấm Lặp 5 Lần
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* IDEMPOTENCY KEY TECHNICAL PROOF BOX (Section 3.2) */}
          <div className="rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/10 via-violet-500/10 to-transparent p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/20 text-accent">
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
              <span className="truncate text-warning">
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
                <strong className="font-mono text-sm text-success">
                  {order.duplicateAttemptsBlocked} lần
                </strong>
              </div>
              {!isExpired && (
                <button
                  onClick={() => simulateDuplicatePaymentSpam(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-2.5 text-xs font-bold text-accent hover:bg-cyan-500/30"
                >
                  <Sparkles className="size-4" />
                  🔥 Bấm Lặp Liên Tiếp 5 Lần (Test Chống Trừ Tiền Đôi)
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <OrderSummary order={order} isPaid={isPaid} isExpired={isExpired} urgent={urgent} discount={isPaid ? 0 : appliedVoucher?.discount ?? 0} />
          {!isPaid && !isExpired && claimedVouchers.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface p-4">
              <h2 className="mb-2 text-sm font-bold">Voucher giờ vàng đã nhận</h2>
              {claimedVouchers.map((code) => (
                <button key={code} type="button" className="mr-2 rounded-lg border border-line px-3 py-2 text-sm" onClick={() => {
                  setVoucherInput(code);
                  handleApplyVoucher(code);
                }}>
                  {code}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
