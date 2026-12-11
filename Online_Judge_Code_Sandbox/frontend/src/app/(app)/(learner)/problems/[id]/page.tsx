import { Suspense } from "react";
import { ProblemPageLoader } from "@/components/ide/problem-page-loader";

export default async function ProblemIdePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">Đang tải bài tập…</div>}>
      <ProblemPageLoader problemId={id} />
    </Suspense>
  );
}
