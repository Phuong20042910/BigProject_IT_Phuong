import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ScoreboardView } from "@/components/contest/scoreboard-view";
import { RoleGuard } from "@/components/layout/role-guard";
import { CONTESTS, getContest } from "@/lib/mock/judge";

export function generateStaticParams() {
  return CONTESTS.map((c) => ({ id: c.id }));
}

async function ScoreboardLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const contest = getContest(id);
  if (!contest) {
    notFound();
  }

  return (
    <RoleGuard roles={["CT", "PR", "TA"]}>
      <ScoreboardView contest={contest} />
    </RoleGuard>
  );
}

export default function ContestScoreboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
          Đang tải bảng xếp hạng...
        </div>
      }
    >
      <ScoreboardLoader params={params} />
    </Suspense>
  );
}
