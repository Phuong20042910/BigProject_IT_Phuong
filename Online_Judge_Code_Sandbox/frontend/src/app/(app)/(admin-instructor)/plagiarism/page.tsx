"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import { useMemo, useState } from "react";
import { Check, Dna, Flame, Loader2, RefreshCw, SlidersHorizontal } from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { CodeDiffPanel, type PairVerdict } from "@/components/plagiarism/code-diff-panel";
import {
  getPlagiarismPairDetail,
  PLAGIARISM_CONTESTANTS,
  PLAGIARISM_MATRIX,
} from "@/lib/mock/admin-data";
import { useApp } from "@/context/app-context";
import { phaseAt, useMockContests, useMockNow, useMockRecord } from "@/lib/mock/contest-session";
import { getProblem } from "@/lib/mock/problems";
import { cn } from "@/lib/utils";

const PIPELINE_STEPS = [
  "Tree-sitter parse AST",
  "Chuẩn hóa định danh",
  "Băm k-gram Winnowing",
  "So khớp ma trận",
] as const;

export default function PlagiarismPage() {
  return <DemoPage />;
}

function DemoPage() {
  const { tenant } = useApp();
  const { contests } = useMockContests(tenant.slug);
  const now = useMockNow();
  const [selected, setSelected] = useState("olympic-week-3");
  const eligible = contests.map((contest) => phaseAt(contest, now)).filter((contest) => ["ENDED", "FINALIZED"].includes(contest.status));
  const contest = eligible.find((item) => item.id === selected);
  return <RoleGuard roles={["PR", "TA"]}>
    <label className="mb-4 block">Kỳ thi đã kết thúc <select value={contest?.id ?? ""} onChange={(event) => setSelected(event.target.value)}>
      <option value="">Chọn kỳ thi</option>
      {eligible.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    {contest && <ScanWorkspace key={tenant.slug + contest.id} keyId={tenant.slug + ":" + contest.id}
      problems={contest.problemIds} sample={contest.id === "olympic-week-3"} />}
  </RoleGuard>;
}

function ScanWorkspace({ keyId, problems, sample }: { keyId: string; problems: string[]; sample: boolean }) {
  const [scope, setScope] = useState("");
  return <>
    <label className="mb-4 block">Phạm vi <select value={scope} onChange={(event) => setScope(event.target.value)}>
      <option value="">Toàn kỳ thi</option>
      {problems.map((id) => <option key={id} value={id}>{getProblem(id)?.title ?? id}</option>)}
    </select></label>
    <Scan key={scope} scopeKey={keyId + ":" + scope} sample={sample && (!scope || scope === problems[0])} />
  </>;
}

function Scan({ scopeKey, sample }: { scopeKey: string; sample: boolean }) {
  const { toast } = useToast();

  const [threshold, updateThreshold] = useMockRecord("scan-threshold:" + scopeKey, 85);
  const setThreshold = (value: number) => updateThreshold(() => value);
  const [selectedPair, setSelectedPair] = useState<[number, number]>([0, 1]); // Nam - Hùng (96%)
  const [verdicts, setVerdicts] = useMockRecord<Record<string, PairVerdict>>("scan-review:" + scopeKey, {});
  const [job, setJob] = useMockRecord<{ id: string; completeAt: number } | null>("scan:" + scopeKey, null);
  const now = useMockNow();
  const complete = Boolean(job && now >= job.completeAt);

  const scanStage = job && !complete
    ? Math.max(0, Math.min(PIPELINE_STEPS.length - 1, Math.floor((now - job.completeAt + 2600) / 650)))
    : null;

  // Danh sách các cặp nghi vấn có độ tương đồng >= threshold
  const flaggedPairs = useMemo(() => {
    const list: { i: number; j: number; score: number; key: string }[] = [];
    for (let i = 0; i < PLAGIARISM_CONTESTANTS.length; i++) {
      for (let j = i + 1; j < PLAGIARISM_CONTESTANTS.length; j++) {
        const score = PLAGIARISM_MATRIX[i][j];
        if (score >= threshold) {
          list.push({ i, j, score, key: `${i}-${j}` });
        }
      }
    }
    return list.sort((a, b) => b.score - a.score);
  }, [threshold]);

  const currentDetail = useMemo(
    () => getPlagiarismPairDetail(selectedPair[0], selectedPair[1]),
    [selectedPair],
  );

  const currentVerdict: PairVerdict = verdicts[currentDetail.pairKey] ?? "PENDING";

  const cellStyle = (score: number, isDiag: boolean) => {
    if (isDiag) return "bg-surface text-subtle cursor-default";
    if (score >= threshold) {
      return "bg-danger/25 text-danger border-danger/50 font-bold hover:bg-danger/35";
    }
    if (score >= 50) {
      return "bg-warning/15 text-warning border-warning/35 font-semibold hover:bg-warning/25";
    }
    return "bg-elevated/60 text-muted border-line hover:border-line-strong hover:text-fg";
  };

  const handleSelectCell = (i: number, j: number) => {
    if (i === j) return;
    setSelectedPair(i < j ? [i, j] : [j, i]);
  };

  return (
    <>
      <PageHeader
        eyebrow="Post-Contest Integrity · Tree-sitter + Winnowing"
        title="Quét đạo văn mã nguồn bằng AST & Winnowing"
        description="Chống ngụy trang đổi tên biến, chèn comment rác, đảo thứ tự hàm hoặc đổi vòng lặp for ↔ while bằng cách băm dấu vân tay trên cây cú pháp trừu tượng."
        actions={
          <Button
            variant="primary"
            disabled={scanStage !== null}
            onClick={() => {
              setJob(() => ({ id: crypto.randomUUID(), completeAt: Date.now() + 2600 }));
            }}
          >
            {scanStage !== null ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            Quét đạo văn
          </Button>
        }
      />

      <label className="mb-4 block">Ngưỡng tương đồng {threshold}%
        <input className="ml-2" type="range" min={50} max={100} value={threshold}
          onChange={(event) => setThreshold(Number(event.target.value))} />
      </label>
      {job && !complete && <p role="status">Đang quét · {job.id}</p>}
      {complete && !sample && <p role="status">Không có cặp tương đồng trong dữ liệu mẫu của phạm vi này.</p>}
      {job && <>
      {/* Thanh tiến trình 4 bước Pipeline AST */}
      <Card className="mb-6">
        <CardBody className="py-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((step, idx) => {
              const isRunning = scanStage === idx;
              const isDone = scanStage === null || (scanStage !== null && idx < scanStage);
              return (
                <div
                  key={step}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-all",
                    isRunning
                      ? "border-primary bg-primary/12 text-fg shadow-sm shadow-primary/20"
                      : isDone
                        ? "border-line bg-surface text-fg"
                        : "border-line bg-bg text-subtle",
                  )}
                >
                  <div
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold",
                      isRunning
                        ? "bg-primary text-primary-fg"
                        : isDone
                          ? "bg-success/15 text-success"
                          : "bg-elevated text-subtle",
                    )}
                  >
                    {isRunning ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : isDone ? (
                      <Check className="size-3.5" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] tracking-wide text-muted uppercase">Bước {idx + 1}</div>
                    <div className="truncate font-medium">{step}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>
      </>}

      {(sample && complete) && <>
      {/* Hàng trên: Ngưỡng lọc + Danh sách cặp bị gắn cờ & Ma trận tương đồng đối xứng 6x6 */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Bộ lọc ngưỡng & Cặp vượt ngưỡng */}
        <Card className="xl:col-span-5">
          <CardHeader
            icon={<SlidersHorizontal />}
            title="Ngưỡng phát hiện & Cặp bài nộp bị gắn cờ"
            description="Điều chỉnh ngưỡng tương đồng AST để lọc các cặp nghi vấn"
            action={
              <Badge tone="danger" className="font-mono">
                {flaggedPairs.length} cặp ≥ {threshold}%
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            <div className="rounded-xl border border-line bg-surface p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-muted">Ngưỡng tương đồng cấu trúc (Threshold)</span>
                <span className="rounded-md bg-primary/15 px-2 py-0.5 font-mono text-sm font-bold text-primary">
                  {threshold}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={98}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-primary"
                aria-label="Ngưỡng tương đồng AST"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-subtle">
                <span>50% (Nhạy cao)</span>
                <span>85% (Khuyến nghị)</span>
                <span>98% (Khắt khe)</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted">
                Danh sách cặp vượt ngưỡng {threshold}% (nhấp để đối chiếu):
              </div>

              {flaggedPairs.length === 0 ? (
                <div className="rounded-xl border border-line bg-surface p-5 text-center text-xs text-muted">
                  Không có cặp bài nộp nào đạt ngưỡng ≥ {threshold}%. Hãy kéo thanh trượt xuống để kiểm tra các mức thấp hơn.
                </div>
              ) : (
                flaggedPairs.map((item) => {
                  const cA = PLAGIARISM_CONTESTANTS[item.i];
                  const cB = PLAGIARISM_CONTESTANTS[item.j];
                  const active =
                    selectedPair[0] === item.i && selectedPair[1] === item.j;
                  const pairStatus = verdicts[item.key] ?? "PENDING";

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSelectedPair([item.i, item.j])}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all",
                        active
                          ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-fg">
                          <span>
                            {cA.short} ↔ {cB.short}
                          </span>
                          <span className="font-mono text-xs font-normal text-muted">
                            ({cA.lang} · {cB.lang})
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-xs text-muted">
                          {cA.fullName} & {cB.fullName}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {pairStatus === "CHEATING" && <Badge tone="danger">Gian lận</Badge>}
                        {pairStatus === "FALSE_POSITIVE" && <Badge tone="success">Bỏ qua</Badge>}
                        <span
                          className={cn(
                            "rounded-lg px-2.5 py-1 font-mono text-sm font-bold",
                            item.score >= 85
                              ? "bg-danger/20 text-danger"
                              : "bg-warning/20 text-warning",
                          )}
                        >
                          {item.score}%
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </CardBody>
        </Card>

        {/* Ma trận Heatmap 6x6 */}
        <Card className="xl:col-span-7">
          <CardHeader
            icon={<Flame />}
            title="Ma trận tương đồng đối xứng (6×6 Thí sinh)"
            description="Nhấp vào bất kỳ ô giao nhau nào trên ma trận để tải mã nguồn và luồng token AST tương ứng"
            action={
              <div className="hidden items-center gap-3 text-[11px] text-muted sm:flex">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-sm bg-danger/50" /> ≥ {threshold}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-sm bg-warning/50" /> 50–{threshold - 1}%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-sm bg-elevated" /> &lt; 50%
                </span>
              </div>
            }
          />
          <CardBody>
            <div className="overflow-x-auto">
              <div className="min-w-[460px]">
                <div className="grid grid-cols-7 gap-1.5">
                  <div className="flex items-center justify-center rounded-lg bg-surface p-2 font-mono text-[11px] text-subtle">
                    AST %
                  </div>
                  {PLAGIARISM_CONTESTANTS.map((c) => (
                    <div
                      key={`col-${c.short}`}
                      className="rounded-lg border border-line bg-surface px-2 py-2 text-center"
                    >
                      <div className="text-xs font-semibold text-fg">{c.short}</div>
                      <div className="font-mono text-[10px] text-subtle">{c.lang}</div>
                    </div>
                  ))}

                  {PLAGIARISM_CONTESTANTS.map((rowC, i) => (
                    <div key={`row-${rowC.short}`} className="contents">
                      <div className="flex flex-col justify-center rounded-lg border border-line bg-surface px-2.5 py-2">
                        <span className="text-xs font-semibold text-fg">{rowC.short}</span>
                        <span className="font-mono text-[10px] text-subtle">{rowC.studentId}</span>
                      </div>

                      {PLAGIARISM_CONTESTANTS.map((colC, j) => {
                        const score = PLAGIARISM_MATRIX[i][j];
                        const isDiag = i === j;
                        const [normA, normB] = i < j ? [i, j] : [j, i];
                        const isSelected =
                          !isDiag && selectedPair[0] === normA && selectedPair[1] === normB;

                        return (
                          <button
                            key={`${rowC.short}-${colC.short}`}
                            type="button"
                            disabled={isDiag}
                            onClick={() => handleSelectCell(i, j)}
                            className={cn(
                              "flex h-12 items-center justify-center rounded-lg border font-mono text-xs transition-all",
                              cellStyle(score, isDiag),
                              isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-card",
                            )}
                            title={
                              isDiag
                                ? `${rowC.fullName}`
                                : `${rowC.fullName} ↔ ${colC.fullName}: ${score}% tương đồng AST`
                            }
                          >
                            {isDiag ? "—" : `${score}%`}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Dna className="size-3.5 text-primary" />
                Đang chọn cặp:{" "}
                <b className="text-fg">
                  {PLAGIARISM_CONTESTANTS[selectedPair[0]].fullName} ↔{" "}
                  {PLAGIARISM_CONTESTANTS[selectedPair[1]].fullName}
                </b>
              </span>
              <span className="font-mono text-[11px] text-subtle">
                k-gram k=5 · Window w=4 · Winnowing Fingerprints
              </span>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Khung dưới: Side-by-side Code Diff & AST Token Stream */}
      <CodeDiffPanel
        detail={currentDetail}
        threshold={threshold}
        verdict={currentVerdict}
        onMarkCheating={() => {
          setVerdicts((prev) => ({ ...prev, [currentDetail.pairKey]: "CHEATING" }));
          const cA = PLAGIARISM_CONTESTANTS[currentDetail.idxA];
          const cB = PLAGIARISM_CONTESTANTS[currentDetail.idxB];
          toast({
            tone: "danger",
            title: `Đã đánh dấu gian lận: ${cA.short} ↔ ${cB.short}`,
            description: `POST /api/v1/plagiarism/pairs/${currentDetail.pairKey}/confirm — Đã chuyển biên bản sang Hội đồng kỷ luật.`,
          });
        }}
        onMarkFalsePositive={() => {
          setVerdicts((prev) => ({ ...prev, [currentDetail.pairKey]: "FALSE_POSITIVE" }));
          const cA = PLAGIARISM_CONTESTANTS[currentDetail.idxA];
          const cB = PLAGIARISM_CONTESTANTS[currentDetail.idxB];
          toast({
            tone: "info",
            title: `Đã bỏ qua cặp ${cA.short} ↔ ${cB.short} (False Positive)`,
            description: "Đã ghi nhận trùng mẫu nhập xuất chuẩn (Template I/O hợp lệ).",
          });
        }}
      />
      </>}
    </>

  );
}
