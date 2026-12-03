"use client";

import { ShieldX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/app-context";
import { canAccess, ROLE_META } from "@/lib/nav";
import type { Role } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * Mô phỏng RBAC phía client: nếu role hiện tại không được phép,
 * hiển thị màn hình 403 thay vì nội dung trang.
 */
export function RoleGuard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { role, setRole } = useApp();
  const router = useRouter();
  if (canAccess(role, roles)) return <>{children}</>;

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-danger/12 text-danger">
          <ShieldX className="size-6" />
        </div>
        <div className="font-mono text-xs text-danger">403 Forbidden</div>
        <h2 className="mt-1 text-lg font-semibold">Bạn không có quyền truy cập màn hình này</h2>
        <p className="mt-2 text-sm text-muted">
          Role <b className="text-fg">{ROLE_META[role].name}</b> không nằm trong danh sách được phép. Màn hình này dành cho:
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {roles.map((r) => (
            <Button key={r} size="sm" variant="outline" onClick={() => setRole(r)}>
              Đóng vai {ROLE_META[r].name}
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => router.back()}>
          ← Quay lại
        </Button>
      </Card>
    </div>
  );
}
