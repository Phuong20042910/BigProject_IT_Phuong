"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CameraOff,
  CheckCircle2,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { GateScanLog } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function StadiumGateScannerPage() {
  const { orders, gateLogs, scanTicketAtGate } = useFlash();
  const paidTickets = orders.filter(
    (o) => o.status === "PAID" && o.itemType === "CONCERT_TICKET"
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    paidTickets[0]?.id || ""
  );
  const [lastVerdict, setLastVerdict] = useState<GateScanLog | null>(
    gateLogs[0] || null
  );
  const [scanningAnim, setScanningAnim] = useState(false);

  const triggerScan = (
    mode: "VALID_OWN" | "EXPIRED_SCREENSHOT" | "DUPLICATE_ENTRY" | "FORGED_HMAC"
  ) => {
    setScanningAnim(true);
    setTimeout(() => {
      const res = scanTicketAtGate(mode, selectedOrderId || undefined);
      setLastVerdict(res);
      setScanningAnim(false);
    }, 380);
  };

  const admittedCount = gateLogs.filter((g) => g.verdict === "VALID_ADMITTED").length;
  const blockedCount = gateLogs.length - admittedCount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="rounded-3xl border border-cyan-400/35 bg-gradient-to-r from-[#0d1936] via-[#1c1040] to-[#0f2930] p-6 sm:p-8 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
              <ScanLine className="size-3.5" />
              STADIUM TURNSTILE TERMINAL · TOTP 30s DYNAMIC QR VERIFIER
            </span>
            <h1 className="font-display text-3xl font-black sm:text-4xl">
              Cổng Soát Vé Điện Tử & Chống Vé Chụp Màn Hình Chợ Đen
            </h1>
            <p className="text-sm text-white/85">
              Xác thực chữ ký số <code>HMAC-SHA256 + TOTP 30s</code> trực tiếp trên Redis ở độ trễ{" "}
              <strong>0.4ms</strong>. Vô hiệu hóa 100% hành vi bán 1 ảnh chụp màn hình QR cho nhiều người!
            </p>
          </div>

          <div className="flex gap-3">
            <div className="rounded-2xl bg-emerald-500/20 px-4 py-3 text-center ring-1 ring-emerald-400/40">
              <div className="font-display text-2xl font-black text-emerald-300">
                {admittedCount}
              </div>
              <div className="text-[11px] font-bold text-emerald-100">Qua Cổng Hợp Lệ</div>
            </div>
            <div className="rounded-2xl bg-rose-500/20 px-4 py-3 text-center ring-1 ring-rose-400/40">
              <div className="font-display text-2xl font-black text-rose-300">
                {blockedCount}
              </div>
              <div className="text-[11px] font-bold text-rose-100">Bị Chặn Gian Lận</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Scanner Terminal + Live Verdict Screen */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 6 Cols: Laser Viewfinder & Test Trigger Buttons */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-3xl border border-line-strong bg-[#0c071d] p-6 text-white shadow-2xl space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-cyan-300">
                CAMERA LASER SCANNER · CỔNG FAST-TRACK A1
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="size-2 rounded-full bg-emerald-400 animate-ping" />
                ONLINE (0.4ms)
              </span>
            </div>

            {/* Laser Viewfinder Box */}
            <div className="relative mx-auto flex h-64 max-w-sm flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-cyan-400/45 bg-gradient-to-b from-cyan-500/10 via-violet-500/10 to-black/60">
              {/* Corner Brackets */}
              <span className="absolute top-3 left-3 size-7 border-t-4 border-l-4 border-cyan-400 rounded-tl-lg" />
              <span className="absolute top-3 right-3 size-7 border-t-4 border-r-4 border-cyan-400 rounded-tr-lg" />
              <span className="absolute bottom-3 left-3 size-7 border-b-4 border-l-4 border-cyan-400 rounded-bl-lg" />
              <span className="absolute bottom-3 right-3 size-7 border-b-4 border-r-4 border-cyan-400 rounded-br-lg" />

              <div
                className={cn(
                  "rounded-2xl bg-white p-4 text-slate-950 shadow-2xl transition-transform duration-300",
                  scanningAnim && "scale-90 opacity-60"
                )}
              >
                <QrCode className="size-28" />
              </div>
              <div className="mt-3 font-mono text-xs text-cyan-200">
                {scanningAnim ? "ĐANG ĐỐI CHIẾU REDIS TOTP..." : "ĐƯA MÃ E-TICKET VÀO KHUNG NGẮM"}
              </div>
            </div>

            {/* Select Real Ticket From User Wallet */}
            {paidTickets.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-purple-200">
                  Chọn vé thật trong Ví của bạn để quét thử qua cổng:
                </label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-amber-300"
                >
                  {paidTickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} — {t.title} ({t.checkedInAt ? `Đã quét lúc ${t.checkedInAt}` : "Chưa check-in"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 4 Simulation Trigger Buttons */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                disabled={scanningAnim}
                onClick={() => triggerScan("VALID_OWN")}
                className="btn-shimmer flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 p-3.5 text-xs font-black text-slate-950 shadow-lg"
              >
                <Ticket className="size-4" />
                1. Quét Vé Thật Hợp Lệ
              </button>

              <button
                disabled={scanningAnim}
                onClick={() => triggerScan("EXPIRED_SCREENSHOT")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 p-3.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
              >
                <CameraOff className="size-4" />
                2. Quét Ảnh Chụp Màn Hình (Quá 30s)
              </button>

              <button
                disabled={scanningAnim}
                onClick={() => triggerScan("DUPLICATE_ENTRY")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/20 p-3.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
              >
                <AlertTriangle className="size-4" />
                3. Quét Vé Đã Vào Sân Trước Đó
              </button>

              <button
                disabled={scanningAnim}
                onClick={() => triggerScan("FORGED_HMAC")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-500/20 p-3.5 text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-500/30"
              >
                <ShieldAlert className="size-4" />
                4. Quét QR Giả Mạo Chữ Ký
              </button>
            </div>
          </div>
        </div>

        {/* Right 6 Cols: Turnstile Verdict Screen & Audit Log */}
        <div className="space-y-5 lg:col-span-6">
          {lastVerdict && (
            <div
              className={cn(
                "rounded-3xl border-2 p-6 shadow-2xl space-y-4 transition-all",
                lastVerdict.verdict === "VALID_ADMITTED"
                  ? "border-emerald-400 bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-surface"
                  : lastVerdict.verdict === "ALREADY_CHECKED_IN"
                  ? "border-amber-400 bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-surface"
                  : "border-rose-500 bg-gradient-to-br from-rose-600/30 via-pink-600/15 to-surface"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black uppercase tracking-wider text-fg">
                  KẾT QUẢ KIỂM TRA BARIE TỰ ĐỘNG · {lastVerdict.scannedAt}
                </span>
                {lastVerdict.verdict === "VALID_ADMITTED" ? (
                  <CheckCircle2 className="size-8 text-emerald-400" />
                ) : (
                  <AlertOctagon className="size-8 text-rose-400" />
                )}
              </div>

              <div>
                <div
                  className={cn(
                    "font-display text-2xl font-black",
                    lastVerdict.verdict === "VALID_ADMITTED"
                      ? "text-emerald-400"
                      : lastVerdict.verdict === "ALREADY_CHECKED_IN"
                      ? "text-amber-400"
                      : "text-rose-400"
                  )}
                >
                  {lastVerdict.verdict === "VALID_ADMITTED"
                    ? "✅ MỞ CỔNG — VÉ HỢP LỆ CHÍNH CHỦ!"
                    : lastVerdict.verdict === "EXPIRED_SCREENSHOT_QR"
                    ? "📸 CHẶN — ẢNH CHỤP MÀN HÌNH QUÁ HẠN 30S!"
                    : lastVerdict.verdict === "ALREADY_CHECKED_IN"
                    ? "⚠️ CHẶN — VÉ ĐÃ CHECK-IN TRƯỚC ĐÓ!"
                    : "🚫 BÁO ĐỘNG — VÉ GIẢ MẠO CHỮ KÝ SỐ!"}
                </div>
                <p className="mt-1.5 text-sm font-medium text-fg">{lastVerdict.message}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-black/25 p-4 text-xs">
                <div>
                  <div className="text-muted">Mã vé / Đơn hàng</div>
                  <div className="font-mono font-bold text-fg">{lastVerdict.ticketCode}</div>
                </div>
                <div>
                  <div className="text-muted">Vị trí ghế ngồi</div>
                  <div className="font-mono font-bold text-amber-300">{lastVerdict.seatInfo}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-muted">Khán giả / Sự kiện</div>
                  <div className="font-bold text-fg">
                    {lastVerdict.holderName} · {lastVerdict.eventTitle}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Gate Scans History */}
          <div className="rounded-3xl border border-line bg-surface/90 p-5 space-y-3">
            <h3 className="font-display text-base font-black text-fg">
              Nhật Ký Soát Vé Thời Gian Thực Tại Cổng ({gateLogs.length})
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {gateLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-elevated/40 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-fg">{log.ticketCode}</span>
                      <span className="text-muted">· {log.scannedAt}</span>
                    </div>
                    <p className="truncate text-muted">{log.message}</p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold",
                      log.verdict === "VALID_ADMITTED"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-rose-500/20 text-rose-400"
                    )}
                  >
                    {log.verdict === "VALID_ADMITTED" ? "ADMITTED" : "BLOCKED"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
