import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PROBLEMS, getProblem } from "@/lib/mock/problems";
import { getContest } from "@/lib/mock/judge";
import { RoleGuard } from "@/components/layout/role-guard";
import { IdeWorkspace } from "@/components/ide/ide-workspace";

export async function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

async function ProblemIdeLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contestId?: string }>;
}) {
  const { id } = await params;
  const { contestId } = await searchParams;
  const problem = getProblem(id);

  if (!problem) {
    notFound();
  }

  const contest = contestId ? getContest(contestId) : undefined;

  return (
    <RoleGuard roles={["CT", "PS"]}>
      <IdeWorkspace key={`${problem.id}-${contest?.id ?? "practice"}`} problem={problem} contest={contest} />
    </RoleGuard>
  );
}

export default function ProblemIdePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ contestId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
          Đang khởi tạo không gian lập trình...
        </div>
      }
    >
      <ProblemIdeLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
