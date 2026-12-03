"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Code2, Dna, Fingerprint, ShieldAlert } from "lucide-react";
import {
  type CodeLineDiff,
  PLAGIARISM_CONTESTANTS,
  type PlagiarismPairDetail,
} from "@/lib/mock/admin-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Callout } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export type PairVerdict = "PENDING" | "CHEATING" | "FALSE_POSITIVE";

const BLOCK_STYLES: Record<NonNullable<CodeLineDiff["astBlock"]>, { row: string; pill: string }> = {
  B1: {
    row: "bg-info/10 border-l-2 border-l-info",
    pill: "bg-info/20 text-info border-info/30",
  },
  B2: {
    row: "bg-primary/12 border-l-2 border-l-primary",
    pill: "bg-primary/20 text-primary border-primary/30",
  },
  B3: {
    row: "bg-warning/12 border-l-2 border-l-warning",
    pill: "bg-warning/20 text-warning border-warning/30",
  },
  B4: {
    row: "bg-danger/14 border-l-2 border-l-danger",
    pill: "bg-danger/20 text-danger border-danger/35",
  },
  B5: {
    row: "bg-accent/12 border-l-2 border-l-accent",
    pill: "bg-accent/20 text-accent border-accent/30",
  },
};

export function CodeDiffPanel({
  detail,
  threshold,
  verdict,
  onMarkCheating,
  onMarkFalsePositive,
}: {
  detail: PlagiarismPairDetail;
  threshold: number;
  verdict: PairVerdict;
  onMarkCheating: () => void;
  onMarkFalsePositive: () => void;
}) {
  const [hoveredBlock, setHoveredBlock] = useState<CodeLineDiff["astBlock"] | null>(null);

  const cA = PLAGIARISM_CONTESTANTS[detail.idxA];
  const cB = PLAGIARISM_CONTESTANTS[detail.idxB];
  const isCaught = detail.astSimilarity >= threshold;

  const renderCodePane = (title: string, sub: string, lines: CodeLineDiff[]) => (
    <div className="overflow-hidden rounded-xl border border-line bg-bg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-2">
        <div className="text-xs font-semibold text-fg">{title}</div>
        <div className="font-mono text-[11px] text-muted">{sub}</div>
      </div>
      <div className="overflow-x-auto py-2 font-mono text-xs leading-6">
        {lines.map((ln) => {
          const style = ln.astBlock ? BLOCK_STYLES[ln.astBlock] : null;
          const isDimmed = hoveredBlock && ln.astBlock !== hoveredBlock;
          const isHighlighted = hoveredBlock && ln.astBlock === hoveredBlock;

          return (
            <div
              key={ln.lineNo}
              onMouseEnter={() => ln.astBlock && setHoveredBlock(ln.astBlock)}
              onMouseLeave={() => setHoveredBlock(null)}
              className={cn(
                "flex items-center gap-2.5 px-3 transition-opacity",
                style ? style.row : "border-l-2 border-l-transparent",
                isDimmed && "opacity-40",
                isHighlighted && "ring-1 ring-inset ring-fg/25",
              )}
            >
              <span className="w-5 shrink-0 text-right text-[11px] text-subtle select-none">
                {ln.lineNo}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre text-fg/95">{ln.code || " "}</span>
              {ln.astNote && ln.astBlock && (
                <span
                  className={cn(
                    "shrink-0 rounded border px-1.5 py-0 text-[10px] font-semibold",
                    style?.pill,
                  )}
                >
                  {ln.astBlock} · {ln.astNote}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader
        icon={<Code2 />}
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Đối chiếu mã nguồn & AST: {cA.fullName} ({cA.short}) ↔ {cB.fullName} ({cB.short})
            </span>
            {verdict === "CHEATING" && (
              <Badge tone="danger" dot>
                Đã kết luận gian lận
              </Badge>
            )}
            {verdict === "FALSE_POSITIVE" && (
              <Badge tone="success" dot>
                Đã bỏ qua (False Positive)
              </Badge>
            )}
          </div>
        }
        description={detail.problemLabel}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={onMarkCheating}
            >
              <ShieldAlert />
              Đánh dấu gian lận
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onMarkFalsePositive}
            >
              <CheckCircle2 />
              Bỏ qua (False Positive)
            </Button>
          </div>
        }
      />

      <CardBody className="space-y-4">
        {/* Bộ huy hiệu đối sánh Chuỗi thường vs AST + Winnowing */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="neutral" className="py-1 font-mono text-xs">
              So khớp chuỗi thường: ~{detail.rawTextSimilarity}% (Lọt lưới)
            </Badge>
            <ArrowRight className="size-4 text-subtle" />
            <Badge tone={isCaught ? "danger" : "warning"} className="py-1 font-mono text-xs font-bold">
              AST + Winnowing: {detail.astSimilarity}% ({isCaught ? "Bắt trúng" : "Dưới ngưỡng lọc"})
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted">
            <Fingerprint className="size-4 text-primary" />
            <span>
              Khớp dấu vân tay k-gram:{" "}
              <b className="font-mono text-fg">
                {detail.matchedFingerprints}/{detail.totalFingerprints}
              </b>
            </span>
          </div>
        </div>

        <Callout
          tone={isCaught ? "danger" : "info"}
          icon={<Dna />}
          title="Phân tích biến đổi ngụy trang & chuẩn hóa cấu trúc AST"
        >
          {detail.techniqueSummary} (Rê chuột vào từng khối màu <b>B1–B5</b> để đối chiếu vùng cấu trúc tương đương hai bên).
        </Callout>

        {/* Chuỗi Token AST chuẩn hóa & mã băm Winnowing */}
        <div className="rounded-xl border border-line bg-surface p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-fg">
              Chuỗi Token AST sau chuẩn hóa định danh (Normalized AST Stream)
            </span>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted">
              <span>Winnowing hashes:</span>
              {detail.winnowHashes.map((h) => (
                <span key={h} className="rounded bg-elevated px-1.5 py-0.5 text-primary">
                  {h}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {detail.astTokens.map((tok, idx) => (
              <span key={`${tok}-${idx}`} className="inline-flex items-center gap-1.5">
                <span className="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-fg">
                  {tok}
                </span>
                {idx < detail.astTokens.length - 1 && <span className="text-subtle">→</span>}
              </span>
            ))}
          </div>
        </div>

        {/* Side-by-side Code Diff */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {renderCodePane(
            `${cA.fullName} (${cA.studentId})`,
            detail.leftLang,
            detail.leftLines,
          )}
          {renderCodePane(
            `${cB.fullName} (${cB.studentId})`,
            detail.rightLang,
            detail.rightLines,
          )}
        </div>
      </CardBody>
    </Card>
  );
}
