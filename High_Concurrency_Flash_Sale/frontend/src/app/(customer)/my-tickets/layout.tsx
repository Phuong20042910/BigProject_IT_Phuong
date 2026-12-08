import type { ReactNode } from "react";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export default function MyTicketsLayout({ children }: { children: ReactNode }) {
  return <RoleDashboard role="CUSTOMER">{children}</RoleDashboard>;
}
