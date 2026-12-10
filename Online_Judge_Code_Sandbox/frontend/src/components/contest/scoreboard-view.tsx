"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Medal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { useApp } from "@/context/app-context";
import { contestsApi } from "@/lib/api/services/contests.api";
import type { Contest } from "@/lib/types";

export function ScoreboardView({ contestId }: { contestId: string }) {
  const { tenant } = useApp();
  const [contest, setContest] = useState<Contest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    void contestsApi.list({ tenantSlug: tenant.slug })
      .then((items) => {
        if (active) setContest(items.find((item) => item.id === contestId) ?? null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu kỳ thi.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contestId, tenant.slug]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <Medal className="size-4" /> Bảng xếp hạng
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-fg">
            {loading ? "Đang tải kỳ thi…" : contest?.title ?? "Kết quả kỳ thi"}
          </h1>
          {contest && <p className="mt-2 text-sm text-muted">{contest.description}</p>}
        </div>
        {contest && <Badge tone="neutral">{contest.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI · Subtask"}</Badge>}
      </div>

      <Card className="overflow-hidden">
        <CardBody className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden px-6 py-12 text-center">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.10),transparent_55%)]" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_35px_rgba(20,184,166,0.12)]">
            <Medal className="size-7" />
          </div>
          {loading ? (
            <>
              <h2 className="relative mt-5 text-lg font-semibold text-fg">Đang tải bảng xếp hạng</h2>
              <p className="relative mt-2 text-sm text-muted">Đang kiểm tra kỳ thi trong tổ chức hiện tại…</p>
            </>
          ) : error ? (
            <>
              <h2 className="relative mt-5 text-lg font-semibold text-fg">Chưa tải được thông tin kỳ thi</h2>
              <p className="relative mt-2 max-w-xl text-sm leading-relaxed text-muted">{error}</p>
            </>
          ) : !contest ? (
            <>
              <h2 className="relative mt-5 text-lg font-semibold text-fg">Không tìm thấy kỳ thi này</h2>
              <p className="relative mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Liên kết có thể đã hết hiệu lực hoặc kỳ thi không thuộc tổ chức hiện tại. Hãy mở một kỳ thi từ danh sách để tiếp tục.
              </p>
            </>
          ) : (
            <>
              <h2 className="relative mt-5 text-lg font-semibold text-fg">Bảng xếp hạng chưa sẵn sàng</h2>
              <p className="relative mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Kỳ thi đã được tìm thấy, nhưng hệ thống chưa có dữ liệu bảng điểm để hiển thị. Kết quả sẽ xuất hiện tại đây khi được cập nhật.
              </p>
            </>
          )}
          <Link href="/contests" className="relative mt-6">
            <Button variant="primary">
              <ArrowLeft className="size-4" />
              Quay về danh sách kỳ thi
            </Button>
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
