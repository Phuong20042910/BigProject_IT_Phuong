import type { ReactNode } from "react";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export default function GateScannerLayout({ children }: { children: ReactNode }) {
  return <RoleDashboard role="GATEKEEPER">{children}</RoleDashboard>;
}
