"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { navForRole, ROLE_HOME, ROLE_META, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ADMIN_PREFIXES = ["/setter", "/review", "/proctor", "/plagiarism", "/candidates", "/tenant", "/platform"];

function isPathActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/contests") return pathname.startsWith("/contests") && !pathname.endsWith("/scoreboard");
  if (href === "/problems") return pathname.startsWith("/problems");
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true;
  return false;
}

function BrandLogo({ isAdminArea }: { isAdminArea: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2">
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

function SidebarLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const groups = useMemo(() => {
    const grouped = new Map<string, NavItem[]>();
    for (const item of items) grouped.set(item.group, [...(grouped.get(item.group) ?? []), item]);
    return [...grouped.entries()];
  }, [items]);

  return (
    <nav aria-label="Điều hướng chính" className="space-y-5">
      {groups.map(([group, groupItems]) => (
        <section key={group}>
          <h2 className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-subtle uppercase">
            {group}
          </h2>
          <div className="space-y-1">
            {groupItems.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors",
                    active
                      ? "bg-primary/12 font-semibold text-primary shadow-[inset_2px_0_0_var(--color-primary)]"
                      : "text-muted hover:bg-surface hover:text-fg",
                  )}
                >
                  <Icon className="size-[17px] shrink-0" />
                  <span className="min-w-0 truncate">{item.title === "Lịch sử nộp bài" ? "Bài nộp" : item.title}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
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
  const [tenantOpen, setTenantOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [authActionError, setAuthActionError] = useState<string | null>(null);
  const logoutInProgress = useRef(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !logoutInProgress.current) router.replace("/login");
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    setMobileOpen(false);
    setTenantOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  const allItems = navForRole(role);
  const isAdminArea = ADMIN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isIdePage = /^\/problems\/[^/]+$/.test(pathname);
  const closeMenus = () => {
    setTenantOpen(false);
    setUserMenuOpen(false);
  };

  if (isLoading || !isAuthenticated) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Đang kiểm tra phiên đăng nhập…</div>;
  }

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-line bg-card/80 px-4 py-5 lg:flex">
        <div className="px-2 pb-6">
          <BrandLogo isAdminArea={isAdminArea} />
        </div>
        <div className="mb-5 rounded-xl border border-line bg-surface/70 px-3 py-2.5">
          <div className="text-[10px] font-medium tracking-wider text-subtle uppercase">Không gian làm việc</div>
          <div className="mt-1 truncate text-xs font-semibold text-fg">{tenant.name}</div>
          <div className="mt-0.5 text-[11px] text-muted">{ROLE_META[role].name}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <SidebarLinks items={allItems} pathname={pathname} />
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
              {userName.slice(0, 1).toLocaleUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-fg">{userName}</div>
              <div className="truncate text-[11px] text-muted">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Đóng menu" className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[min(84vw,300px)] flex-col border-r border-line bg-card px-4 py-5 shadow-2xl">
            <div className="flex items-center justify-between px-2 pb-6">
              <BrandLogo isAdminArea={isAdminArea} />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Đóng menu" className="rounded-lg p-2 text-muted hover:bg-surface hover:text-fg">
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <SidebarLinks items={allItems} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="mt-4 border-t border-line px-2 pt-4 text-xs">
              <div className="font-semibold text-fg">{userName}</div>
              <div className="mt-0.5 truncate text-muted">{ROLE_META[role].name} · {tenant.shortName}</div>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Utility bar */}
        <header className="sticky top-0 z-40 h-16 shrink-0 border-b border-line bg-card/95 backdrop-blur-md">
          <div className="flex h-full items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-muted hover:bg-surface hover:text-fg lg:hidden" aria-label="Mở điều hướng">
                <Menu className="size-5" />
              </button>
              <div className="lg:hidden"><BrandLogo isAdminArea={isAdminArea} /></div>
              <div className="hidden text-sm font-medium text-muted lg:block">
                {allItems.find((item) => isPathActive(pathname, item.href))?.title ?? "Không gian làm việc"}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    if (memberships.length < 2) return;
                    setTenantOpen((open) => !open);
                    setUserMenuOpen(false);
                  }}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-muted transition-colors",
                    memberships.length > 1 && "cursor-pointer hover:bg-elevated hover:text-fg",
                  )}
                >
                  <span className="size-2 rounded-full bg-primary" />
                  <span>Gói {tenant.plan} · {tenant.shortName}</span>
                </button>
                {tenantOpen && (
                  <div className="absolute top-10 right-0 z-50 w-72 rounded-2xl border border-line bg-card p-1.5 shadow-xl">
                    <div className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-subtle uppercase">Chuyển tổ chức</div>
                    {memberships.map((membership) => (
                      <button
                        key={membership.tenantId}
                        type="button"
                        onClick={() => {
                          setTenantOpen(false);
                          setAuthActionError(null);
                          void switchTenant(membership.tenantSlug).then((nextRole) => router.replace(ROLE_HOME[nextRole])).catch((error: unknown) => {
                            setAuthActionError(error instanceof Error ? error.message : "Không chuyển được tổ chức.");
                            setTenantOpen(true);
                          });
                        }}
                        className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface", membership.tenantSlug === tenant.slug && "bg-primary/8")}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white" style={{ background: membership.brandColor || tenant.brandColor }}>
                          {(membership.tenantShortName || membership.tenantName).slice(0, 4)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-fg">{membership.tenantName}</span>
                          <span className="block truncate font-mono text-[11px] text-muted">{membership.tenantSlug}.codespace.vn</span>
                        </span>
                      </button>
                    ))}
                    {authActionError && <p className="px-3 py-2 text-xs text-danger">{authActionError}</p>}
                  </div>
                )}
              </div>

              <button type="button" onClick={toggleTheme} className="flex size-9 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-fg" title={theme === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"} aria-label="Chuyển đổi giao diện sáng/tối">
                {theme === "dark" ? <Sun className="size-4 text-warning" /> : <Moon className="size-4" />}
              </button>
              <button type="button" className="relative hidden size-9 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-fg sm:flex" aria-label="Thông báo">
                <Bell className="size-4" /><span className="absolute top-2 right-2.5 size-1.5 rounded-full bg-primary" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen((open) => !open); setTenantOpen(false); }}
                  className="flex h-9 max-w-[180px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-fg hover:bg-surface"
                >
                  <span className="truncate">{userName}</span><ChevronDown className="size-3.5 shrink-0 text-muted" />
                </button>
                {userMenuOpen && (
                  <div className="absolute top-11 right-0 z-50 w-64 rounded-2xl border border-line bg-card p-2 shadow-xl">
                    <div className="border-b border-line px-2.5 pb-2">
                      <div className="text-xs font-semibold text-fg">{userName}</div>
                      <div className="text-[11px] text-muted">{user?.email}</div>
                      <div className="text-[11px] text-muted">Vai trò hiện tại: <span className="font-medium text-primary">{ROLE_META[role].short}</span></div>
                    </div>
                    {roles.length > 1 && (
                      <div className="py-1.5">
                        <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-subtle uppercase">Vai trò được cấp</div>
                        {roles.map((nextRole) => (
                          <button key={nextRole} type="button" onClick={() => { setRole(nextRole); setUserMenuOpen(false); router.push(ROLE_HOME[nextRole]); }} className={cn("flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs", role === nextRole ? "bg-primary/10 font-semibold text-primary" : "text-muted hover:bg-surface hover:text-fg")}>
                            <span>{ROLE_META[nextRole].name}</span>{role === nextRole && <span className="size-1.5 rounded-full bg-primary" />}
                          </button>
                        ))}
                      </div>
                    )}
                    <button type="button" onClick={() => { closeMenus(); logoutInProgress.current = true; void logout().catch(() => undefined).finally(() => router.replace("/")); }} className="flex w-full items-center gap-2 border-t border-line px-2.5 py-2 text-left text-xs font-medium text-danger hover:bg-danger/8">
                      <LogOut className="size-3.5" /> Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className={cn("mx-auto w-full min-w-0 flex-1", isIdePage ? "max-w-[1600px] px-4 py-4 md:px-6" : "max-w-[1440px] px-4 py-6 md:px-6 md:py-8")}>
          {children}
        </main>

        {!isIdePage && (
          <footer className="border-t border-line/70 bg-bg">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-subtle md:px-6">
              <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /><span>Code của bạn được thực thi trong Docker Sandbox cách ly, không truy cập mạng.</span></div>
              <span>codespace · {tenant.slug}.codespace.vn</span>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
