import { notFound } from "next/navigation";
import { PROBLEMS, getProblem } from "@/lib/mock/problems";
import { RoleGuard } from "@/components/layout/role-guard";
import { IdeWorkspace } from "@/components/ide/ide-workspace";

export async function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

export default async function ProblemIdePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const problem = getProblem(id);

  if (!problem) {
    notFound();
  }

  return (
    <RoleGuard roles={["CT", "PS"]}>
      <IdeWorkspace key={problem.id} problem={problem} />
    </RoleGuard>
  );
}
