"use client";

import { qaAvailable } from "@/lib/environment";
import { demoOnly } from "@/lib/backend-api";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ChevronDown, ClipboardList, DoorOpen, Gauge, LayoutDashboard, LogOut, QrCode, Scale, ShieldCheck, Tag, Ticket, UserRound, Wallet } from "lucide-react";
import { CUSTOMER_DASHBOARD, PROFILE_ROUTES, canOpenDashboard } from "@/features/auth/demo-auth";
import { useFlash } from "@/context/flash-context";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

const DASHBOARDS = {
  CUSTOMER: {
    title: "Tài khoản khách hàng",
    icon: Wallet,
    items: [
      { href: CUSTOMER_DASHBOARD, label: "Tổng quan", icon: LayoutDashboard },
      { href: "/my-tickets", label: "Vé của tôi", icon: Ticket },
      { href: "/my-tickets/orders", label: "Đơn hàng", icon: ClipboardList },
      { href: "/events", label: "Tìm sự kiện", icon: Tag },
    ],
  },
  ORGANIZER_ADMIN: {
    title: "Quản trị sự kiện",
    icon: LayoutDashboard,
    items: [
      ...(demoOnly ? [{ href: "/admin", label: "Tổng quan vận hành", icon: Activity }] : []),
      { href: "/admin/campaigns", label: demoOnly ? "Chiến dịch và voucher" : "Quản lý voucher", icon: Tag },
      demoOnly
        ? { href: "/admin/campaigns/new", label: "Tạo chiến dịch", icon: Tag }
        : { href: "/admin/events", label: "Quản lý sự kiện", icon: Tag },
      ...(demoOnly ? [
        { href: "/admin/webhooks", label: "Webhook", icon: Activity },
        { href: "/admin/reconciliation", label: "Đối soát giao dịch", icon: Scale },
      ] : []),
      ...(qaAvailable ? [{ href: "/admin/stress-test", label: "Kiểm thử tải", icon: Gauge }] : []),
    ],
  },
  GATEKEEPER: {
    title: "Soát vé tại cổng",
    icon: ShieldCheck,
    items: demoOnly ? [
      { href: "/checkin#quet-ve", label: "Quét vé", icon: QrCode },
      { href: "/gate-scanner", label: "Máy quét vé", icon: QrCode },
      { href: "/checkin#danh-sach-ve", label: "Danh sách vé", icon: DoorOpen },
    ] : [{ href: "/booking#check-in", label: "Soát vé", icon: QrCode }],
  },
} satisfies Record<UserRole, { title: string; icon: typeof Wallet; items: { href: string; label: string; icon: typeof Wallet }[] }>;

export function RoleDashboard({ role, children }: { role: UserRole; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logoutUser } = useFlash();
  const menuId = useId();
  const [expanded, setExpanded] = useState(false);
  const [hash, setHash] = useState("");
  const dashboard = DASHBOARDS[role];
  const DashboardIcon = dashboard.icon;
  const items = [...dashboard.items, { href: PROFILE_ROUTES[role], label: "Hồ sơ", icon: UserRound }];

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    if ((pathname === "/my-tickets" || pathname === "/my-tickets/orders") && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  if (!user || !canOpenDashboard(user.role, role)) {
    return (
      <section className="mx-auto my-8 max-w-lg space-y-3 rounded-2xl border border-line bg-surface p-5">
        <h1 className="text-xl font-bold text-fg">{dashboard.title}</h1>
        <p className="text-sm text-muted">{user ? "Tài khoản hiện tại không có quyền mở khu vực này." : "Đăng nhập để mở khu vực này."}</p>
        <Link href={user ? PROFILE_ROUTES[user.role] : "/login?next=" + encodeURIComponent(pathname)} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white">
          {user ? "Về hồ sơ của tôi" : "Đăng nhập"}
        </Link>
      </section>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[92rem] items-start gap-4 px-4 py-5 sm:gap-6 sm:py-7 xl:grid-cols-[14rem_minmax(0,1fr)] 2xl:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="min-w-0 rounded-2xl border border-line bg-surface shadow-sm xl:sticky xl:top-32">
        <div className="hidden items-center gap-2.5 px-4 py-4 xl:flex">
          <DashboardIcon aria-hidden="true" className="size-5 shrink-0 text-accent" />
          <span className="text-sm font-bold leading-tight text-fg">{dashboard.title}</span>
        </div>

        <button
          type="button"
          aria-controls={menuId}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-12 w-full items-center gap-2.5 px-4 py-3 text-left text-sm font-bold text-fg xl:hidden"
        >
          <DashboardIcon aria-hidden="true" className="size-5 shrink-0 text-accent" />
          <span className="flex-1">{dashboard.title}</span>
          <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 motion-safe:transition-transform", expanded && "rotate-180")} />
        </button>

        <nav id={menuId} aria-label={dashboard.title} className={cn("space-y-1 border-t border-line px-2 py-2 xl:block", expanded ? "block" : "hidden")}>
          {items.map(({ href, label, icon: Icon }) => {
            const [page, section] = href.split("#");
            const active = pathname === page && (!section || hash === "#" + section || (!hash && items.find((item) => item.href.startsWith(page + "#"))?.href === href));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? section ? "location" : "page" : undefined}
                onClick={() => {
                  setExpanded(false);
                  setHash(section ? "#" + section : "");
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold motion-safe:transition-colors",
                  active ? "bg-accent/10 text-accent" : "text-muted hover:bg-elevated hover:text-fg"
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
          {user && (
            <div className="mt-2 border-t border-line pt-2">
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  logoutUser();
                  router.replace("/");
                }}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-danger hover:bg-danger/8"
              >
                <LogOut aria-hidden="true" className="size-4 shrink-0" /> Đăng xuất
              </button>
            </div>
          )}
        </nav>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
