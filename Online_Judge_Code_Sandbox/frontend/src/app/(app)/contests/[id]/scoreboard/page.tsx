import { notFound } from "next/navigation";
import { ScoreboardView } from "@/components/contest/scoreboard-view";
import { RoleGuard } from "@/components/layout/role-guard";
import { CONTESTS, getContest } from "@/lib/mock/judge";

export function generateStaticParams() {
  return CONTESTS.map((c) => ({ id: c.id }));
}

export default async function ContestScoreboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
