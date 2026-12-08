"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  Flame,
  Gauge,
  Gift,
  MoonStar,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sun,
  Ticket,
  Timer,
  Users,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatCountdownMMSS, formatNumber } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const {
    themeMode,
    toggleThemeMode,
    currentUser,
    telemetry,
    liveFeed,
    orders,
    claimedVouchers,
  } = useFlash();

  const pendingHold = orders.find((o) => o.status === "PENDING_PAYMENT");
  const isAdminRoute = pathname.startsWith("/admin");

  const navItems = [
    { href: "/", label: "Khám Phá", icon: Sparkles },
    { href: "/events", label: "Concert", icon: Ticket, hot: true },
    { href: "/flash-sale", label: "Flash Sale", icon: Flame, badge: "-70%" },
    {
      href: "/vouchers",
      label: "Săn Voucher",
      icon: Gift,
      count: claimedVouchers.length,
    },
    { href: "/waiting-room", label: "Phòng Chờ", icon: Users },
    {
      href: "/my-tickets",
      label: "Ví Vé",
      icon: Timer,
      count: orders.length,
    },
    {
      href: "/gate-scanner",
      label: "Soát Vé QR",
      icon: ScanLine,
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top Vibrant Live Social-Proof & High-Concurrency Telemetry Marquee */}
      <div className="relative overflow-hidden border-b border-white/15 bg-gradient-to-r from-[#ff2e55] via-[#9333ea] to-[#06b6d4] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-xs font-medium">
          <div className="flex shrink-0 items-center gap-2 rounded-full bg-black/30 px-2.5 py-0.5 backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="animate-radar absolute inline-flex h-full w-full rounded-full bg-emerald-300" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            <span className="font-mono font-bold tracking-tight">
              {formatNumber(telemetry.currentRps)} RPS
            </span>
            <span className="hidden text-white/75 sm:inline">
              · Redis Lua {telemetry.redisLuaAvgMs}ms · P99 {telemetry.p99LatencyMs}ms
            </span>
          </div>

          {/* Infinite Scrolling Live Feed */}
          <div className="relative flex-1 overflow-hidden">
            <div className="animate-marquee flex items-center gap-8 whitespace-nowrap">
              {[...liveFeed, ...liveFeed].map((item, idx) => (
                <span
                  key={`${item.id}-${idx}`}
                  className="inline-flex items-center gap-1.5 text-white/95"
                >
                  <span>
                    {item.type === "TICKET"
                      ? "🎫"
                      : item.type === "DEAL"
                      ? "🔥"
                      : item.type === "ROLLBACK"
                      ? "🔄"
                      : "🛡️"}
                  </span>
                  <strong className="font-semibold">{item.userMasked}</strong>
                  <span className="text-white/85">{item.action}</span>
                  <span className="rounded bg-white/20 px-1.5 py-0.2 font-semibold">
                    {item.itemName}
                  </span>
                  <span className="font-mono text-[11px] text-amber-200">
                    ({item.latencyMs}ms)
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {telemetry.circuitBreakerState === "OPEN" ? (
              <span className="rounded-full bg-red-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-red-200 ring-1 ring-red-300/50">
                🚨 DB CIRCUIT: OPEN
              </span>
            ) : telemetry.featureDegradationActive ? (
              <span className="rounded-full bg-amber-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/50">
                ⚡ DEGRADATION ON (CPU {telemetry.cpuPercent}%)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 font-mono text-[11px]">
                <ShieldCheck className="size-3.5 text-emerald-300" />
                Zero Overselling: 100%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Active 10-Minute Order Hold Sticky Alert Ribbon */}
      {pendingHold && !pathname.startsWith("/checkout") && (
        <div className="border-b border-amber-400/30 bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-violet-500/20 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 font-mono text-xs font-black text-slate-950">
                ⏳ {formatCountdownMMSS(pendingHold.holdSecondsLeft)}
              </span>
              <span>
                Đang giữ chỗ <strong>{pendingHold.title}</strong> ({pendingHold.subtitle}) — Hoàn tất trước khi hệ thống tự hoàn kho Redis!
              </span>
            </div>
            <Link
              href={`/checkout/${pendingHold.id}`}
              className="btn-shimmer inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff3b5c] to-[#ff7a00] px-3.5 py-1 text-xs font-bold text-white shadow-lg shadow-rose-500/30 hover:brightness-110"
            >
              Thanh toán ngay →
            </Link>
          </div>
        </div>
      )}

      {/* Main Glassmorphic Navigation Bar */}
      <div className="border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3">
          {/* Brand Logo */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff2e55] via-[#ff7a00] to-[#8b5cf6] text-white shadow-lg shadow-rose-500/30 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Zap className="size-5 fill-white" />
              <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950">
                5
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="bg-gradient-to-r from-[#ff3b5c] via-[#ff8a00] to-[#a855f7] bg-clip-text font-display text-xl font-black tracking-tight text-transparent">
                  FlashStage
                </span>
                <span className="hidden rounded-md bg-gradient-to-r from-rose-500/20 to-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-400 ring-1 ring-rose-500/30 sm:inline">
                  15K RPS
                </span>
              </div>
              <p className="hidden text-[11px] text-muted xl:block">
                Săn Vé Concert & Siêu Flash Sale
              </p>
            </div>
          </Link>

          {/* Storefront Navigation Links */}
          <nav className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-all",
                    active
                      ? "bg-gradient-to-r from-[#ff3b5c]/20 via-[#ff7a00]/15 to-[#8b5cf6]/20 text-fg ring-1 ring-[#ff3b5c]/40 shadow-sm"
                      : "text-muted hover:bg-elevated/70 hover:text-fg"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-3.5",
                      active ? "text-[#ff3b5c]" : item.hot ? "text-amber-400" : ""
                    )}
                  />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded-full bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-1.5 py-0.2 text-[9px] font-black text-white">
                      {item.badge}
                    </span>
                  )}
                  {item.count !== undefined && item.count > 0 && (
                    <span className="rounded-full bg-violet-500/25 px-1.5 py-0.2 font-mono text-[10px] font-bold text-violet-300 ring-1 ring-violet-400/30">
                      {item.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: User eKYC Pill + Theme + Admin Switcher */}
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition",
                currentUser.phoneVerified
                  ? "border-emerald-400/35 bg-emerald-500/10 text-fg hover:border-emerald-400"
                  : "border-amber-400/45 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
              )}
              title="Đổi vai trò hoặc xác thực SĐT eKYC"
            >
              {currentUser.phoneVerified ? (
                <BadgeCheck className="size-4 text-emerald-400" />
              ) : (
                <AlertCircle className="size-4 text-amber-400" />
              )}
              <span className="hidden max-w-[115px] truncate md:inline">
                {currentUser.fullName.split("—")[0]}
              </span>
            </Link>

            <button
              onClick={toggleThemeMode}
              title="Đổi giao diện Festival Neon / Daylight Mall"
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-elevated/60 p-2 text-xs font-semibold text-fg transition hover:border-line-strong"
            >
              {themeMode === "festival" ? (
                <Sun className="size-4 text-amber-400" />
              ) : (
                <MoonStar className="size-4 text-violet-600" />
              )}
            </button>

            <Link
              href={isAdminRoute ? "/" : "/admin"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition shadow-md",
                isAdminRoute
                  ? "bg-gradient-to-r from-[#ff3b5c] to-[#ff7a00] text-white shadow-rose-500/25"
                  : "bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 text-fg ring-1 ring-cyan-400/40 hover:ring-cyan-400"
              )}
            >
              {isAdminRoute ? (
                <>
                  <Ticket className="size-4" />
                  <span className="hidden sm:inline">Storefront</span>
                </>
              ) : (
                <>
                  <Gauge className="size-4 text-cyan-400" />
                  <span className="hidden sm:inline">Admin & k6</span>
                  <Activity className="size-3.5 text-emerald-400" />
                </>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile / Tablet Quick Nav Row */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-line/60 px-3 py-2 xl:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold",
                  active
                    ? "bg-[#ff3b5c]/20 text-fg ring-1 ring-[#ff3b5c]/40"
                    : "text-muted hover:text-fg"
                )}
              >
                <Icon className="size-3.5 text-[#ff3b5c]" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
