import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";
import { Suspense } from "react";
import { MockContestPage } from "@/components/contest/mock-contest";
import { RoleGuard } from "@/components/layout/role-guard";

async function ContestLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <RoleGuard roles={["CT", "PS", "PR", "TA"]}>
      <MockContestPage id={id} />
    </RoleGuard>
  );
}

export default function ContestRoute({ params }: { params: Promise<{ id: string }> }) {
  
  return <Suspense fallback={<p>Đang tải kỳ thi…</p>}><ContestLoader params={params} /></Suspense>;
}
