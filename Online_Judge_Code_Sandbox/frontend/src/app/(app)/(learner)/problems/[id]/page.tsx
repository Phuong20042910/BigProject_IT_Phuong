import { Suspense } from "react";
import { getContest } from "@/lib/mock/judge";
import { ProblemPageLoader } from "@/components/ide/problem-page-loader";

export default async function ProblemIdePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contestId?: string }>;
}) {
  const [{ id }, { contestId }] = await Promise.all([params, searchParams]);
  const contest = contestId ? getContest(contestId) : undefined;

  return (
    <Suspense fallback={<div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">Đang tải bài tập…</div>}>
      <ProblemPageLoader problemId={id} contest={contest} />
    </Suspense>
  );
}
