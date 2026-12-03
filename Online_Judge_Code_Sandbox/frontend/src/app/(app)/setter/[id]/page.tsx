import { notFound } from "next/navigation";
import { RoleGuard } from "@/components/layout/role-guard";
import { ProblemEditor } from "@/components/setter/problem-editor";
import { getProblem, PROBLEMS } from "@/lib/mock/problems";

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

export default async function SetterProblemDetailPage({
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
    <RoleGuard roles={["PS"]}>
      <ProblemEditor problem={problem} />
    </RoleGuard>
  );
}
