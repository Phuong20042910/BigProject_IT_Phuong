"use client";

import { ShieldX } from "lucide-react";
import { useApp } from "@/context/app-context";
import { canAccess, ROLE_META } from "@/lib/nav";
import type { Role } from "@/lib/types";
import { Card } from "@/components/ui/card";

/**
 * Hiển thị trạng thái 403 khi role đã được backend cấp không có quyền vào màn hình.
 */
export function RoleGuard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { role } = useApp();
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
        <p className="mt-4 text-xs text-muted">Nếu bạn cần quyền này, hãy liên hệ quản trị viên tổ chức.</p>
      </Card>
    </div>
  );
}
