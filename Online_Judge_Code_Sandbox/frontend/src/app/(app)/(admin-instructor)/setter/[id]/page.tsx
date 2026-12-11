import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RoleGuard } from "@/components/layout/role-guard";
import { ProblemEditor } from "@/components/setter/problem-editor";
import { getProblem, PROBLEMS } from "@/lib/mock/problems";

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

async function SetterProblemLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const problem = getProblem(id);
  if (!problem) {
    notFound();
  }

  return (
    <RoleGuard roles={["PS"]}>
      <ProblemEditor problem={problem} />
    </RoleGuard>
  );
}

export default function SetterProblemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
          Đang tải trình soạn đề...
        </div>
      }
    >
      <SetterProblemLoader params={params} />
    </Suspense>
  );
}
