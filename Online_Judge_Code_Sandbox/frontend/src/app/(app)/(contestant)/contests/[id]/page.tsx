"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarClock, Clock, Users } from "lucide-react";
import { ContestStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { useApp } from "@/context/app-context";
import { contestsApi } from "@/lib/api/services/contests.api";
import { formatDurationVi, formatIsoDateTime } from "@/lib/scoring";
import type { Contest } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export default function ContestDetailPage() {
  const params = useParams<{ id: string }>();
  const { tenant } = useApp();
  const [contest, setContest] = useState<Contest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void contestsApi.list({ tenantSlug: tenant.slug })
      .then((items) => {
        if (!cancelled) setContest(items.find((item) => item.id === params.id) ?? null);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Không tải được thông tin kỳ thi.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [params.id, tenant.slug]);

  if (loading) return <Card className="p-8 text-sm text-muted">Đang tải thông tin kỳ thi…</Card>;
  if (error || !contest) {
    return (
      <Card className="p-8">
        <p className="text-sm text-danger">{error || "Không tìm thấy kỳ thi trong tổ chức hiện tại."}</p>
        <Link href="/contests" className="mt-4 inline-flex"><Button variant="secondary"><ArrowLeft className="size-4" /> Về danh sách kỳ thi</Button></Link>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Link href="/contests" className="inline-flex items-center gap-2 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Danh sách kỳ thi</Link>
      <PageHeader
        eyebrow="Thông tin từ database"
        title={contest.title}
        description={contest.description || "Chưa có mô tả cho kỳ thi này."}
        actions={<ContestStatusBadge status={contest.status} />}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardBody className="p-4"><div className="flex items-center gap-2 text-xs text-muted"><CalendarClock className="size-4" /> Bắt đầu</div><div className="mt-2 font-mono text-sm font-semibold">{formatIsoDateTime(contest.startsAt)}</div></CardBody></Card>
        <Card><CardBody className="p-4"><div className="flex items-center gap-2 text-xs text-muted"><Clock className="size-4" /> Thời lượng</div><div className="mt-2 text-sm font-semibold">{formatDurationVi(contest.durationMinutes)}</div></CardBody></Card>
        <Card><CardBody className="p-4"><div className="flex items-center gap-2 text-xs text-muted"><Users className="size-4" /> Thí sinh đã đăng ký</div><div className="mt-2 text-sm font-semibold">{formatNumber(contest.participants)}</div></CardBody></Card>
        <Card><CardBody className="p-4"><div className="text-xs text-muted">Thể thức chấm</div><div className="mt-2 text-sm font-semibold">{contest.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI · Subtask"}</div></CardBody></Card>
      </div>
      <Card>
        <CardBody className="grid gap-5 p-5 md:grid-cols-2">
          <div><h2 className="text-sm font-semibold">Bài tập trong kỳ thi</h2><p className="mt-1 text-xs text-muted">{contest.problemIds.length} bài được lưu trong database.</p><ul className="mt-3 space-y-2">{contest.problemIds.map((problemId, index) => <li key={problemId} className="rounded-lg border border-line bg-surface px-3 py-2 text-xs"><span className="mr-2 font-mono text-primary">{String.fromCharCode(65 + index)}</span><span className="font-mono">{problemId}</span></li>)}</ul></div>
          <div><h2 className="text-sm font-semibold">Cấu hình</h2><dl className="mt-3 space-y-2 text-xs"><div className="flex justify-between rounded-lg border border-line bg-surface px-3 py-2"><dt className="text-muted">Đóng băng bảng điểm</dt><dd>{contest.freezeMinutes} phút</dd></div><div className="flex justify-between rounded-lg border border-line bg-surface px-3 py-2"><dt className="text-muted">Giám sát</dt><dd>{contest.proctoring ? "Bật" : "Tắt"}</dd></div><div className="flex justify-between rounded-lg border border-line bg-surface px-3 py-2"><dt className="text-muted">Code Playback</dt><dd>{contest.codePlayback ? "Bật" : "Tắt"}</dd></div></dl></div>
        </CardBody>
      </Card>
    </div>
  );
}
