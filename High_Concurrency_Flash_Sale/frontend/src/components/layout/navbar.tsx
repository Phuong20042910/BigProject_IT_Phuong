"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  Flame,
  Gauge,
  LogIn,
  MoonStar,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
  Ticket,
  Timer,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import { PROFILE_ROUTES } from "@/features/auth/demo-auth";
import { useFlash } from "@/context/flash-context";
import { demoOnly } from "@/lib/backend-api";
import { cn, formatCountdownMMSS, formatNumber } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const {
    themeMode,
    toggleThemeMode,
    telemetry,
    liveFeed,
    orders,
    user,
    simulationMode,
  } = useFlash();

  const customerOrders = user ? orders.filter((order) => order.customerId === user.id) : [];
  const pendingHold = customerOrders.find((order) => order.status === "PENDING_PAYMENT");
  const paidTicketsCount = customerOrders.filter((order) => order.status === "PAID").length;
  const isAdminRoute = pathname.startsWith("/admin");
  const isCheckinRoute = pathname.startsWith("/checkin");
  const showTechTelemetry = demoOnly && isAdminRoute && user?.role === "ORGANIZER_ADMIN";

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let frame = 0;

    function syncKeyboard() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        const inputFocused = field?.matches("input:not([readonly]):not([type=checkbox]):not([type=radio]):not([type=range]), textarea:not([readonly]), [contenteditable=true]");
        const keyboardVisible = Boolean(inputFocused && viewport && viewport.scale <= 1.05 && window.innerHeight - viewport.height > 120);
        root.classList.toggle("keyboard-visible", keyboardVisible);
      });
    }

    viewport.addEventListener("resize", syncKeyboard);
    window.addEventListener("resize", syncKeyboard);
    document.addEventListener("focusin", syncKeyboard);
    document.addEventListener("focusout", syncKeyboard);
    syncKeyboard();

    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", syncKeyboard);
      window.removeEventListener("resize", syncKeyboard);
      document.removeEventListener("focusin", syncKeyboard);
      document.removeEventListener("focusout", syncKeyboard);
      root.classList.remove("keyboard-visible");
    };
  }, []);

  const navItems = [
    { href: "/", label: "Trang chủ", icon: Sparkles },
    { href: "/events", label: "Sự kiện", icon: Ticket, hot: true },
    { href: "/flash-sale", label: "Ưu đãi", icon: Flame, badge: demoOnly ? "-70%" : undefined },
    { href: "/vouchers", label: "Voucher", icon: BadgeCheck },
    ...(demoOnly ? [{ href: "/waiting-room", label: "Phòng chờ", icon: Users }] : []),
    {
      href: demoOnly ? "/my-tickets" : "/booking#tickets",
      label: "Ví vé",
      icon: Timer,
      count: demoOnly ? customerOrders.length : undefined,
    },
    {
      href: demoOnly ? "/gate-scanner" : "/booking#check-in",
      label: demoOnly ? "Soát vé QR" : "Soát vé",
      icon: QrCode,
    },
  ];

  return (
    <header className="app-header sticky top-0 z-40 w-full bg-surface">
      {/* Top Vibrant Live Social-Proof & High-Concurrency Telemetry Marquee */}
      {showTechTelemetry && (
        <div className="relative overflow-hidden border-b border-white/15 on-dark bg-slate-900 text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-xs font-medium">
            <div className="flex shrink-0 items-center gap-2 rounded-full bg-black/30 px-2.5 py-0.5 backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="animate-radar absolute inline-flex h-full w-full rounded-full bg-emerald-300" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              {showTechTelemetry ? (
                <>
                  <span className="font-mono font-bold tracking-tight">
                    {formatNumber(telemetry.currentRps)} RPS
                  </span>
                  <span className="hidden text-white/75 sm:inline">
                    · Redis Lua {telemetry.redisLuaAvgMs}ms · P99 {telemetry.p99LatencyMs}ms
                  </span>
                </>
              ) : (
                <span className="font-semibold tracking-tight">
                  Phát hành vé chính thức
                </span>
              )}
          </div>

          {/* Infinite Scrolling Live Feed */}
          <div className="relative min-w-0 flex-1 overflow-hidden">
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
                  <span className="font-mono text-[11px] text-warning">
                    ({item.latencyMs}ms)
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {showTechTelemetry ? (
              telemetry.circuitBreakerState === "OPEN" ? (
                <span className="rounded-full bg-red-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-danger ring-1 ring-red-300/50">
                  🚨 DB CIRCUIT: OPEN
                </span>
              ) : telemetry.featureDegradationActive ? (
                <span className="rounded-full bg-amber-950/80 px-2.5 py-0.5 font-mono text-[11px] font-bold text-warning ring-1 ring-amber-300/50">
                  ⚡ DEGRADATION ON (CPU {telemetry.cpuPercent}%)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 font-mono text-[11px]">
                  <ShieldCheck className="size-3.5 text-success" />
                  Zero Overselling: 100%
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium">
                <ShieldCheck className="size-3.5 text-success" />
                Vé chính hãng · Hỗ trợ VAT
              </span>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Active 10-Minute Order Hold Sticky Alert Ribbon */}
      {pendingHold && !pathname.startsWith("/checkout") && (
        <div className="border-b border-amber-400/30 bg-sale/8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 font-mono text-xs font-black text-slate-950">
                ⏳ {formatCountdownMMSS(pendingHold.holdSecondsLeft)}
              </span>
              <span>
                Đang giữ chỗ <strong>{pendingHold.title}</strong> ({pendingHold.subtitle}) — Hoàn tất thanh toán trước khi hết thời gian giữ chỗ.
              </span>
            </div>
            <Link
              href={`/checkout/${pendingHold.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-sale px-3.5 py-1 text-xs font-bold text-white shadow-sm hover:brightness-110"
            >
              Thanh toán ngay →
            </Link>
          </div>
        </div>
      )}

      {/* Main Glassmorphic Navigation Bar */}
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-4">
          {/* Brand Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white sm:size-10">
              <Zap className="size-5 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-base font-bold tracking-tight text-fg sm:text-xl">
                  FlashStage
                </span>
              </div>
            </div>
          </Link>

          {/* Storefront Navigation Links */}
          <nav className="hidden items-center gap-1 xl:flex">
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
                    "relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors",
                    active
                      ? "bg-accent/10 text-accent ring-1 ring-accent/25"
                      : "text-muted hover:bg-elevated/70 hover:text-fg"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4",
                      active ? "text-accent" : item.hot ? "text-warning" : ""
                    )}
                  />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded-full bg-sale px-1.5 py-0.2 text-[10px] font-black text-white">
                      {item.badge}
                    </span>
                  )}
                  {item.count !== undefined && item.count > 0 && (
                    <span className="rounded-full bg-violet-500/25 px-1.5 py-0.2 font-mono text-[11px] font-bold text-accent ring-1 ring-violet-400/30">
                      {paidTicketsCount > 0 ? `${item.count}` : item.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Theme Mode + Account + Role Portal */}
          <div className="flex items-center gap-2">
            {demoOnly && simulationMode && (
              <Link href="/demo-personas" className="rounded-lg border border-line px-2 py-2 text-xs font-bold">
                eKYC demo
              </Link>
            )}

            <button
              onClick={toggleThemeMode}
              title="Đổi giao diện sáng / tối"
              aria-label="Đổi giao diện sáng hoặc tối"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg transition hover:bg-elevated"
            >
              {themeMode === "dark" ? (
                <>
                  <Sun className="size-4 text-warning" />
                </>
              ) : (
                <>
                  <MoonStar className="size-4 text-violet-600" />
                </>
              )}
            </button>

            <Link
              href={user ? PROFILE_ROUTES[user.role] : "/login"}
              aria-label={user ? "Hồ sơ tài khoản" : "Đăng nhập"}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-fg transition hover:bg-elevated"
            >
              {user ? (
                <>
                  <UserCheck className="size-4 text-success" />
                  <span className="hidden max-w-[110px] truncate sm:inline">{user.fullName}</span>
                </>
              ) : (
                <>
                  <LogIn className="size-4 text-accent" />
                  <span className="hidden min-[400px]:inline">Đăng nhập</span>
                </>
              )}
            </Link>

            {!user && (
              <Link href="/register" className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-primary px-3 text-xs font-bold text-white">
                Đăng ký
              </Link>
            )}

            {(user?.role === "GATEKEEPER" || user?.role === "ORGANIZER_ADMIN") && (
              <Link
                href="/checkin"
                aria-label="Soát vé"
                className={cn(
                  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition md:px-3",
                  isCheckinRoute
                    ? "bg-emerald-500 text-slate-950"
                    : "border border-emerald-400/40 bg-emerald-500/15 text-success hover:bg-emerald-500/25"
                )}
              >
                <QrCode className="size-4" />
                <span className="hidden md:inline">Soát vé</span>
              </Link>
            )}

            {(user?.role === "ORGANIZER_ADMIN" || isAdminRoute || simulationMode) && (
              <Link
                href={isAdminRoute ? "/" : "/admin"}
                aria-label={isAdminRoute ? "Về trang khách" : "Quản trị"}
                className={cn(
                  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition shadow-md md:px-3.5",
                  isAdminRoute
                    ? "bg-sale text-white"
                    : "bg-gradient-to-r from-cyan-500/20 via-violet-500/20 to-fuchsia-500/20 text-fg ring-1 ring-cyan-400/40 hover:ring-cyan-400"
                )}
              >
                {isAdminRoute ? (
                  <>
                    <Ticket className="size-4" />
                    <span className="hidden md:inline">Về trang khách</span>
                  </>
                ) : (
                  <>
                    <Gauge className="size-4 text-accent" />
                    <span className="hidden md:inline">Quản trị</span>
                    <Activity className="hidden size-3.5 text-success md:block" />
                  </>
                )}
              </Link>
            )}
          </div>
        </div>

      </div>

      <nav
        aria-label="Điều hướng trên điện thoại"
        className="mobile-bottom-nav fixed inset-x-0 bottom-0 grid border-t border-line bg-surface xl:hidden"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 px-0.5 py-1 text-center text-[11px] leading-tight font-semibold",
                active ? "bg-accent/8 text-accent" : "text-muted"
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
