import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted">Đang tải giao diện…</div>}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
