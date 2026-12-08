import { RoleGuard } from "@/components/layout/role-guard";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";

export default function OverviewPage() {
  return (
    <RoleGuard roles={["CT", "PS", "PR", "TA", "SA"]}>
      <OverviewDashboard />
    </RoleGuard>
  );
}
