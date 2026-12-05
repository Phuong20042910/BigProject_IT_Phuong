"use client";

import { useState } from "react";
import Link from "next/link";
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
    <div className="fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl transition-all",
            t.tone === "success" &&
              "border-emerald-400/40 bg-emerald-950/90 text-emerald-50",
            t.tone === "warning" &&
              "border-amber-400/45 bg-amber-950/90 text-amber-50",
            t.tone === "danger" && "border-rose-400/50 bg-rose-950/90 text-rose-50",
            t.tone === "info" && "border-cyan-400/40 bg-slate-900/95 text-cyan-50"
          )}
        >
          <div className="mt-0.5 shrink-0">
            {t.tone === "success" && <CheckCircle2 className="size-5 text-emerald-400" />}
            {t.tone === "warning" && <AlertTriangle className="size-5 text-amber-400" />}
            {t.tone === "danger" && <ShieldAlert className="size-5 text-rose-400" />}
            {t.tone === "info" && <Sparkles className="size-5 text-cyan-400" />}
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
  const {
    telemetry,
    setTrafficMode,
    toggleFeatureDegradation,
    setCircuitBreakerState,
    prewarmRedisStock,
  } = useFlash();

  return (
    <div className="fixed bottom-4 left-4 z-40 max-w-md">
      {open ? (
        <div className="rounded-2xl border border-line-strong bg-surface/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-2xl">
          <div className="mb-3 flex items-center justify-between gap-4 border-b border-line pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#ff3b5c] to-[#8b5cf6] text-white">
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
                <span className="font-mono text-cyan-400">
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
                <Cpu className="size-4 text-amber-400" />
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
                <Database className="size-3.5 text-rose-400" />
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
                          ? "border-rose-500 bg-rose-500/25 text-rose-300"
                          : st === "HALF_OPEN"
                          ? "border-amber-500 bg-amber-500/25 text-amber-300"
                          : "border-emerald-500 bg-emerald-500/25 text-emerald-300"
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
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 font-semibold text-emerald-300 hover:bg-emerald-500/25"
              >
                <RefreshCw className="size-3.5" />
                Pre-warm Tồn Kho Redis
              </button>
              <Link
                href="/admin/stress-test"
                onClick={() => setOpen(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff3b5c] to-[#8b5cf6] px-3 py-2 font-bold text-white"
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
          <span className="flex size-6 items-center justify-center rounded-full bg-gradient-to-r from-[#ff3b5c] to-[#ff7a00] text-white">
            <Zap className="size-3.5" />
          </span>
          <span>Mô phỏng Chịu tải ({formatNumber(telemetry.currentRps)} RPS)</span>
          <Activity className="size-3.5 text-emerald-400" />
          <ChevronUp className="size-3.5 text-muted group-hover:text-fg" />
        </button>
      )}
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-bg-secondary/80">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff2e55] via-[#ff7a00] to-[#8b5cf6] text-white">
                <Zap className="size-5 fill-white" />
              </div>
              <span className="bg-gradient-to-r from-[#ff3b5c] via-[#ff8a00] to-[#a855f7] bg-clip-text font-display text-xl font-black text-transparent">
                FlashStage Ticketing & Super Sale
              </span>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
              Hệ thống săn vé Concert & Bán hàng Flash Sale chịu tải cao (5.000 – 15.000 RPS) ứng
              dụng Redis Lua Script nguyên tử, hàng đợi bất đồng bộ RabbitMQ, Phòng chờ ảo Leaky
              Bucket và Đối soát dòng tiền 3 bên tự động.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-400">
                ✓ Zero Overselling 100%
              </span>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-semibold text-cyan-400">
                ✓ Redis Lua Atomic 2ms
              </span>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-semibold text-amber-400">
                ✓ Idempotent Payment UUID
              </span>
              <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 font-semibold text-fuchsia-400">
                ✓ Anti-Scalping mCaptcha
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-fg">
              Trải Nghiệm Khách Hàng
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/events" className="hover:text-fg">
                  Săn vé Concert & Sơ đồ ghế 3D
                </Link>
              </li>
              <li>
                <Link href="/flash-sale" className="hover:text-fg">
                  Khung giờ vàng Siêu Flash Sale
                </Link>
              </li>
              <li>
                <Link href="/waiting-room" className="hover:text-fg">
                  Phòng chờ ảo Virtual Waiting Room
                </Link>
              </li>
              <li>
                <Link href="/my-tickets" className="hover:text-fg">
                  Ví E-Ticket Hologram & Đơn hàng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-fg">
              Kỹ Thuật Chịu Tải (SRE/Admin)
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/admin" className="hover:text-fg">
                  Realtime Architecture War Room
                </Link>
              </li>
              <li>
                <Link href="/admin/stress-test" className="hover:text-fg">
                  Benchmark k6 (20.000 VU / 10s)
                </Link>
              </li>
              <li>
                <Link href="/admin/campaigns" className="hover:text-fg">
                  Quản lý Mở bán, Anti-Bot & Cầu chì
                </Link>
              </li>
              <li>
                <Link href="/admin/reconciliation" className="hover:text-fg">
                  Đối soát 3 bên & Auto-Refund 3 phút
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-subtle">
          <span>© 2026 FlashStage — Đề tài 05: High-Concurrency Flash Sale & Ticketing Engine.</span>
          <span className="font-mono">
            Nginx Token Bucket · Redis 7 Lua · RabbitMQ Delayed · PostgreSQL 16 ACID
          </span>
        </div>
      </div>
    </footer>
  );
}
