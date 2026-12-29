import { Suspense } from "react";
import { LiveContestDetail } from "@/components/live/live-contests";

async function ContestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LiveContestDetail id={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p>Đang tải kỳ thi…</p>}><ContestPage params={params} /></Suspense>;
}
