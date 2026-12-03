import { RoleGuard } from "@/components/layout/role-guard";
import { ProblemsCatalog } from "@/components/problems/problems-catalog";

export default function ProblemsPage() {
  return (
    <RoleGuard roles={["CT", "PS"]}>
      <ProblemsCatalog />
    </RoleGuard>
  );
}
