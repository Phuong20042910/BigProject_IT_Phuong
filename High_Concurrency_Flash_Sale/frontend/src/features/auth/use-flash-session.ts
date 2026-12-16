"use client";

import { useCallback, useState } from "react";
import type { ToastNotice } from "@/context/flash-context-types";
import { backendRequest, toUserSession, type AuthResponse } from "@/lib/backend-api";
import type { UserSession } from "@/lib/types";
import { readDemoProfileName, saveDemoProfileName } from "./demo-auth";

export function useFlashSession({ pushToast, resetHunt, resetQa }: {
  pushToast: (toast: Omit<ToastNotice, "id">) => void;
  resetHunt: () => void;
  resetQa: () => void;
}) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [apiToken, setApiToken] = useState<string | null>(null);

  const loginUser = useCallback(
    (session: UserSession, token?: string) => {
      resetHunt();
      setApiToken(token ?? null);
      let fullName = session.fullName;
      try {
        if (!token) fullName = readDemoProfileName(session);
      } catch {
        // The account can still sign in when local storage is unavailable.
      }
      setUser({ ...session, fullName });
      pushToast({
        title: `Đăng nhập thành công (${fullName})`,
        description: `Vai trò hiện tại: ${
          session.role === "ORGANIZER_ADMIN"
            ? "Quản trị Sự kiện & SRE"
            : session.role === "GATEKEEPER"
            ? "Nhân viên Soát vé"
            : "Khách hàng"
        }`,
        tone: "success",
      });
    },
    [pushToast, resetHunt]
  );

  async function updateProfileName(name: string) {
    const fullName = name.trim();
    if (!user || !fullName || fullName.length > 100) return false;
    try {
      if (apiToken) {
        const profile = toUserSession(await backendRequest<AuthResponse["user"]>("/api/me", {
          token: apiToken, method: "PATCH", body: { name: fullName },
        }));
        setUser((current) => current?.id === profile.id ? profile : current);
        return true;
      }
      saveDemoProfileName(user, fullName);
    } catch {
      return false;
    }
    setUser({ ...user, fullName });
    return true;
  }

  const logoutUser = useCallback(() => {
    if (apiToken) {
      void backendRequest("/api/auth/logout", { token: apiToken, method: "POST" }).catch(() => {
        pushToast({ title: "Đã thoát phiên trên trình duyệt", description: "Backend chưa xác nhận thu hồi phiên.", tone: "warning" });
      });
    }
    setApiToken(null);
    resetQa();
    resetHunt();
    setUser(null);
    pushToast({
      title: "Đã đăng xuất tài khoản",
      description: "Vui lòng đăng nhập lại để tiếp tục đặt vé hoặc quản trị.",
      tone: "info",
    });
  }, [apiToken, pushToast, resetHunt, resetQa]);

  return { user, apiToken, loginUser, logoutUser, updateProfileName };
}
