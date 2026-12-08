"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  Code2,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "@/context/app-context";
import { navForRole, ROLE_HOME, ROLE_META } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ADMIN_PREFIXES = ["/setter", "/review", "/proctor", "/plagiarism", "/candidates", "/tenant", "/platform"];

function isPathActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/contests") return pathname.startsWith("/contests") && !pathname.endsWith("/scoreboard");
  if (href === "/problems") return pathname.startsWith("/problems");
  if (href !== "/" && pathname.startsWith(href + "/")) return true;
  return false;
}

function BrandLogo({ isAdminArea }: { isAdminArea: boolean }) {
  return (
    <Link href="/problems" className="flex shrink-0 items-center gap-2">
      <Code2 className="size-6 stroke-[2.2] text-primary" />
      <span className="text-[19px] font-bold tracking-tight text-fg">codespace</span>
      {isAdminArea && (
        <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted uppercase">
          ADMIN
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    role, roles, setRole, userName, user, tenant, memberships,
    switchTenant, logout, isLoading, isAuthenticated, theme, toggleTheme,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [authActionError, setAuthActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
  }, [isAuthenticated, isLoading, router]);

  const allItems = navForRole(role);
  const isAdminArea = ADMIN_PREFIXES.some((p) => pathname.startsWith(p));
  const isIdePage = /^\/problems\/[^/]+$/.test(pathname);

  const primaryItems = allItems.filter((it) => it.group === "Học tập & Thi đấu");
  const staffItems = allItems.filter((it) => it.group !== "Học tập & Thi đấu");
  const topNavItems = primaryItems.length > 0 ? primaryItems : staffItems.slice(0, 5);
  const overflowStaffItems = primaryItems.length > 0 ? staffItems : staffItems.slice(5);

  const closeAllMenus = () => {
    setAdminMenuOpen(false);
    setTenantOpen(false);
    setUserMenuOpen(false);
  };

  if (isLoading || !isAuthenticated) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Đang kiểm tra phiên đăng nhập…</div>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      {/* Top Navigation Bar — codespace Figma style */}
      <header className="sticky top-0 z-40 h-16 border-b border-line bg-card/95 backdrop-blur-md">
        <div
          className={cn(
            "mx-auto flex h-full items-center justify-between gap-4 px-4 md:px-6",
            isIdePage ? "max-w-[1600px]" : "max-w-[1320px]",
          )}
        >
          {/* Left: Brand + Horizontal Nav Links */}
          <div className="flex h-full items-center gap-7">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="text-muted hover:text-fg lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="size-5" />
            </button>

            <BrandLogo isAdminArea={isAdminArea} />

            <nav className="hidden h-full items-center gap-1 lg:flex">
              {topNavItems.map((it) => {
                const active = isPathActive(pathname, it.href);
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    onClick={closeAllMenus}
                    className={cn(
                      "relative flex h-full items-center px-3.5 text-sm transition-colors",
                      active ? "font-semibold text-primary" : "font-medium text-muted hover:text-fg",
                    )}
                  >
                    {it.title === "Lịch sử nộp bài" ? "Bài nộp" : it.title}
                    {active && (
                      <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-primary" />
                    )}
                  </Link>
                );
              })}

              {overflowStaffItems.length > 0 && (
                <div className="relative flex h-full items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen((o) => !o);
                      setTenantOpen(false);
                      setUserMenuOpen(false);
                    }}
                    className={cn(
                      "relative flex h-full cursor-pointer items-center gap-1 px-3.5 text-sm transition-colors",
                      isAdminArea ? "font-semibold text-primary" : "font-medium text-muted hover:text-fg",
                    )}
                  >
                    Quản trị &amp; Sandbox
                    <ChevronDown className="size-3.5 opacity-70" />
                    {isAdminArea && (
                      <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-t-full bg-primary" />
                    )}
                  </button>

                  {adminMenuOpen && (
                    <div className="absolute top-[60px] left-0 z-50 w-60 animate-fade-in rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/8">
                      {overflowStaffItems.map((it) => {
                        const Icon = it.icon;
                        const active = isPathActive(pathname, it.href);
                        return (
                          <Link
                            key={it.href}
                            href={it.href}
                            onClick={closeAllMenus}
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                              active
                                ? "bg-primary/10 font-semibold text-primary"
                                : "text-muted hover:bg-surface hover:text-fg",
                            )}
                          >
                            <Icon className="size-4 shrink-0" />
                            <span>{it.title}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </nav>
          </div>

          {/* Right: Tenant/Plan Pill, Theme, Bell, User/Role Menu */}
          <div className="flex items-center gap-2">
            {/* Tenant / Plan Pill */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  if (memberships.length < 2) return;
                  setTenantOpen((o) => !o);
                  setAdminMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-muted transition-colors",
                  memberships.length > 1 && "cursor-pointer hover:bg-elevated hover:text-fg",
                )}
              >
                <span className="size-2 rounded-full bg-primary" />
                <span>
                  Gói {tenant.plan} · {tenant.shortName}
                </span>
              </button>

              {tenantOpen && (
                <div className="absolute top-10 right-0 z-50 w-72 animate-fade-in rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/8">
                  <div className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-subtle uppercase">
                    Chuyển tổ chức (Tenant)
                  </div>
                  {memberships.map((membership) => (
                    <button
                      key={membership.tenantId}
                      type="button"
                      onClick={() => {
                        setTenantOpen(false);
                        setAuthActionError(null);
                        void switchTenant(membership.tenantSlug).then((nextRole) => {
                          router.replace(ROLE_HOME[nextRole]);
                        }).catch((error: unknown) => {
                          setAuthActionError(error instanceof Error ? error.message : "Không chuyển được tổ chức.");
                          setTenantOpen(true);
                        });
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface",
                        membership.tenantSlug === tenant.slug && "bg-primary/8",
                      )}
                    >
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white"
                        style={{ background: membership.brandColor || tenant.brandColor }}
                      >
                        {(membership.tenantShortName || membership.tenantName).slice(0, 4)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-fg">{membership.tenantName}</div>
                        <div className="font-mono text-[11px] text-muted">{membership.tenantSlug}.codespace.vn</div>
                      </div>
                    </button>
                  ))}
                  {authActionError && <p className="px-3 py-2 text-xs text-danger">{authActionError}</p>}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface hover:text-fg"
              title={theme === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
              aria-label="Chuyển đổi giao diện sáng/tối"
            >
              {theme === "dark" ? <Sun className="size-4 text-warning" /> : <Moon className="size-4" />}
            </button>

            {/* Notifications */}
            <button
              type="button"
              className="relative hidden size-9 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface hover:text-fg sm:flex"
              aria-label="Thông báo"
            >
              <Bell className="size-4" />
              <span className="absolute top-2 right-2.5 size-1.5 rounded-full bg-primary" />
            </button>

            {/* Authenticated user menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setAdminMenuOpen(false);
                  setTenantOpen(false);
                }}
                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface"
              >
                <span className="max-w-[130px] truncate">{userName}</span>
                <ChevronDown className="size-3.5 text-muted" />
              </button>

              {userMenuOpen && (
                <div className="absolute top-11 right-0 z-50 w-64 animate-fade-in rounded-2xl border border-line bg-card p-2 shadow-xl shadow-black/10">
                  <div className="border-b border-line px-2.5 pb-2">
                    <div className="text-xs font-semibold text-fg">{userName}</div>
                    <div className="text-[11px] text-muted">{user?.email}</div>
                    <div className="text-[11px] text-muted">
                      Vai trò hiện tại: <span className="font-medium text-primary">{ROLE_META[role].short}</span>
                    </div>
                  </div>

                  {roles.length > 1 && (
                    <div className="py-1.5">
                      <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-subtle uppercase">
                        Vai trò được cấp
                      </div>
                      {roles.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setRole(r);
                            setUserMenuOpen(false);
                            router.push(ROLE_HOME[r]);
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors",
                            role === r
                              ? "bg-primary/10 font-semibold text-primary"
                              : "text-muted hover:bg-surface hover:text-fg",
                          )}
                        >
                          <span>{ROLE_META[r].name}</span>
                          {role === r && <span className="size-1.5 rounded-full bg-primary" />}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-line pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeAllMenus();
                        void logout().catch(() => undefined).finally(() => router.replace("/login"));
                      }}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger/8"
                    >
                      <LogOut className="size-3.5" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-fade-in flex-col border-r border-line bg-card">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <BrandLogo isAdminArea={isAdminArea} />
              <button type="button" onClick={() => setMobileOpen(false)} className="text-muted">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <div className="space-y-1">
                {allItems.map((it) => {
                  const Icon = it.icon;
                  const active = isPathActive(pathname, it.href);
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors",
                        active
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-muted hover:bg-surface hover:text-fg",
                      )}
                    >
                      <Icon className="size-4" />
                      {it.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <main
        className={cn(
          "mx-auto w-full min-w-0 flex-1",
          isIdePage
            ? "max-w-[1600px] px-4 py-4 md:px-6"
            : "max-w-[1320px] px-4 py-6 md:px-6 md:py-8",
        )}
      >
        {children}
      </main>

      {/* Subtle Sandbox Security Footer (matches Figma) */}
      {!isIdePage && (
        <footer className="border-t border-line/70 bg-bg">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-subtle md:px-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" />
              <span>Code của bạn được thực thi trong Docker Sandbox cách ly, không truy cập mạng.</span>
            </div>
            <span>codespace · {tenant.slug}.codespace.vn</span>
          </div>
        </footer>
      )}
    </div>
  );
}
