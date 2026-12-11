import { RoleGuard } from "@/components/layout/role-guard";
import { ProblemsCatalog } from "@/components/problems/problems-catalog";

// This route renders its authenticated catalog on the client after auth and API data load.
// It is not eligible for Next.js Instant Navigation validation.
export const instant = false;

export default function ProblemsPage() {
  return (
    <RoleGuard roles={["CT", "PS"]}>
      <ProblemsCatalog />
    </RoleGuard>
  );
}
