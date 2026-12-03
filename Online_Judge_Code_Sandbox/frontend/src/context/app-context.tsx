"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Tenant, ViewRole } from "@/lib/types";
import { TENANTS } from "@/lib/mock/tenants";
import { ROLE_META } from "@/lib/nav";

interface AppState {
  /** Role đang "đóng vai" trong prototype */
  role: ViewRole;
  setRole: (r: ViewRole) => void;
  /** Tenant hiện tại (mô phỏng subdomain) */
  tenant: Tenant;
  setTenantSlug: (slug: string) => void;
  /** Tên user demo ứng với role */
  userName: string;
}

const AppContext = createContext<AppState | null>(null);

const ROLE_KEY = "cj.role";
const TENANT_KEY = "cj.tenant";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<ViewRole>("ALL");
  const [tenantSlug, setTenantSlugState] = useState<string>("hust");

  // Đọc lựa chọn đã lưu sau khi mount (tránh hydration mismatch)
  useEffect(() => {
    const r = localStorage.getItem(ROLE_KEY) as ViewRole | null;
    const t = localStorage.getItem(TENANT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đồng bộ từ localStorage một lần sau mount
    if (r && r in ROLE_META) setRoleState(r);
    if (t && TENANTS.some((x) => x.slug === t)) setTenantSlugState(t);
  }, []);

  const setRole = useCallback((r: ViewRole) => {
    setRoleState(r);
    localStorage.setItem(ROLE_KEY, r);
  }, []);

  const setTenantSlug = useCallback((slug: string) => {
    setTenantSlugState(slug);
    localStorage.setItem(TENANT_KEY, slug);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      role,
      setRole,
      tenant: TENANTS.find((t) => t.slug === tenantSlug) ?? TENANTS[0],
      setTenantSlug,
      userName: ROLE_META[role].demoUser,
    }),
    [role, setRole, tenantSlug, setTenantSlug],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
