"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn } from "@/lib/utils";

function TicketQrSvg({ seed }: { seed: string }) {
  const cells = Array.from({ length: 121 }, (_, idx) => {
    const r = Math.floor(idx / 11);
    const c = idx % 11;
    const isFinder =
      (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
    if (isFinder) return true;
    const ch = seed.charCodeAt(idx % seed.length) || 7;
    return ((ch * (idx + 3)) % 5) < 2;
  });

  return (
    <svg viewBox="0 0 11 11" className="size-24 text-slate-950" shapeRendering="crispEdges">
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 11}
            y={Math.floor(i / 11)}
            width="1"
            height="1"
            fill="currentColor"
          />
        ) : null
      )}
    </svg>
  );
}

export default function MyTicketsWalletPage() {
  const { orders: allOrders, transferTicket, user } = useFlash();
  const [qrRotateSec, setQrRotateSec] = useState(30);
  const [qrNonce, setQrNonce] = useState(849201);
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");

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

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <Link href="/login?next=%2Fmy-tickets" className="font-bold text-accent">Đăng nhập để xem ví vé</Link>
      </div>
    );
  }

  const orders = allOrders.filter((order) => order.customerId === user.id);
  const paidConcertTickets = orders.filter(
    (o) => o.status === "PAID" && o.itemType === "CONCERT_TICKET"
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-accent ring-1 ring-fuchsia-500/30">
            <Sparkles className="size-3.5" />
            VÍ VÉ ĐIỆN TỬ
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-fg sm:text-4xl">
            Vé của tôi
          </h1>
          <p className="text-sm text-muted">
            Mã QR vé sự kiện tự động đổi token mỗi 30 giây nhằm vô hiệu hóa hoàn toàn vé chụp màn hình chợ đen.
          </p>
        </div>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-xs font-black text-white shadow-sm"
        >
          <Ticket className="size-4" />
          Săn Thêm Vé Mới
        </Link>
      </div>

      {/* SECTION 1: HOLOGRAPHIC PERFORATED CONCERT E-TICKETS */}
      <section id="ve-cua-toi" className="scroll-mt-28 space-y-5">
        <h2 className="font-display text-xl font-black text-fg">
          🎫 Vé Điện Tử Đã Phát Hành ({paidConcertTickets.length})
        </h2>

        {paidConcertTickets.length === 0 && <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">Bạn chưa có vé sự kiện đã thanh toán.</p>}
        <div className="grid gap-6 2xl:grid-cols-2">
          {paidConcertTickets.map((tk) => (
            <div
              key={tk.id}
              className="group relative overflow-hidden rounded-3xl border border-white/25 on-dark bg-slate-900 text-white shadow-2xl transition-transform duration-300 hover:-translate-y-1"
            >
              {/* Animated Rainbow Holographic Foil Overlay */}
              <div className="holo-foil pointer-events-none absolute inset-0 opacity-65" />

              <div className="relative z-10 grid md:grid-cols-12">
                {/* Left 8 cols: Event Artwork & Seat Details */}
                <div className="p-6 md:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[10px] font-black text-slate-950">
                      <CheckCircle2 className="size-3" />
                      {tk.ticketStatus === "CHECKED_IN"
                        ? "ĐÃ CHECK-IN"
                        : tk.ticketStatus === "TRANSFERRED"
                        ? "ĐÃ CHUYỂN NHƯỢNG"
                        : "VERIFIED E-TICKET"}
                    </span>
                    <span className="font-mono text-xs text-warning">{tk.id}</span>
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
                        <Calendar className="size-3.5 text-warning" />
                        {tk.eventDate || "20/12/2026 · 19:00"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-white/65">Cổng Check-in</div>
                      <div className="mt-0.5 font-bold text-accent">
                        {tk.gate || "GATE VIP A1"}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] uppercase text-white/65">Địa điểm</div>
                      <div className="mt-0.5 flex items-center gap-1 font-medium">
                        <MapPin className="size-3.5 text-danger" />
                        {tk.venue || "SVĐ Quốc Gia"}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(tk.seatCodes || ["VIP #01"]).map((sc) => (
                        <span
                          key={sc}
                          className="rounded-lg bg-white/20 px-2.5 py-1 font-mono text-xs font-black text-warning backdrop-blur-md"
                        >
                          {sc}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      {(!tk.ticketStatus || tk.ticketStatus === "UNUSED") && (
                        <button
                          onClick={() =>
                            setTransferringId(transferringId === tk.id ? null : tk.id)
                          }
                          className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                        >
                          Chuyển nhượng vé
                        </button>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                        <ShieldCheck className="size-3.5" />
                        Chống chụp màn hình
                      </span>
                    </div>
                  </div>

                  {transferringId === tk.id && (
                    <div className="rounded-2xl border border-white/20 bg-black/40 p-3 space-y-2 text-xs">
                      <div className="font-bold text-warning">
                        Chuyển nhượng vé chính chủ (Mã QR cũ sẽ bị hủy)
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="email"
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="Email người nhận"
                          className="rounded-lg border border-white/20 bg-black/40 px-2.5 py-1.5 text-white outline-none"
                        />
                        <input
                          type="text"
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          placeholder="SĐT người nhận"
                          className="rounded-lg border border-white/20 bg-black/40 px-2.5 py-1.5 text-white outline-none"
                        />
                      </div>
                      <button
                        onClick={() => {
                          if (!recipientEmail.trim()) return;
                          transferTicket(tk.id, recipientEmail, recipientPhone || "0900000000");
                          setTransferringId(null);
                          setRecipientEmail("");
                          setRecipientPhone("");
                        }}
                        className="rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-slate-950"
                      >
                        Xác nhận chuyển nhượng
                      </button>
                    </div>
                  )}
                </div>

                {/* Perforated Tear-Off Divider & Rotating QR Stub */}
                <div className="relative flex flex-col items-center justify-center border-t border-dashed border-white/35 bg-black/30 p-6 md:col-span-4 md:border-t-0 md:border-l">
                  <div className="ticket-notch-left hidden sm:block -top-3" />
                  <div className="ticket-notch-left hidden sm:block -bottom-3" />

                  <div className="rounded-2xl bg-white p-3 text-slate-950 shadow-xl">
                    <TicketQrSvg seed={`${tk.id}-${qrNonce}`} />
                  </div>

                  <div className="mt-2.5 text-center font-mono">
                    <div className="text-xs font-black tracking-widest text-warning">
                      {qrNonce}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-accent">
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
    </div>
  );
}
