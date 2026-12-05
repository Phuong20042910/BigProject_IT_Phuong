import { apiFetch, type RequestContext } from "../client";

export const authApi = {
  resolveTenant: (slug: string) =>
    apiFetch<{ id: string; slug: string; name: string }>(
      `/api/v1/tenants/resolve?slug=${encodeURIComponent(slug)}`,
    ),

  login: (payload: { email: string; password: string }, ctx?: RequestContext) =>
    apiFetch<{ accessToken: string; refreshToken: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  register: (payload: { email: string; password: string; fullName: string }, ctx?: RequestContext) =>
    apiFetch<{ userId: string }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  logout: (ctx?: RequestContext) =>
    apiFetch<void>("/api/v1/auth/logout", {
      method: "POST",
      ctx,
    }),
};
