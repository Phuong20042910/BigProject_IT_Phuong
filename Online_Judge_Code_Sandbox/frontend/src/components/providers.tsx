"use client";

import { AppProvider } from "@/context/app-context";
import { ToastProvider } from "@/components/ui/toast";
import { LiveSessionProvider } from "@/components/live/live-session";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LiveSessionProvider>
      <AppProvider>
        <ToastProvider>{children}</ToastProvider>
      </AppProvider>
    </LiveSessionProvider>
  );
}
