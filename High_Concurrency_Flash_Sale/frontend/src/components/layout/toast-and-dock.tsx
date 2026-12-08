"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Flame,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatNumber } from "@/lib/utils";

export function ToastStack() {
  const { toasts, dismissToast } = useFlash();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-viewport fixed bottom-[calc(var(--mobile-nav-height)+env(safe-area-inset-bottom,0px)+1rem)] z-50 flex max-w-sm xl:bottom-20 flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl transition-all",
            t.tone === "success" &&
              "border-emerald-400/40 on-dark bg-emerald-950/90 text-emerald-50",
            t.tone === "warning" &&
              "border-amber-400/45 on-dark bg-amber-950/90 text-amber-50",
            t.tone === "danger" && "border-rose-400/50 on-dark bg-rose-950/90 text-rose-50",
            t.tone === "info" && "border-cyan-400/40 on-dark bg-slate-900/95 text-cyan-50"
          )}
        >
          <div className="mt-0.5 shrink-0">
            {t.tone === "success" && <CheckCircle2 className="size-5 text-success" />}
            {t.tone === "warning" && <AlertTriangle className="size-5 text-warning" />}
            {t.tone === "danger" && <ShieldAlert className="size-5 text-danger" />}
            {t.tone === "info" && <Sparkles className="size-5 text-accent" />}
          </div>
          <div className="flex-1 text-xs leading-relaxed">
            <p className="font-bold text-sm">{t.title}</p>
            <p className="mt-0.5 opacity-90">{t.description}</p>
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="rounded-lg p-1 opacity-70 hover:bg-white/10 hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function LiveChaosControlBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const {
    simulationMode,
    telemetry,
    setTrafficMode,
    toggleFeatureDegradation,
    setCircuitBreakerState,
    prewarmRedisStock,
  } = useFlash();

  if (!simulationMode && !pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(var(--mobile-nav-height)+env(safe-area-inset-bottom,0px)+0.75rem)] z-40 max-w-md xl:bottom-4">
      {open ? (
        <div className="rounded-2xl border border-line-strong bg-surface/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-2xl">
          <div className="mb-3 flex items-center justify-between gap-4 border-b border-line pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-white">
                <Sliders className="size-4" />
              </span>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-fg">
                  Bộ Mô Phỏng Kịch Bản Bảo Vệ Đồ Án
                </h4>
                <p className="text-[11px] text-muted">
                  Test trực tiếp Chịu tải, Hạ tải & Cầu chì DB ngay trên UI
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg border border-line p-1 text-muted hover:text-fg"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {/* Traffic Level Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>1. Mức lưu lượng truy cập (Traffic RPS)</span>
                <span className="font-mono text-accent">
                  {formatNumber(telemetry.currentRps)} req/s
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "NORMAL", label: "Ổn định (7k)" },
                    { id: "PEAK_FLASH_OPEN", label: "Giờ Vàng (13k)" },
                    { id: "EXTREME_OVERLOAD", label: "Quá tải (16k+)" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setTrafficMode(m.id)}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 font-semibold transition",
                      telemetry.trafficMode === m.id
                        ? "border-[#ff3b5c] bg-gradient-to-r from-[#ff3b5c]/25 to-[#ff7a00]/25 text-fg"
                        : "border-line bg-elevated/50 text-muted hover:text-fg"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Graceful Degradation Toggle (Section 5.7) */}
            <div className="flex items-center justify-between rounded-xl border border-line bg-elevated/40 px-3 py-2">
              <div className="flex items-center gap-2">
                <Cpu className="size-4 text-warning" />
                <div>
                  <div className="font-semibold text-fg">
                    Cắt tỉa tính năng phụ (Graceful Degradation)
                  </div>
                  <div className="text-[11px] text-muted">
                    Tự tắt Reviews & Gợi ý khi CPU &ge; 90%
                  </div>
                </div>
              </div>
              <button
                onClick={() => toggleFeatureDegradation()}
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-[11px] font-bold transition",
                  telemetry.featureDegradationActive
                    ? "bg-amber-400 text-slate-950"
                    : "bg-card text-muted ring-1 ring-line"
                )}
              >
                {telemetry.featureDegradationActive ? "ACTIVE" : "OFF"}
              </button>
            </div>

            {/* Circuit Breaker State (Section 5.7) */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                <Database className="size-3.5 text-danger" />
                <span>Cầu chì bảo vệ PostgreSQL (Circuit Breaker)</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["CLOSED", "HALF_OPEN", "OPEN"] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setCircuitBreakerState(st)}
                    className={cn(
                      "rounded-lg border px-2 py-1.5 font-mono text-[11px] font-bold transition",
                      telemetry.circuitBreakerState === st
                        ? st === "OPEN"
                          ? "border-rose-500 bg-rose-500/25 text-danger"
                          : st === "HALF_OPEN"
                          ? "border-amber-500 bg-amber-500/25 text-warning"
                          : "border-emerald-500 bg-emerald-500/25 text-success"
                        : "border-line bg-elevated/40 text-muted"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                onClick={prewarmRedisStock}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 font-semibold text-success hover:bg-emerald-500/25"
              >
                <RefreshCw className="size-3.5" />
                Pre-warm Tồn Kho Redis
              </button>
              <Link
                href="/admin/stress-test"
                onClick={() => setOpen(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 font-bold text-white"
              >
                <Flame className="size-3.5" />
                Chạy k6 20k VU
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full border border-line-strong bg-surface/90 px-4 py-2.5 text-xs font-bold text-fg shadow-xl shadow-black/40 backdrop-blur-xl transition hover:scale-[1.02]"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-primary text-white">
            <Zap className="size-3.5" />
          </span>
          <span>Mô phỏng Chịu tải ({formatNumber(telemetry.currentRps)} RPS)</span>
          <Activity className="size-3.5 text-success" />
          <ChevronUp className="size-3.5 text-muted group-hover:text-fg" />
        </button>
      )}
    </div>
  );
}

export function Footer() {
  const { simulationMode, toggleSimulationMode } = useFlash();

  return (
    <footer className="mt-20 border-t border-line bg-bg-secondary/80">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
                <Zap className="size-5 fill-white" />
              </div>
              <span className="bg-gradient-to-r from-[#ff3b5c] via-[#ff8a00] to-[#a855f7] bg-clip-text font-display text-xl font-black text-transparent">
                FlashStage Media & Ticketing
              </span>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
              Nền tảng phát hành vé sự kiện âm nhạc, chương trình truyền hình & chiến dịch Flash Sale
              quy mô doanh nghiệp. Bảo vệ định danh chống đầu cơ vé, xuất hóa đơn VAT và kiểm soát
              check-in thời gian thực.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-semibold text-success">
                ✓ Vé Chính Hãng 100%
              </span>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-semibold text-accent">
                ✓ QR Động Chống Phe Vé
              </span>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-semibold text-warning">
                ✓ Xuất Hóa Đơn VAT
              </span>
              <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 font-semibold text-accent">
                ✓ Hoàn Tiền Tự Động
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-fg">
              Dành Cho Khán Giả
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/events" className="hover:text-fg">
                  Sự kiện & Concert nổi bật
                </Link>
              </li>
              <li>
                <Link href="/flash-sale" className="hover:text-fg">
                  Ưu đãi Flash Sale giờ vàng
                </Link>
              </li>
              <li>
                <Link href="/my-tickets" className="hover:text-fg">
                  Ví Vé Điện Tử & Đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-fg">
                  Tài khoản & Xác thực OTP
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-fg">
              Vận Hành Doanh Nghiệp
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/checkin" className="hover:text-fg">
                  Cổng Soát Vé (Gatekeeper)
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-fg">
                  Trung tâm Điều hành (Admin)
                </Link>
              </li>
              <li>
                <Link href="/admin/campaigns" className="hover:text-fg">
                  Quản lý Chiến dịch & Pool vé
                </Link>
              </li>
              <li>
                <Link href="/admin/reconciliation" className="hover:text-fg">
                  Đối soát Tài chính & Hoàn tiền
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-subtle">
          <span>© 2026 FlashStage Media Corporation. All rights reserved.</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleSimulationMode()}
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition",
                simulationMode
                  ? "border-amber-400/50 bg-amber-500/15 text-warning"
                  : "border-line bg-elevated/40 text-muted hover:text-fg"
              )}
            >
              {simulationMode ? "QA Simulation: ON" : "QA Simulation: OFF"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
