"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuthMembership, AuthTenant, AuthUser } from "@/lib/api/services/auth.api";
import { authApi } from "@/lib/api/services/auth.api";
import { getAccessToken, setAccessToken } from "@/lib/auth/token-store";
import type { Role, Tenant } from "@/lib/types";

export type ThemeMode = "dark" | "light";

interface AppState {
  role: Role;
  roles: Role[];
  setRole: (role: Role) => void;
  tenant: Tenant;
  memberships: AuthMembership[];
  setTenantSlug: (slug: string) => Promise<Role>;
  switchTenant: (slug: string) => Promise<Role>;
  user: AuthUser | null;
  userName: string;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: { email: string; password: string; tenantSlug: string }) => Promise<Role>;
  register: (payload: { email: string; password: string; fullName: string; tenantSlug: string }) => Promise<Role>;
  logout: () => Promise<void>;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const EMPTY_TENANT: Tenant = {
  id: "",
  slug: "",
  name: "Tổ chức",
  shortName: "",
  brandColor: "#2563eb",
  description: "",
  members: "",
  plan: "Pro",
  features: { aiTutor: false, proctoring: false, codePlayback: false, plagiarismScan: false },
};

const AppContext = createContext<AppState | null>(null);
const THEME_KEY = "cj.theme";

function toTenant(tenant: AuthTenant): Tenant {
  const plan = ["Starter", "Pro", "Enterprise"].includes(tenant.plan)
    ? (tenant.plan as Tenant["plan"])
    : "Pro";
  return {
    ...EMPTY_TENANT,
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    shortName: tenant.shortName || tenant.name.slice(0, 12),
    brandColor: tenant.brandColor || EMPTY_TENANT.brandColor,
    plan,
  };
}

function tenantFromMembership(membership: AuthMembership): Tenant {
  return toTenant({
    id: membership.tenantId,
    slug: membership.tenantSlug,
    name: membership.tenantName,
    shortName: membership.tenantShortName || membership.tenantName,
    brandColor: membership.brandColor || EMPTY_TENANT.brandColor,
    plan: membership.plan || EMPTY_TENANT.plan,
  });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>("CT");
  const [roles, setRoles] = useState<Role[]>([]);
  const [tenant, setTenant] = useState<Tenant>(EMPTY_TENANT);
  const [memberships, setMemberships] = useState<AuthMembership[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setThemeState] = useState<ThemeMode>("light");

  const applySession = useCallback((session: {
    accessToken: string;
    user: AuthUser;
    tenant: AuthTenant | null;
    memberships: AuthMembership[];
  }) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    const grantedRoles = [...new Set(session.user.roles)];
    setRoles(grantedRoles);
    setRoleState(grantedRoles[0] ?? "CT");
    const activeMembership = session.memberships.find(
      (membership) => membership.tenantSlug === session.user.activeTenantSlug,
    ) ?? session.memberships[0];
    setTenant(session.tenant
      ? toTenant(session.tenant)
      : activeMembership
        ? tenantFromMembership(activeMembership)
        : EMPTY_TENANT);
    setMemberships(session.memberships);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setRoles([]);
    setRoleState("CT");
    setTenant(EMPTY_TENANT);
    setMemberships([]);
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => clearSession();
    window.addEventListener("codespace:auth-expired", handleAuthExpired);
    let cancelled = false;
    const storedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    const nextTheme = storedTheme === "dark" ? "dark" : "light";
    setThemeState(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);

    void (async () => {
      try {
        const refreshed = await authApi.refresh();
        setAccessToken(refreshed.accessToken);
        const profile = await authApi.me(refreshed.accessToken);
        if (cancelled) return;

        const activeMembership = profile.memberships.find(
          (item) => item.tenantSlug === profile.user.activeTenantSlug,
        ) ?? profile.memberships[0];
        applySession({
          accessToken: refreshed.accessToken,
          user: profile.user,
          tenant: activeMembership ? tenantFromMembership(activeMembership) : null,
          memberships: profile.memberships,
        });
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener("codespace:auth-expired", handleAuthExpired);
    };
  }, [applySession, clearSession]);

  const setRole = useCallback((nextRole: Role) => {
    if (roles.includes(nextRole)) setRoleState(nextRole);
  }, [roles]);

  const login = useCallback(async (payload: { email: string; password: string; tenantSlug: string }) => {
    const session = await authApi.login(payload);
    applySession(session);
    return session.user.roles[0] ?? "CT";
  }, [applySession]);

  const register = useCallback(async (payload: { email: string; password: string; fullName: string; tenantSlug: string }) => {
    const session = await authApi.register(payload);
    applySession(session);
    return session.user.roles[0] ?? "CT";
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(getAccessToken() ?? undefined);
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const switchTenant = useCallback(async (slug: string) => {
    const token = getAccessToken();
    if (!token) throw new Error("Bạn cần đăng nhập để chuyển tổ chức.");
    const switched = await authApi.switchTenant(slug, token);
    const currentUser = user;
    if (!currentUser) throw new Error("Phiên đăng nhập không còn hợp lệ.");
    const updatedUser = { ...currentUser, roles: switched.roles, activeTenantId: switched.tenant.id, activeTenantSlug: switched.tenant.slug };
    applySession({
      accessToken: switched.accessToken,
      user: updatedUser,
      tenant: switched.tenant,
      memberships,
    });
    return switched.roles[0] ?? "CT";
  }, [applySession, memberships, user]);

  const setTenantSlug = useCallback((slug: string) => switchTenant(slug), [switchTenant]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    localStorage.setItem(THEME_KEY, nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo<AppState>(() => ({
    role,
    roles,
    setRole,
    tenant,
    memberships,
    setTenantSlug,
    switchTenant,
    user,
    userName: user?.fullName ?? "",
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    theme,
    setTheme,
    toggleTheme,
  }), [role, roles, setRole, tenant, memberships, setTenantSlug, switchTenant, user, isLoading, login, register, logout, theme, setTheme, toggleTheme]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
