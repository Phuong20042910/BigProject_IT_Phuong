import { ApiError, apiFetch, type RequestContext } from "../client";
import type { Role } from "@/lib/types";

export interface AuthTenant {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  logoUrl?: string | null;
  brandColor: string;
  plan: string;
}

export interface AuthMembership {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  tenantShortName?: string;
  brandColor?: string;
  plan?: string;
  roles: Role[];
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  department: string;
  roles: Role[];
  isSuperAdmin: boolean;
  activeTenantId?: string | null;
  activeTenantSlug?: string | null;
}

export interface AuthSession {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
  tenant: AuthTenant | null;
  memberships: AuthMembership[];
}

async function authRoute<T>(path: string, payload?: unknown, token?: string): Promise<T> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as { message?: string | string[] };
  if (!response.ok) {
    const message = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new ApiError(response.status, message || `HTTP ${response.status}`);
  }
  return data as T;
}

export const authApi = {
  listTenants: () => apiFetch<AuthTenant[]>("/api/v1/tenants"),
  login: (payload: { email: string; password: string; tenantSlug: string }) =>
    authRoute<AuthSession>("login", payload),
  register: (payload: { email: string; password: string; fullName: string; tenantSlug: string }) =>
    authRoute<AuthSession>("register", payload),
  refresh: () => authRoute<{ accessToken: string; expiresIn: number }>("refresh"),
  me: (token: string, ctx?: RequestContext) =>
    apiFetch<{ user: AuthUser; memberships: AuthMembership[] }>("/api/v1/auth/me", {
      ctx: { ...ctx, token },
    }),
  switchTenant: (tenantSlug: string, token: string) =>
    authRoute<{ accessToken: string; expiresIn: number; tenant: AuthTenant; roles: Role[] }>(
      "switch-tenant",
      { tenantSlug },
      token,
    ),
  logout: (token?: string) => authRoute<{ loggedOut: boolean }>("logout", undefined, token),
};
