import { RoleGuard } from "@/components/layout/role-guard";
import { SubmissionsView } from "@/components/submissions/submissions-view";

export default function SubmissionsPage() {
  return (
    <RoleGuard roles={["CT"]}>
      <SubmissionsView />
    </RoleGuard>
  );
}
