import { notFound } from "next/navigation";
import { ContestDetail } from "@/components/contest/contest-detail";
import { RoleGuard } from "@/components/layout/role-guard";
import { CONTESTS, getContest } from "@/lib/mock/judge";

export function generateStaticParams() {
  return CONTESTS.map((c) => ({ id: c.id }));
}

export default async function ContestDetailPage({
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
    <RoleGuard roles={["CT", "PS", "PR", "TA"]}>
      <ContestDetail contest={contest} />
    </RoleGuard>
  );
}
