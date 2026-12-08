import type { ReactNode } from "react";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RoleDashboard role="ORGANIZER_ADMIN">{children}</RoleDashboard>;
}
