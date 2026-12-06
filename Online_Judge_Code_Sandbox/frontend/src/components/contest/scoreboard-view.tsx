"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calculator,
  Layers,
  Medal,
  Minus,
  RotateCcw,
  Snowflake,
  Sparkles,
  Star,
} from "lucide-react";
import { Badge, ContestStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Callout, PageHeader, Progress, Table } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { IOI_LEADERBOARD, IOI_PROBLEMS_META } from "@/lib/mock/authoring";
import {
  ACM_FREEZE_MINUTE,
  ACM_PARTICIPANTS,
  ACM_PROBLEM_LABELS,
  IOI_EXAMPLE,
} from "@/lib/mock/judge";
import { getProblem } from "@/lib/mock/problems";
import {
  type AcmCellState,
  computeAcmScoreboard,
  getResolverSteps,
  makeCellKey,
} from "@/lib/scoring";
import type { Contest } from "@/lib/types";
import { cn } from "@/lib/utils";

type ScoringMode = "acm" | "ioi";
type AcmPerspective = "frozen" | "live";

const RESOLVER_INTERVAL_MS = 650;

export function ScoreboardView({ contest }: { contest: Contest }) {
  const { toast } = useToast();

  const [mode, setMode] = useState<ScoringMode>(
    contest.scoringType === "IOI" ? "ioi" : "acm",
  );
  const [perspective, setPerspective] = useState<AcmPerspective>("frozen");
  const [revealedKeys, setRevealedKeys] = useState<string[]>([]);
  const [spotlightKey, setSpotlightKey] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopResolverTimer() {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      stopResolverTimer();
    };
  }, []);

  // Thứ hạng gốc lúc đóng băng (dùng để tính chênh lệch hạng ▲/▼ khi mở băng)
  const baselineFrozenBoard = useMemo(
    () =>
      computeAcmScoreboard(ACM_PARTICIPANTS, ACM_PROBLEM_LABELS, {
        frozen: true,
        freezeMinute: ACM_FREEZE_MINUTE,
      }),
    [],
  );

  const frozenRankMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of baselineFrozenBoard.rows) {
      map[r.userId] = r.rank;
    }
    return map;
  }, [baselineFrozenBoard]);

  const resolverSteps = useMemo(
    () => getResolverSteps(ACM_PARTICIPANTS, ACM_PROBLEM_LABELS, ACM_FREEZE_MINUTE),
    [],
  );

  const revealedSet = useMemo(() => new Set(revealedKeys), [revealedKeys]);

  const activeBoard = useMemo(() => {
    if (perspective === "live") {
      return computeAcmScoreboard(ACM_PARTICIPANTS, ACM_PROBLEM_LABELS, {
        frozen: false,
        freezeMinute: ACM_FREEZE_MINUTE,
      });
    }
    return computeAcmScoreboard(ACM_PARTICIPANTS, ACM_PROBLEM_LABELS, {
      frozen: true,
      freezeMinute: ACM_FREEZE_MINUTE,
      revealedCells: revealedSet,
    });
  }, [perspective, revealedSet]);

  const allResolvedInFrozenView =
    perspective === "frozen" && revealedKeys.length >= resolverSteps.length;

  function handlePerspectiveChange(next: AcmPerspective) {
    stopResolverTimer();
    setResolving(false);
    setSpotlightKey(null);
    setPerspective(next);
  }

  function handleResetFreeze() {
    stopResolverTimer();
    setResolving(false);
    setSpotlightKey(null);
    setRevealedKeys([]);
    setPerspective("frozen");
    toast({
      title: "Đã đặt lại trạng thái đóng băng phút 120",
      description: "4 ô nộp bài trong 60 phút cuối đã quay về trạng thái ẩn '?'.",
      tone: "info",
    });
  }

  function handleRunResolver() {
    stopResolverTimer();
    setPerspective("frozen");
    setRevealedKeys([]);
    setResolving(true);

    if (resolverSteps.length === 0) {
      setResolving(false);
      return;
    }

    let stepIdx = 0;
    setSpotlightKey(resolverSteps[0].key);

    timerRef.current = setInterval(() => {
      if (stepIdx < resolverSteps.length) {
        const currentStep = resolverSteps[stepIdx];
        setSpotlightKey(currentStep.key);
        setRevealedKeys((prev) =>
          prev.includes(currentStep.key) ? prev : [...prev, currentStep.key],
        );
        stepIdx += 1;
      } else {
        stopResolverTimer();
        setSpotlightKey(null);
        setResolving(false);
        toast({
          title: "Hoàn tất Mở băng (ICPC Resolver)!",
          description:
            "Phạm Đức Dũng giải AC bài C phút 125 vươn lên Hạng #1 (245'), vượt Nguyễn Văn An (AC bài C phút 135 · 250').",
          tone: "success",
        });
      }
    }, RESOLVER_INTERVAL_MS);
  }

  const ioiOfficialPerSubtask = IOI_EXAMPLE.subtasks.map((_, idx) =>
    Math.max(...IOI_EXAMPLE.attempts.map((a) => a.scores[idx] ?? 0)),
  );
  const ioiOfficialTotal = ioiOfficialPerSubtask.reduce((s, v) => s + v, 0);

  return (
    <div className="space-y-6">
      {/* Điều hướng đầu trang */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/contests/${contest.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-3.5" />
          Quay lại chi tiết kỳ thi: {contest.title}
        </Link>
        <div className="flex items-center gap-2">
          <ContestStatusBadge status={contest.status} />
          <Badge tone="neutral" className="font-mono">
            {contest.durationMinutes} phút · Freeze {contest.freezeMinutes || 60}p cuối
          </Badge>
        </div>
      </div>

      <PageHeader
        eyebrow="Bảng xếp hạng Thời gian thực"
        title={`Bảng xếp hạng — ${contest.title}`}
        description="Trực quan hóa cơ chế tính phạt thời gian chuẩn ACM-ICPC (kèm đóng băng & mở băng kịch tính) đối chiếu với chuẩn chấm điểm từng phần theo Subtask của IOI."
        actions={
          <Segmented<ScoringMode>
            value={mode}
            onChange={setMode}
            items={[
              { value: "acm", label: "Chuẩn ACM-ICPC & Scoreboard Freeze" },
              { value: "ioi", label: "Chuẩn IOI · Chấm từng phần Subtask" },
            ]}
          />
        }
      />

      {mode === "acm" ? (
        <div className="space-y-5 animate-fade-in">
          {/* Thanh điều khiển góc nhìn Freeze & nút Resolver */}
          <Card className="border-line-strong">
            <CardBody className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-1">
                <div className="text-xs font-medium text-muted">
                  Chế độ hiển thị Bảng xếp hạng (Đóng băng từ phút {ACM_FREEZE_MINUTE} / 180)
                </div>
                <Segmented<AcmPerspective>
                  value={perspective}
                  onChange={handlePerspectiveChange}
                  items={[
                    {
                      value: "frozen",
                      label: "👀 Góc nhìn Thí sinh — Đang đóng băng",
                    },
                    {
                      value: "live",
                      label: "🛡️ Góc nhìn Giám thị / Sau mở băng",
                    },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {(revealedKeys.length > 0 || perspective === "live") && (
                  <Button size="md" variant="outline" onClick={handleResetFreeze}>
                    <RotateCcw className="size-4" />
                    Đặt lại băng
                  </Button>
                )}
                <Button
                  size="md"
                  variant="primary"
                  disabled={resolving}
                  onClick={handleRunResolver}
                >
                  <Sparkles className="size-4" />
                  {resolving
                    ? `Đang mở băng (${revealedKeys.length}/${resolverSteps.length})...`
                    : "✨ Mở băng (Resolver)"}
                </Button>
              </div>
            </CardBody>

            {/* Thanh tiến trình khi đang chạy Resolver */}
            {(resolving || allResolvedInFrozenView) && (
              <div className="border-t border-line bg-surface/80 px-4 py-2.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-fg">
                    {resolving
                      ? "Đang lật mở từng ô '?' từ hạng dưới lên hạng đầu..."
                      : "Đã mở băng toàn bộ 4 bài nộp sau phút 120 — Xếp hạng đã cập nhật!"}
                  </span>
                  <span className="font-mono text-muted">
                    {revealedKeys.length} / {resolverSteps.length} ô đã mở
                  </span>
                </div>
                <Progress
                  value={revealedKeys.length}
                  max={Math.max(1, resolverSteps.length)}
                  tone={allResolvedInFrozenView ? "success" : "warning"}
                />
              </div>
            )}
          </Card>

          {/* Chú giải ký hiệu ô điểm ACM-ICPC */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/8 px-3.5 py-2.5">
              <div className="rounded-md bg-success/20 px-2 py-1 font-mono text-xs font-bold text-success">
                +2 / 60&apos;
              </div>
              <div className="text-xs">
                <div className="font-semibold text-fg">Accepted (AC)</div>
                <div className="text-muted">Giải đúng phút 60 sau 2 lần sai</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/8 px-3.5 py-2.5">
              <div className="inline-flex items-center gap-1 rounded-md bg-primary/20 px-2 py-1 font-mono text-xs font-bold text-primary">
                <Star className="size-3 fill-current" />
                First
              </div>
              <div className="text-xs">
                <div className="font-semibold text-fg">★ First to Solve</div>
                <div className="text-muted">AC bài đó ở phút sớm nhất</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/8 px-3.5 py-2.5">
              <div className="rounded-md bg-danger/20 px-2.5 py-1 font-mono text-xs font-bold text-danger">
                -2
              </div>
              <div className="text-xs">
                <div className="font-semibold text-fg">Chưa AC (0 phạt)</div>
                <div className="text-muted">2 lần sai, chưa cộng vào Penalty</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2.5">
              <div className="inline-flex items-center gap-1 rounded-md bg-warning/25 px-2.5 py-1 font-mono text-xs font-bold text-warning">
                ?
              </div>
              <div className="text-xs">
                <div className="font-semibold text-fg">Đang đóng băng</div>
                <div className="text-muted">Nộp trong 60 phút cuối chờ mở</div>
              </div>
            </div>
          </div>

          {/* Bảng xếp hạng ACM-ICPC chính */}
          <Card>
            <CardHeader
              icon={<Medal />}
              title="Bảng điểm ACM-ICPC (Xếp theo Số bài AC giảm dần → Tổng Penalty tăng dần)"
              description={
                perspective === "live"
                  ? "Góc nhìn Giám thị (Real-time) / Kết quả chung cuộc sau khi mở băng"
                  : allResolvedInFrozenView
                    ? "Đã mở băng toàn bộ — Hiển thị biến động thứ hạng so với thời điểm đóng băng phút 120"
                    : `Đang đóng băng (${activeBoard.totalPendingCells} ô chờ công bố kết quả)`
              }
              action={
                activeBoard.totalPendingCells > 0 ? (
                  <Badge tone="warning">
                    <Snowflake className="size-3" />
                    {activeBoard.totalPendingCells} ô đóng băng
                  </Badge>
                ) : (
                  <Badge tone="success">Bảng điểm đầy đủ</Badge>
                )
              }
            />
            <Table>
              <thead>
                <tr>
                  <th className="w-24">Hạng</th>
                  <th>Thí sinh</th>
                  <th className="w-24 text-center">Số bài AC</th>
                  <th className="w-28 text-right">Penalty</th>
                  {ACM_PROBLEM_LABELS.map((label, idx) => {
                    const prob = getProblem(contest.problemIds[idx] ?? "");
                    return (
                      <th key={label} className="w-40 text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-mono text-sm font-bold text-fg">
                            Bài {label}
                          </span>
                          {prob && (
                            <span className="max-w-[130px] truncate text-[10px] font-normal text-subtle">
                              {prob.title}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {activeBoard.rows.map((row) => {
                  const baseRank = frozenRankMap[row.userId] ?? row.rank;
                  const delta = baseRank - row.rank; // dương = tăng hạng
                  const showDelta = perspective === "live" || revealedKeys.length > 0;

                  return (
                    <tr
                      key={row.userId}
                      className={cn(
                        "transition-colors hover:bg-surface/60",
                        row.rank === 1 && "bg-warning/5",
                        showDelta && delta > 0 && "animate-row-flash",
                      )}
                    >
                      <td>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex size-7 items-center justify-center rounded-lg font-mono text-xs font-bold",
                              row.rank === 1
                                ? "bg-warning/20 text-warning ring-1 ring-warning/40"
                                : row.rank === 2
                                  ? "bg-fg/12 text-fg"
                                  : row.rank === 3
                                    ? "bg-accent/15 text-accent"
                                    : "bg-elevated text-muted",
                            )}
                          >
                            #{row.rank}
                          </span>
                          {showDelta && (
                            <RankDeltaBadge delta={delta} />
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.name} />
                          <div>
                            <div className="font-medium text-fg">{row.name}</div>
                            <div className="font-mono text-[11px] text-subtle">
                              ID: {row.userId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="text-center">
                        <span className="inline-flex min-w-9 items-center justify-center rounded-md bg-primary/15 px-2.5 py-1 font-mono text-sm font-bold text-primary">
                          {row.solved}
                        </span>
                      </td>
                      <td className="text-right font-mono text-sm font-semibold tabular-nums">
                        {row.penalty}&apos;
                      </td>
                      {ACM_PROBLEM_LABELS.map((label) => {
                        const cell = row.cells[label];
                        const cellKey = makeCellKey(row.userId, label);
                        const isSpotlight = spotlightKey === cellKey;
                        const wasJustRevealed = revealedSet.has(cellKey);

                        return (
                          <td key={label} className="text-center">
                            <AcmProblemCell
                              cell={cell}
                              isSpotlight={isSpotlight}
                              wasRevealed={wasJustRevealed}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>

          {/* Giải thích chi tiết toán học Penalty */}
          <Callout
            tone="info"
            icon={<Calculator />}
            title="Ví dụ kiểm chứng công thức tính Penalty & kịch bản Mở băng trên bảng điểm"
          >
            <ul className="mt-1 space-y-1 text-xs">
              <li>
                • <b>Nguyễn Văn An (Bài B)</b>: nộp WA phút 40, TLE phút 50 và đạt AC phút 60 →
                hiển thị <code className="rounded bg-bg px-1 py-0.5 font-mono">+2 / 60&apos; ★</code>,
                điểm phạt bài B = <code className="font-mono">60 + 2 × 20 = 100</code> phút (cộng Bài A{" "}
                <code className="font-mono">15&apos;</code> = <code className="font-mono">115&apos;</code> trước giờ đóng băng).
              </li>
              <li>
                • <b>Hoàng Gia Em (Bài C)</b>: gặp lỗi biên dịch <code className="font-mono">CE</code> phút 90{" "}
                <b>(không tính phạt)</b> và <code className="font-mono">WA</code> phút 118 → hiển thị{" "}
                <code className="rounded bg-bg px-1 py-0.5 font-mono">-1</code>, cộng{" "}
                <b>0 phút phạt</b> vào tổng Penalty vì chưa đạt AC.
              </li>
              <li>
                • <b>Kịch tính sau Mở băng (Phút 120 → 180)</b>: cả <b>Phạm Đức Dũng</b> (AC bài C phút 125)
                lẫn <b>Nguyễn Văn An</b> (AC bài C phút 135) đều đạt <b>3 bài AC</b>, nhưng Dũng vươn lên{" "}
                <b>Hạng #1 (245&apos;)</b> vượt An <b>Hạng #2 (250&apos;)</b> nhờ ít hơn đúng 5 phút Penalty!
              </li>
            </ul>
          </Callout>
        </div>
      ) : (
        /* ================= TAB CHUẨN IOI · SUBTASK ================= */
        <div className="space-y-5 animate-fade-in">
          <Callout
            tone="primary"
            icon={<Layers />}
            title="Cơ chế Chấm điểm Từng phần theo Subtask (Chuẩn IOI / Olympic Tin học)"
          >
            Khác với ACM-ICPC (đúng hết hoặc 0 điểm), mỗi bài thi IOI có thang điểm <b>100</b> chia nhỏ
            thành các <b>Subtask</b> theo kích thước dữ liệu <code className="font-mono">N</code>. Điểm chính thức của
            thí sinh trên mỗi Subtask là <b>điểm cao nhất (max)</b> đạt được cho Subtask đó qua tất cả các lần nộp,
            khuyến khích thí sinh cài đặt từ thuật toán vét cạn tới tối ưu mà không sợ mất điểm đã đạt.
          </Callout>

          {/* Bảng xếp hạng tổng hợp IOI 5 thí sinh × 3 bài */}
          <Card>
            <CardHeader
              icon={<Medal />}
              title="Bảng xếp hạng chuẩn IOI (Tổng điểm tối đa 300 điểm / 3 bài)"
              description="Hiển thị chi tiết điểm từng Subtask và tổng điểm chính thức của 5 thí sinh dẫn đầu"
              action={<Badge tone="info">Không tính phạt thời gian nộp lại</Badge>}
            />
            <Table>
              <thead>
                <tr>
                  <th className="w-20">Hạng</th>
                  <th>Thí sinh</th>
                  {IOI_PROBLEMS_META.map((prob) => (
                    <th key={prob.id} className="text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-semibold text-fg">
                          {prob.code}: {prob.title}
                        </span>
                        <span className="font-mono text-[10px] text-subtle">
                          Subtasks: [{prob.subtaskMax.join(" + ")}] = {prob.maxPoints}đ
                        </span>
                      </div>
                    </th>
                  ))}
                  <th className="w-32 text-right">Tổng điểm</th>
                </tr>
              </thead>
              <tbody>
                {IOI_LEADERBOARD.map((entry, idx) => {
                  const rank = idx + 1;
                  const grandTotal = IOI_PROBLEMS_META.reduce(
                    (sum, p) => sum + (entry.problemScores[p.id]?.total ?? 0),
                    0,
                  );

                  return (
                    <tr
                      key={entry.userId}
                      className={cn(
                        "transition-colors hover:bg-surface/60",
                        entry.name === IOI_EXAMPLE.participant && "bg-info/6",
                      )}
                    >
                      <td>
                        <span
                          className={cn(
                            "inline-flex size-7 items-center justify-center rounded-lg font-mono text-xs font-bold",
                            rank === 1
                              ? "bg-warning/20 text-warning ring-1 ring-warning/40"
                              : rank === 2
                                ? "bg-info/20 text-info"
                                : rank === 3
                                  ? "bg-accent/15 text-accent"
                                  : "bg-elevated text-muted",
                          )}
                        >
                          #{rank}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={entry.name} />
                          <div>
                            <div className="flex items-center gap-1.5 font-medium text-fg">
                              {entry.name}
                              {entry.name === IOI_EXAMPLE.participant && (
                                <Badge tone="info" className="text-[10px]">
                                  Ví dụ minh hoạ
                                </Badge>
                              )}
                            </div>
                            <div className="text-[11px] text-muted">
                              {entry.department} · {entry.submissionsCount} lần nộp
                            </div>
                          </div>
                        </div>
                      </td>

                      {IOI_PROBLEMS_META.map((prob) => {
                        const sc = entry.problemScores[prob.id];
                        const fullScore = sc.total === prob.maxPoints;
                        return (
                          <td key={prob.id} className="text-center">
                            <div className="inline-flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    "font-mono text-sm font-bold",
                                    fullScore
                                      ? "text-success"
                                      : sc.total > 0
                                        ? "text-warning"
                                        : "text-subtle",
                                  )}
                                >
                                  {sc.total}
                                </span>
                                <span className="font-mono text-[11px] text-subtle">
                                  / {prob.maxPoints}
                                </span>
                                {sc.mergedFromMultiple && (
                                  <Badge tone="accent" className="px-1.5 py-0 text-[10px]">
                                    Ghép max
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {sc.subtasks.map((pts, sIdx) => {
                                  const maxPts = prob.subtaskMax[sIdx];
                                  const passed = pts === maxPts;
                                  return (
                                    <span
                                      key={sIdx}
                                      title={`Subtask #${sIdx + 1}: ${pts}/${maxPts} điểm`}
                                      className={cn(
                                        "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                                        passed
                                          ? "border-success/30 bg-success/12 text-success"
                                          : "border-line bg-surface text-subtle",
                                      )}
                                    >
                                      S{sIdx + 1}:{pts}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        );
                      })}

                      <td className="text-right">
                        <div className="font-mono text-base font-bold text-fg">
                          {grandTotal}{" "}
                          <span className="text-xs font-normal text-muted">/ 300</span>
                        </div>
                        <Progress
                          value={grandTotal}
                          max={300}
                          tone={grandTotal === 300 ? "success" : "info"}
                          className="mt-1.5"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>

          {/* Minh hoạ chi tiết Gộp Max từng Subtask từ IOI_EXAMPLE */}
          <Card className="border-info/35">
            <CardHeader
              icon={<Sparkles />}
              title={`Giải phẫu cách tính điểm Gộp Max Subtask — Thí sinh: ${IOI_EXAMPLE.participant} (Bài 1: Đường đi ngắn nhất)`}
              description="Dù không có lần nộp đơn lẻ nào đạt 100 điểm, điểm chính thức vẫn đạt trọn 20 + 30 + 50 = 100 điểm"
              action={<Badge tone="success">Điểm chính thức: {ioiOfficialTotal} / 100</Badge>}
            />
            <Table>
              <thead>
                <tr>
                  <th>Lần nộp & Chiến thuật thuật toán</th>
                  {IOI_EXAMPLE.subtasks.map((st) => (
                    <th key={st.id} className="text-center">
                      <div className="flex flex-col items-center">
                        <span className="text-fg">
                          Subtask #{st.id} ({st.points}đ)
                        </span>
                        <span className="font-mono text-[10px] text-subtle">
                          Ràng buộc: {st.constraint}
                        </span>
                      </div>
                    </th>
                  ))}
                  <th className="text-right">Tổng lần nộp</th>
                </tr>
              </thead>
              <tbody>
                {IOI_EXAMPLE.attempts.map((attempt, idx) => {
                  const attemptSum = attempt.scores.reduce((s, v) => s + v, 0);
                  return (
                    <tr key={idx}>
                      <td className="font-medium text-fg">{attempt.label}</td>
                      {attempt.scores.map((pts, sIdx) => {
                        const note = attempt.notes[sIdx];
                        return (
                          <td key={sIdx} className="text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "rounded-md px-2 py-0.5 font-mono text-xs font-semibold",
                                  pts > 0
                                    ? "bg-success/15 text-success"
                                    : "bg-danger/15 text-danger",
                                )}
                              >
                                {pts}đ
                              </span>
                              {note && (
                                <Badge tone="warning" className="font-mono text-[10px]">
                                  {note}
                                </Badge>
                              )}
                            </div>
                          </td>
                        );
                      })}
                      <td className="text-right font-mono text-sm text-muted">
                        {attemptSum} / 100
                      </td>
                    </tr>
                  );
                })}

                {/* Dòng tổng kết lấy MAX từng cột */}
                <tr className="bg-success/8">
                  <td className="font-semibold text-success">
                    ✓ Điểm chính thức ghi nhận = max(Lần 1, Lần 2) theo từng Subtask
                  </td>
                  {ioiOfficialPerSubtask.map((maxPts, sIdx) => (
                    <td key={sIdx} className="text-center">
                      <span className="inline-flex items-center gap-1 rounded-md border border-success/40 bg-success/20 px-2.5 py-1 font-mono text-xs font-bold text-success">
                        max = {maxPts}đ
                      </span>
                    </td>
                  ))}
                  <td className="text-right font-mono text-base font-bold text-success">
                    {ioiOfficialPerSubtask.join(" + ")} = {ioiOfficialTotal}
                  </td>
                </tr>
              </tbody>
            </Table>
          </Card>
        </div>
      )}
    </div>
  );
}

function RankDeltaBadge({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-success">
        <ArrowUp className="size-2.5" />
        {delta}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded bg-danger/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-danger">
        <ArrowDown className="size-2.5" />
        {Math.abs(delta)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px] text-subtle">
      <Minus className="size-2.5" />
    </span>
  );
}

function AcmProblemCell({
  cell,
  isSpotlight,
  wasRevealed,
}: {
  cell: AcmCellState;
  isSpotlight: boolean;
  wasRevealed: boolean;
}) {
  // Đang chờ mở băng -> hiển thị dấu ?
  if (cell.pendingCount > 0) {
    return (
      <div
        className={cn(
          "mx-auto inline-flex min-w-[104px] flex-col items-center rounded-lg border border-warning/40 bg-warning/12 px-2.5 py-1.5 transition-all",
          isSpotlight && "scale-105 animate-spotlight",
        )}
      >
        <div className="flex items-center gap-1 font-mono text-xs font-bold text-warning">
          <span>?</span>
          <span className="text-[10px] font-normal">({cell.pendingCount} nộp)</span>
        </div>
        <div className="text-[10px] text-warning/80">
          {cell.wrongAttempts > 0 ? `Trước băng: -${cell.wrongAttempts}` : "Trong 60p cuối"}
        </div>
      </div>
    );
  }

  // Đã đạt AC
  if (cell.accepted && cell.acMinute !== undefined) {
    const plusText = cell.wrongAttempts > 0 ? `+${cell.wrongAttempts}` : "+";
    return (
      <div
        className={cn(
          "mx-auto inline-flex min-w-[104px] flex-col items-center rounded-lg border px-2.5 py-1.5 transition-all",
          cell.firstSolve
            ? "border-success/60 bg-success/20 shadow-xs shadow-success/20"
            : "border-success/30 bg-success/12",
          isSpotlight && "scale-105 ring-2 ring-success",
          wasRevealed && !isSpotlight && "ring-1 ring-success/50",
        )}
      >
        <div className="flex items-center gap-1 font-mono text-xs font-bold text-success">
          <span>
            {plusText} / {cell.acMinute}&apos;
          </span>
          {cell.firstSolve && (
            <span title="First to Solve (AC sớm nhất)">
              <Star className="size-3 fill-current text-warning" />
            </span>
          )}
        </div>
        <div className="font-mono text-[10px] text-muted">
          Phạt: {cell.penalty}&apos;
        </div>
      </div>
    );
  }

  // Chưa AC nhưng có nộp sai (hoặc có CE)
  if (cell.wrongAttempts > 0 || cell.ceCount > 0) {
    return (
      <div
        className={cn(
          "mx-auto inline-flex min-w-[104px] flex-col items-center rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 transition-all",
          isSpotlight && "scale-105 ring-2 ring-danger",
        )}
      >
        <div className="font-mono text-xs font-bold text-danger">
          {cell.wrongAttempts > 0 ? `-${cell.wrongAttempts}` : "CE"}
        </div>
        <div className="text-[10px] text-muted">
          {cell.ceCount > 0 ? `+${cell.ceCount} CE (0 phạt)` : "0 phút phạt"}
        </div>
      </div>
    );
  }

  // Chưa từng nộp
  return <span className="font-mono text-xs text-subtle">—</span>;
}
