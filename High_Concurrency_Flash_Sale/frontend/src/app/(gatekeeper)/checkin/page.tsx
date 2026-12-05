"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  QrCode,
  ScanLine,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { OrderRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const GATES = ["GATE VIP A1", "GATE B2 - FANZONE", "GATE C1 - STANDARD"];

export default function GatekeeperCheckinPage() {
  const { orders, checkInTicket } = useFlash();
  const [gate, setGate] = useState(GATES[0]);
  const [ticketCode, setTicketCode] = useState("");
  const [lastResult, setLastResult] = useState<{
    ok: boolean;
    message: string;
    order?: OrderRecord;
  } | null>(null);

  const paidTickets = orders.filter(
    (o) => o.status === "PAID" && o.itemType === "CONCERT_TICKET"
  );
  const checkedInCount = paidTickets.filter((o) => o.ticketStatus === "CHECKED_IN").length;

  const handleScan = (codeToScan: string) => {
    if (!codeToScan.trim()) return;
    const res = checkInTicket(codeToScan, gate);
    setLastResult(res);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/8 px-3 py-1 text-xs font-bold text-success ring-1 ring-emerald-500/30">
            <ShieldCheck className="size-3.5" />
            GATEKEEPER PORTAL · SOÁT VÉ TẠI CỔNG
          </span>
          <h1 className="mt-2 font-display text-3xl font-black text-fg">
            Check-in tại cổng
          </h1>
          <p className="text-sm text-muted">
            Xác thực mã vé điện tử theo thời gian thực. Mỗi vé chỉ được phép qua cổng 1 lần duy nhất.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs">
          <div>
            <div className="text-muted">Đã check-in</div>
            <div className="font-mono text-lg font-black text-success">
              {checkedInCount} / {paidTickets.length}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Scanner Box */}
        <section id="quet-ve" aria-label="Quét vé" className="min-w-0 scroll-mt-28 space-y-5 rounded-3xl border border-line bg-surface p-4 sm:p-6 lg:col-span-7">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted">
              Cổng đang trực
            </label>
            <div className="flex flex-wrap gap-2">
              {GATES.map((g) => (
                <button
                  key={g}
                  onClick={() => setGate(g)}
                  className={cn(
                    "min-h-11 rounded-xl border px-3 py-2 text-xs font-bold transition",
                    gate === g
                      ? "border-success bg-success/8 text-success"
                      : "border-line bg-elevated/40 text-muted hover:text-fg"
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleScan(ticketCode);
            }}
            className="space-y-3"
          >
            <label htmlFor="checkin-code" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Nhập hoặc quét mã đơn / mã vé
            </label>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative min-w-0">
                <QrCode className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                <input
                  id="checkin-code"
                  type="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  value={ticketCode}
                  onChange={(e) => setTicketCode(e.target.value)}
                  placeholder="Ví dụ: ORD-2026-9901"
                  className="w-full rounded-xl border border-line bg-elevated/50 py-3 pr-3 pl-10 font-mono text-sm text-fg outline-none focus:border-success"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-black text-slate-950 hover:brightness-110"
              >
                <ScanLine className="size-4" />
                Quét Vé
              </button>
            </div>
          </form>

          {lastResult && (
            <div
              className={cn(
                "rounded-2xl border p-4 text-sm space-y-1.5",
                lastResult.ok
                  ? "border-success/50 bg-success/8 text-success"
                  : "border-danger/50 bg-danger/8 text-danger"
              )}
            >
              <div className="flex items-center gap-2 font-bold">
                {lastResult.ok ? (
                  <CheckCircle2 className="size-5 text-success" />
                ) : (
                  <AlertTriangle className="size-5 text-danger" />
                )}
                <span>{lastResult.message}</span>
              </div>
              {lastResult.order && (
                <div className="text-xs opacity-90 pl-7">
                  Sự kiện: <strong>{lastResult.order.title}</strong> · {lastResult.order.subtitle}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Quick Pick Paid Tickets */}
        <div id="danh-sach-ve" className="min-w-0 scroll-mt-28 space-y-4 rounded-3xl border border-line bg-surface p-4 sm:p-6 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-fg flex items-center gap-2">
            <Ticket className="size-4 text-warning" />
            Danh sách vé đã phát hành (Click để quét thử)
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {paidTickets.map((tk) => (
              <button
                key={tk.id}
                onClick={() => {
                  setTicketCode(tk.id);
                  handleScan(tk.id);
                }}
                className="w-full rounded-2xl border border-line bg-elevated/40 p-3 text-left transition hover:border-success/50"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-fg">{tk.id}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                      tk.ticketStatus === "CHECKED_IN"
                        ? "bg-warning/8 text-warning"
                        : tk.ticketStatus === "TRANSFERRED"
                        ? "bg-slate-500/20 text-slate-300"
                        : "bg-success/8 text-success"
                    )}
                  >
                    {tk.ticketStatus || "UNUSED"}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-fg truncate">{tk.title}</div>
                <div className="text-[11px] text-muted">
                  {tk.subtitle} · SL: {tk.quantity}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
