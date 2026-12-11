import { Suspense } from "react";
import { ScoreboardView } from "@/components/contest/scoreboard-view";
import { RoleGuard } from "@/components/layout/role-guard";

export default async function ContestScoreboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={<div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">Đang tải bảng xếp hạng…</div>}
    >
      <RoleGuard roles={["CT", "PR", "TA"]}>
        <ScoreboardView contestId={id} />
      </RoleGuard>
    </Suspense>
  );
}
