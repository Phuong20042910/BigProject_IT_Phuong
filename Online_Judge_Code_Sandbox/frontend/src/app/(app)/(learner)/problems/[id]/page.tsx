import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PROBLEMS, getProblem } from "@/lib/mock/problems";
import { MockContestIde } from "@/components/contest/mock-contest-ide";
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
  const problem = getProblem(id) ?? PROBLEMS[0];

  return (
    <RoleGuard roles={["CT", "PS"]}>
      {contestId ? <MockContestIde key={`${contestId}:${id}`} id={contestId} problem={problem} /> : <IdeWorkspace key={id} problem={problem} />}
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
