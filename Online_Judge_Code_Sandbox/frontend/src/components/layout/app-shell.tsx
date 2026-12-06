"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { useApp } from "@/context/app-context";
import { APP_ENV } from "@/lib/config/env";
import { navForRole, ROLE_HOME, ROLE_META } from "@/lib/nav";
import type { ViewRole } from "@/lib/types";
import { TENANTS } from "@/lib/mock/tenants";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/misc";

function Logo() {
  return (
    <Link href="/problems" className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent font-mono text-sm font-bold text-white shadow-lg shadow-primary/30">
        {"{}"}
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold">CodeJudge</div>
        <div className="text-[11px] text-muted">Online Judge · Sandbox</div>
      </div>
    </Link>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { role } = useApp();
  const items = navForRole(role);
  const groups = items.reduce<Record<string, typeof items>>((acc, it) => {
    (acc[it.group] ||= []).push(it);
    return acc;
  }, {});

  return (
    <nav className="flex flex-col gap-5">
      {Object.entries(groups).map(([group, list]) => (
        <div key={group}>
          <div className="mb-1.5 px-3 text-[11px] font-medium tracking-wider text-subtle uppercase">{group}</div>
          <div className="flex flex-col gap-0.5">
            {list.map((it) => {
              const active =
                pathname === it.href ||
                (it.href !== "/contests" && pathname.startsWith(it.href + "/")) ||
                (it.href === "/contests" && pathname.startsWith("/contests") && !pathname.endsWith("/scoreboard")) ||
                (it.href === "/problems" && pathname.startsWith("/problems"));
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    active ? "bg-primary/12 font-medium text-fg" : "text-muted hover:bg-elevated hover:text-fg",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-primary" : "text-subtle group-hover:text-muted")} />
                  {it.title}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function RoleSwitcher() {
  const { role, setRole } = useApp();
  const router = useRouter();
  return (
    <label className="relative flex items-center">
      <span className="sr-only">Đóng vai</span>
      <select
        value={role}
        onChange={(e) => {
          const r = e.target.value as ViewRole;
          setRole(r);
          router.push(ROLE_HOME[r]);
        }}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-primary/30 bg-primary/10 pr-8 pl-3 text-xs font-medium text-fg outline-none hover:border-primary/60"
      >
        {(Object.keys(ROLE_META) as ViewRole[]).map((r) => (
          <option key={r} value={r} className="bg-card">
            🎭 {ROLE_META[r].name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-3.5 text-muted" />
    </label>
  );
}

function TenantSwitcher() {
  const { tenant, setTenantSlug } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative hidden md:block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs hover:border-line-strong"
      >
        <span className="size-2.5 rounded-sm" style={{ background: tenant.brandColor }} />
        <span className="font-mono text-muted">{tenant.slug}.codejudge.vn</span>
        <ChevronDown className="size-3.5 text-subtle" />
      </button>
      {open && (
        <div className="absolute top-11 left-0 z-50 w-72 animate-fade-in rounded-xl border border-line-strong bg-elevated p-1.5 shadow-2xl shadow-black/50">
          <div className="px-2.5 py-1.5 text-[11px] text-subtle uppercase">Mô phỏng truy cập subdomain (Tenant)</div>
          {TENANTS.map((t) => (
            <button
              key={t.slug}
              onClick={() => {
                setTenantSlug(t.slug);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-card",
                t.slug === tenant.slug && "bg-card",
              )}
            >
              <div
                className="flex size-8 items-center justify-center rounded-md text-[10px] font-bold text-white"
                style={{ background: t.brandColor }}
              >
                {t.shortName}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm">{t.name}</div>
                <div className="font-mono text-[11px] text-muted">{t.slug}.codejudge.vn</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role, userName, tenant, theme, toggleTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <SidebarNav />
        </div>
        <div className="border-t border-line p-3">
          <div className="rounded-lg border border-line bg-card p-3">
            <div className="flex items-center gap-2">
              <div
                className="flex size-7 items-center justify-center rounded-md text-[9px] font-bold text-white"
                style={{ background: tenant.brandColor }}
              >
                {tenant.shortName}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">{tenant.name}</div>
                <div className="text-[11px] text-muted">Gói {tenant.plan}</div>
              </div>
            </div>
            <div className="mt-2 text-[11px] leading-relaxed text-subtle">
              Đang đóng vai: <span className="text-muted">{ROLE_META[role].name}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-fade-in flex-col border-r border-line bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button onClick={() => setMobileOpen(false)} className="text-muted">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-md md:px-6">
          <button onClick={() => setMobileOpen(true)} className="text-muted lg:hidden" aria-label="Mở menu">
            <Menu className="size-5" />
          </button>
          {APP_ENV.IS_DEMO_MODE ? (
            <TenantSwitcher />
          ) : (
            <div className="hidden items-center gap-2 text-xs text-muted md:flex">
              <span className="size-2 rounded-sm" style={{ background: tenant.brandColor }} />
              <span className="font-mono">{tenant.slug}.codejudge.vn</span>
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            {APP_ENV.IS_DEMO_MODE && <RoleSwitcher />}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-fg"
              title={theme === "dark" ? "Chuyển sang Light Portal" : "Chuyển sang Dark IDE"}
              aria-label="Chuyển đổi giao diện sáng/tối"
            >
              {theme === "dark" ? <Sun className="size-4 text-warning" /> : <Moon className="size-4 text-primary" />}
            </button>
            <button className="relative hidden size-9 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-fg sm:flex">
              <Bell className="size-4" />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-danger" />
            </button>
            <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
              <Avatar name={userName} />
              <div className="hidden leading-tight xl:block">
                <div className="text-xs font-medium">{userName}</div>
                <div className="text-[11px] text-muted">{ROLE_META[role].short}</div>
              </div>
              <Link href="/login" className="ml-1 text-subtle hover:text-fg" title="Đăng xuất">
                <LogOut className="size-4" />
              </Link>
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6 xl:p-8">{children}</main>
      </div>
    </div>
  );
}
