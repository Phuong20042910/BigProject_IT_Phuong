"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatCountdownMMSS, formatVND } from "@/lib/utils";

export default function MyTicketsWalletPage() {
  const { orders } = useFlash();
  const [qrRotateSec, setQrRotateSec] = useState(30);
  const [qrNonce, setQrNonce] = useState(849201);

  // Rotate dynamic anti-scalping QR token every 30 seconds!
  useEffect(() => {
    const t = setInterval(() => {
      setQrRotateSec((prev) => {
        if (prev <= 1) {
          setQrNonce(Math.floor(100000 + Math.random() * 899999));
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const paidConcertTickets = orders.filter(
    (o) => o.status === "PAID" && o.itemType === "CONCERT_TICKET"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-fuchsia-400 ring-1 ring-fuchsia-500/30">
            <Sparkles className="size-3.5" />
            HOLOGRAM E-TICKET WALLET & LỊCH SỬ SĂN DEAL
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-fg sm:text-4xl">
            Ví Vé Điện Tử Hologram & Quản Lý Đơn Hàng
          </h1>
          <p className="text-sm text-muted">
            Mã QR vé sự kiện tự động đổi token mỗi 30 giây nhằm vô hiệu hóa hoàn toàn vé chụp màn hình chợ đen.
          </p>
        </div>
        <Link
          href="/events"
          className="btn-shimmer inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] to-[#8b5cf6] px-5 py-3 text-xs font-black text-white shadow-lg"
        >
          <Ticket className="size-4" />
          Săn Thêm Vé Mới
        </Link>
      </div>

      {/* SECTION 1: HOLOGRAPHIC PERFORATED CONCERT E-TICKETS */}
      <section className="space-y-5">
        <h2 className="font-display text-xl font-black text-fg">
          🎫 Vé Điện Tử Đã Phát Hành ({paidConcertTickets.length})
        </h2>

        <div className="grid gap-6 lg:grid-cols-2">
          {paidConcertTickets.map((tk) => (
            <div
              key={tk.id}
              className="group relative overflow-hidden rounded-3xl border border-white/25 bg-[#160d33] text-white shadow-2xl transition-transform duration-300 hover:-translate-y-1"
            >
              {/* Animated Rainbow Holographic Foil Overlay */}
              <div className="holo-foil pointer-events-none absolute inset-0 opacity-65" />

              <div className="relative z-10 grid sm:grid-cols-12">
                {/* Left 8 cols: Event Artwork & Seat Details */}
                <div className="p-6 sm:col-span-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[10px] font-black text-slate-950">
                      <CheckCircle2 className="size-3" />
                      VERIFIED E-TICKET
                    </span>
                    <span className="font-mono text-xs text-amber-200">{tk.id}</span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <img
                      src={tk.image}
                      alt={tk.title}
                      className="size-16 rounded-2xl object-cover ring-2 ring-white/40"
                    />
                    <div>
                      <h3 className="font-display text-lg font-black leading-snug">
                        {tk.title}
                      </h3>
                      <p className="text-xs text-white/85">{tk.subtitle}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-black/35 p-3.5 text-xs backdrop-blur-md">
                    <div>
                      <div className="text-[10px] uppercase text-white/65">Thời gian</div>
                      <div className="mt-0.5 flex items-center gap-1 font-bold">
                        <Calendar className="size-3.5 text-amber-300" />
                        {tk.eventDate || "20/12/2026 · 19:00"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-white/65">Cổng Check-in</div>
                      <div className="mt-0.5 font-bold text-cyan-300">
                        {tk.gate || "GATE VIP A1"}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] uppercase text-white/65">Địa điểm</div>
                      <div className="mt-0.5 flex items-center gap-1 font-medium">
                        <MapPin className="size-3.5 text-rose-400" />
                        {tk.venue || "SVĐ Quốc Gia"}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(tk.seatCodes || ["VIP #01"]).map((sc) => (
                        <span
                          key={sc}
                          className="rounded-lg bg-white/20 px-2.5 py-1 font-mono text-xs font-black text-amber-200 backdrop-blur-md"
                        >
                          {sc}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                      <ShieldCheck className="size-3.5" />
                      Chống chụp màn hình
                    </span>
                  </div>
                </div>

                {/* Perforated Tear-Off Divider & Rotating QR Stub */}
                <div className="relative flex flex-col items-center justify-center border-t border-dashed border-white/35 bg-black/30 p-6 sm:col-span-4 sm:border-t-0 sm:border-l">
                  <div className="ticket-notch-left hidden sm:block -top-3" />
                  <div className="ticket-notch-left hidden sm:block -bottom-3" />

                  <div className="rounded-2xl bg-white p-3 text-slate-950 shadow-xl">
                    <QrCode className="size-24" />
                  </div>

                  <div className="mt-2.5 text-center font-mono">
                    <div className="text-xs font-black tracking-widest text-amber-300">
                      {qrNonce}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-cyan-200">
                      <RefreshCw className="size-3 animate-spin" />
                      Đổi mã sau {qrRotateSec}s
                    </div>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-1000"
                      style={{ width: `${(qrRotateSec / 30) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: ALL ORDERS TABLE (PAID, PENDING 10M HOLD, EXPIRED ROLLBACK) */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-black text-fg">
          📦 Toàn Bộ Đơn Hàng Săn Vé & Flash Sale ({orders.length})
        </h2>

        <div className="space-y-3">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="festival-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:p-5"
            >
              <div className="flex items-center gap-4">
                <img
                  src={ord.image}
                  alt={ord.title}
                  className="size-16 rounded-xl object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-muted">{ord.id}</span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                        ord.status === "PAID" &&
                          "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30",
                        ord.status === "PENDING_PAYMENT" &&
                          "bg-amber-500/20 text-amber-400 ring-1 ring-amber-400/30",
                        ord.status === "EXPIRED_CANCELLED" &&
                          "bg-rose-500/20 text-rose-400 ring-1 ring-rose-400/30"
                      )}
                    >
                      {ord.status === "PENDING_PAYMENT"
                        ? `⏳ ĐANG GIỮ CHỖ (${formatCountdownMMSS(ord.holdSecondsLeft)})`
                        : ord.status === "EXPIRED_CANCELLED"
                        ? "🔄 HẾT HẠN 10P · ĐÃ HOÀN KHO REDIS"
                        : "✅ ĐÃ THANH TOÁN (PAID)"}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-fg">
                    {ord.title}
                  </h3>
                  <p className="text-xs text-muted">
                    {ord.subtitle} · Khóa kho Redis: {ord.redisLatencyMs}ms · Idempotency chặn lặp:{" "}
                    {ord.duplicateAttemptsBlocked} lần
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs text-muted">Tổng cộng</div>
                  <div className="font-display text-lg font-black text-[#ff3b5c]">
                    {formatVND(ord.totalAmount)}
                  </div>
                </div>

                <Link
                  href={`/checkout/${ord.id}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black transition",
                    ord.status === "PENDING_PAYMENT"
                      ? "btn-shimmer bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] text-white shadow-lg"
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
                      <Zap className="size-3.5 text-cyan-400" />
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
