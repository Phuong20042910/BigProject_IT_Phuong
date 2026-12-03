import { RoleGuard } from "@/components/layout/role-guard";
import { ReviewWorkspace } from "@/components/review/review-workspace";

export default function ProblemReviewPage() {
  return (
    <RoleGuard roles={["PR"]}>
      <ReviewWorkspace />
    </RoleGuard>
  );
}
