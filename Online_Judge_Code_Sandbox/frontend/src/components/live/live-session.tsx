"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api/client";
import { liveAuth, request, type LiveSession } from "@/lib/api/live-api";

const storageKey = "cj.live.session";
type Api = <T>(path: string, method?: string, body?: unknown, signal?: AbortSignal) => Promise<T>;
type Context = { session: LiveSession | null; ready: boolean; store: (value: LiveSession | null) => void; api: Api;
  changeTenant: (slug: string) => Promise<void>; logout: () => Promise<void> };
const LiveContext = createContext<Context | null>(null);

export function LiveSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [ready, setReady] = useState(false);
  const current = useRef<LiveSession | null>(null);
  const refresh = useRef<Promise<LiveSession> | null>(null);
  const store = useCallback((value: LiveSession | null) => {
    current.current = value;
    setSession(value);
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
    else sessionStorage.removeItem(storageKey);
  }, []);
  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      let saved: LiveSession | null = null;
      try { saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null"); } catch { sessionStorage.removeItem(storageKey); }
      if (!current.current) store(saved);
      setReady(true);
    });
    return () => { mounted = false; };
  }, [store]);
  const api: Api = useCallback(async <T,>(path: string, method?: string, body?: unknown, signal?: AbortSignal) => {
    const initial = current.current;
    if (!initial) throw new ApiError(401, "Vui lòng đăng nhập.");
    try {
      return await request<T>(path, initial.accessToken, method, body, signal);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || signal?.aborted) throw error;
      if (current.current?.accessToken !== initial.accessToken) {
        if (current.current?.tenant?.id !== initial.tenant?.id || current.current?.user.id !== initial.user.id) throw error;
        return request<T>(path, current.current?.accessToken, method, body, signal);
      }
      refresh.current ??= liveAuth.refresh(initial.refreshToken).then((tokens) => {
        const renewed = { ...initial, ...tokens };
        if (current.current === initial) store(renewed);
        return renewed;
      }).catch((failure) => {
        if (current.current === initial && failure instanceof ApiError && [400, 401, 403].includes(failure.status)) store(null);
        throw failure;
      }).finally(() => { refresh.current = null; });
      const renewed = await refresh.current;
      if (current.current !== renewed) throw error;
      return request<T>(path, renewed.accessToken, method, body, signal);
    }
  }, [store]);
  const changeTenant = async (slug: string) => {
    const before = current.current;
    if (!before) return;
    const changed = await api<Awaited<ReturnType<typeof liveAuth.switch>>>("/auth/switch-tenant", "POST", { tenantSlug: slug });
    if (current.current?.user.id === before.user.id && current.current?.tenant?.id === before.tenant?.id) {
      store({ ...before, ...changed, user: { ...before.user, roles: changed.roles } });
      const refreshToken = before.refreshToken;
      void liveAuth.logout(refreshToken).catch(() => undefined);
    }
  };
  const logout = async () => {
    const before = current.current;
    store(null);
    if (before) await liveAuth.logout(before.refreshToken);
  };
  return <LiveContext.Provider value={{ session, ready, store, api, changeTenant, logout }}>{children}</LiveContext.Provider>;
}

export function useLiveSession() {
  const value = useContext(LiveContext);
  if (!value) throw new Error("Live API session provider is missing");
  return value;
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Có lỗi khi gọi backend.";
}

export function useApiResource<T>(path: string) {
  const { api } = useLiveSession();
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, "GET", undefined, controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ path, data });
    }).catch((error) => {
      if (!controller.signal.aborted) setState({ path, error: errorText(error) });
    });
    return () => controller.abort();
  }, [api, path, revision]);
  return { ...(state?.path === path ? state : undefined), reload: () => setRevision((value) => value + 1) };
}

export function useApiAction(onSuccess?: () => void) {
  const [status, setStatus] = useState({ busy: false, message: "", failed: false });
  const running = useRef(false);
  async function run<T>(operation: () => Promise<T>, message = "Đã lưu.") {
    if (running.current) return;
    running.current = true;
    setStatus({ busy: true, message: "", failed: false });
    try {
      const result = await operation();
      setStatus({ busy: false, message, failed: false });
      onSuccess?.();
      return result;
    } catch (error) {
      setStatus({ busy: false, message: errorText(error), failed: true });
    } finally {
      running.current = false;
    }
  }
  return { ...status, run };
}

