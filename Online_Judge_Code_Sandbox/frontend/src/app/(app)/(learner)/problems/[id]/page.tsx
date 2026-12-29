import { Suspense } from "react";
import { ProblemPageLoader } from "@/components/ide/problem-page-loader";
import { LiveProblemIde } from "@/components/live/live-problems";

export default async function ProblemIdePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contestId?: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">Đang tải bài tập…</div>}>
      <ProblemContent id={id} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProblemContent({ id, searchParams }: { id: string; searchParams: Promise<{ contestId?: string }> }) {
  const { contestId } = await searchParams;
  return contestId && /^[a-zA-Z0-9-]+$/.test(contestId) && /^[A-Z]$/.test(id)
    ? <LiveProblemIde key={contestId + ":" + id} id={id} contestId={contestId} />
    : <ProblemPageLoader problemId={id} />;
}
