import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContestDetail } from "@/components/contest/contest-detail";
import { RoleGuard } from "@/components/layout/role-guard";
import { CONTESTS, getContest } from "@/lib/mock/judge";

export function generateStaticParams() {
  return CONTESTS.map((c) => ({ id: c.id }));
}

async function ContestDetailLoader({ params }: { params: Promise<{ id: string }> }) {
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

export default function ContestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
          Đang tải thông tin kỳ thi...
        </div>
      }
    >
      <ContestDetailLoader params={params} />
    </Suspense>
  );
}
