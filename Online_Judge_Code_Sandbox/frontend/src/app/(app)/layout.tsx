import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<main className="p-6 text-muted">Đang tải không gian làm việc…</main>}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
