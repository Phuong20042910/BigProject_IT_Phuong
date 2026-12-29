"use client";

import { useEffect, useRef, useState } from "react";
import { request } from "@/lib/api/live-api";
import { useApp } from "@/context/app-context";

function api<T>(path: string, method?: string, body?: unknown, signal?: AbortSignal) {
  return request<T>(path, undefined, method, body, signal);
}

export function useLiveSession() {
  const { user, tenant, roles } = useApp();
  return { session: user ? { user: { ...user, roles }, tenant } : null, api };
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

