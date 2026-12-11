"use client";

import {
  CheckCircle2,
  Clock,
  Cpu,
  Info,
  Loader2,
  Sparkles,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  VERDICT_LABEL,
  type Problem,
  type TestCaseResult,
  type Verdict,
} from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/misc";
import { Tabs } from "@/components/ui/tabs";

export type ConsoleTab = "sample" | "result";

export interface SampleRunItem {
  label: string;
  input: string;
  stdout: string;
  expected?: string;
  passed: boolean;
  timeMs: number;
}

export type JudgeExecutionState =
  | { kind: "idle" }
  | { kind: "running-sample" }
  | {
      kind: "sample-done";
      verdict: Verdict;
      compileError?: string;
      cases: SampleRunItem[];
    }
  | {
      kind: "submitting";
      phase: "PENDING" | "RUNNING" | "DONE";
      targetVerdict: Verdict;
      tests: TestCaseResult[];
      finalVerdict?: Verdict;
      timeMs?: number;
      memoryKb?: number;
      failedAt?: number;
      compileError?: string;
      runtimeError?: string;
      ioiScore?: number;
    };

export function JudgeConsole({
  problem,
  activeTab,
  onTabChange,
  selectedSampleIdx,
  onSelectSampleIdx,
  customInput,
  onCustomInputChange,
  execution,
  onAskAiTutor,
}: {
  problem: Problem;
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  selectedSampleIdx: number; // -1 = Custom Input
  onSelectSampleIdx: (idx: number) => void;
  customInput: string;
  onCustomInputChange: (val: string) => void;
  execution: JudgeExecutionState;
  onAskAiTutor?: () => void;
}) {
  const activeSample = selectedSampleIdx >= 0 ? problem.samples[selectedSampleIdx] : undefined;

  return (
    <div className="flex flex-col border-t border-line bg-card">
      <Tabs<ConsoleTab>
        value={activeTab}
        onChange={onTabChange}
        className="bg-surface/70"
        items={[
          {
            value: "sample",
            label: "Test mẫu / Custom Input",
            icon: <Terminal />,
          },
          {
            value: "result",
            label: "Kết quả chấm",
            badge:
              execution.kind === "running-sample" ? (
                <Badge tone="primary" className="px-1.5 py-0 text-[10px]">
                  RUN...
                </Badge>
              ) : execution.kind === "submitting" ? (
                <VerdictBadge
                  verdict={
                    execution.phase === "DONE"
                      ? (execution.finalVerdict ?? execution.targetVerdict)
                      : execution.phase
                  }
                  className="px-1.5 py-0 text-[10px]"
                />
              ) : execution.kind === "sample-done" ? (
                <Badge tone={execution.compileError ? "danger" : "success"} className="px-1.5 py-0 text-[10px]">
                  {execution.compileError ? "CE" : "Sample"}
                </Badge>
              ) : undefined,
          },
        ]}
      />

      <div className="min-h-[225px] p-3.5">
        {activeTab === "sample" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {problem.samples.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onSelectSampleIdx(idx);
                      onCustomInputChange(problem.samples[idx].input);
                    }}
                    className={cn(
                      "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                      selectedSampleIdx === idx
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "border-line bg-surface text-muted hover:text-fg",
                    )}
                  >
                    Mẫu #{idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onSelectSampleIdx(-1)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
                    selectedSampleIdx === -1
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-line bg-surface text-muted hover:text-fg",
                  )}
                >
                  Custom Input
                </button>
              </div>
              <span className="text-[11px] text-subtle">
                Nhấn <b className="text-fg">▶ Run</b> để thực thi với dữ liệu bên dưới
              </span>
            </div>

            <div className={cn("grid gap-3", activeSample ? "sm:grid-cols-2" : "grid-cols-1")}>
              <div>
                <label className="label">Stdin (Dữ liệu đầu vào có thể chỉnh sửa)</label>
                <textarea
                  rows={4}
                  value={customInput}
                  onChange={(e) => {
                    onSelectSampleIdx(-1);
                    onCustomInputChange(e.target.value);
                  }}
                  placeholder="Nhập dữ liệu đầu vào tùy chỉnh..."
                  className="input font-mono text-xs leading-relaxed"
                />
              </div>
              {activeSample && (
                <div>
                  <label className="label">Expected Output (Đáp án mẫu #{selectedSampleIdx + 1})</label>
                  <pre className="min-h-[94px] rounded-lg border border-line bg-surface p-3 font-mono text-xs leading-relaxed text-success">
                    {activeSample.output}
                  </pre>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab Kết quả chấm */
          <div>
            {execution.kind === "idle" && (
              <div className="flex min-h-[190px] flex-col items-center justify-center gap-2 text-center">
                <Terminal className="size-6 text-subtle" />
                <div className="text-sm font-medium text-fg">Sẵn sàng biên dịch &amp; thực thi trong Docker Sandbox</div>
                <p className="max-w-md text-xs leading-relaxed text-muted">
                  Chọn <b>▶ Run</b> để kiểm tra nhanh với test mẫu (không lưu lịch sử, không tính penalty) hoặc{" "}
                  <b>⬆ Submit</b> để chấm chính thức trên <b>{problem.hiddenTestCount} test ẩn</b>.
                </p>
              </div>
            )}

            {execution.kind === "running-sample" && (
              <div className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 rounded-xl border border-line bg-surface/60 px-4 text-center animate-shimmer">
                <Loader2 className="size-6 animate-spin text-primary" />
                <div className="text-sm font-medium text-fg">
                  Đang biên dịch &amp; chạy thử test mẫu trong container cô lập...
                </div>
                <div className="font-mono text-xs text-muted">
                  docker run --rm --network=none --cpus=1 --memory={problem.memoryLimitMb}m
                </div>
              </div>
            )}

            {execution.kind === "sample-done" && (
              <div className="space-y-3 animate-fade-in">
                {execution.compileError ? (
                  <>
                    <div className="flex items-center gap-2">
                      <VerdictBadge verdict="CE" />
                      <span className="text-xs font-semibold text-danger">
                        Lỗi biên dịch khi chạy thử (Compilation Error)
                      </span>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-danger/30 bg-danger/8 p-3 font-mono text-xs leading-relaxed text-danger">
                      {execution.compileError}
                    </pre>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={execution.cases.every((c) => c.passed) ? "success" : "warning"}
                          className="font-mono"
                        >
                          {execution.cases.every((c) => c.passed)
                            ? "Khớp đáp án mẫu"
                            : "Khác đáp án trên test mẫu"}
                        </Badge>
                        <span className="text-xs text-muted">
                          Đã thực thi {execution.cases.length} test mẫu / Custom Input
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {execution.cases.map((c, idx) => (
                        <div key={idx} className="rounded-lg border border-line bg-surface p-2.5 text-xs">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                              {c.passed ? (
                                <CheckCircle2 className="size-3.5 text-success" />
                              ) : (
                                <XCircle className="size-3.5 text-danger" />
                              )}
                              {c.label}
                            </span>
                            <span className="font-mono text-[11px] text-muted">{c.timeMs} ms</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                            <div className="rounded border border-line bg-card p-2">
                              <div className="mb-0.5 text-[10px] text-subtle">stdout</div>
                              <pre className={cn("overflow-x-auto", c.passed ? "text-success" : "text-danger")}>
                                {c.stdout}
                              </pre>
                            </div>
                            <div className="rounded border border-line bg-card p-2">
                              <div className="mb-0.5 text-[10px] text-subtle">expected</div>
                              <pre className="overflow-x-auto text-fg">{c.expected ?? "(Tùy chỉnh)"}</pre>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <Callout tone="info" icon={<Info />}>
                  Chế độ <b>▶ Run</b> chỉ thực thi trên test mẫu / Custom Input, <b>không lưu lịch sử nộp bài</b> và{" "}
                  <b>không cộng phút phạt (Penalty)</b> trong kỳ thi. Lưu ý: vượt qua test mẫu kích thước nhỏ vẫn có thể
                  bị <b>TLE / WA / MLE</b> trên bộ {problem.hiddenTestCount} test ẩn khi Submit.
                </Callout>
              </div>
            )}

            {execution.kind === "submitting" && (
              <div className="space-y-3 animate-fade-in">
                {/* Banner trạng thái: PENDING -> RUNNING -> FINAL VERDICT */}
                {execution.phase === "PENDING" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line-strong px-3.5 py-2.5 animate-shimmer">
                    <div className="flex items-center gap-2.5">
                      <VerdictBadge verdict="PENDING" />
                      <span className="font-mono text-xs font-medium text-fg">
                        PENDING (202 Accepted · Hàng đợi #3)
                      </span>
                    </div>
                    <span className="text-xs text-muted">Đang cấp phát Judge Worker Container...</span>
                  </div>
                )}

                {execution.phase === "RUNNING" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <VerdictBadge verdict="RUNNING" />
                      <span className="text-xs font-medium text-fg">
                        Đang chấm tuần tự {problem.hiddenTestCount} test ẩn trong Sandbox...
                      </span>
                    </div>
                    <span className="font-mono text-xs text-primary">
                      {execution.tests.filter((t) => t.status === "AC").length}/{problem.hiddenTestCount} test đã qua
                    </span>
                  </div>
                )}

                {execution.phase === "DONE" && execution.finalVerdict && (
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5",
                      execution.finalVerdict === "AC"
                        ? "border-success/35 bg-success/10"
                        : execution.finalVerdict === "TLE" || execution.finalVerdict === "MLE"
                          ? "border-warning/35 bg-warning/10"
                          : "border-danger/35 bg-danger/10",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <VerdictBadge verdict={execution.finalVerdict} />
                      <span className="text-sm font-semibold text-fg">
                        {VERDICT_LABEL[execution.finalVerdict]}
                      </span>
                      {execution.failedAt &&
                        execution.finalVerdict !== "AC" &&
                        execution.finalVerdict !== "CE" &&
                        problem.scoringType === "ACM_ICPC" && (
                          <Badge tone="warning" className="font-mono text-[11px]">
                            Dừng sớm ACM tại test #{execution.failedAt}
                          </Badge>
                        )}
                      {execution.ioiScore != null && problem.scoringType === "IOI" && (
                        <Badge tone="accent" className="font-mono text-[11px]">
                          Điểm IOI: {execution.ioiScore}/100
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {execution.timeMs != null && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-fg">
                          <Clock className="size-3.5 text-info" />
                          {execution.timeMs} ms
                        </span>
                      )}
                      {execution.memoryKb != null && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-fg">
                          <Cpu className="size-3.5 text-accent" />
                          {formatNumber(execution.memoryKb)} KB
                        </span>
                      )}
                      {execution.finalVerdict !== "AC" && onAskAiTutor && (
                        <Button size="sm" variant="primary" onClick={onAskAiTutor}>
                          <Sparkles className="size-3.5" />
                          Hỏi AI Tutor về lỗi này
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Compile / Runtime Error Log */}
                {execution.compileError && (
                  <pre className="overflow-x-auto rounded-lg border border-danger/30 bg-danger/8 p-3 font-mono text-xs leading-relaxed text-danger">
                    {execution.compileError}
                  </pre>
                )}
                {execution.runtimeError && (
                  <pre className="overflow-x-auto rounded-lg border border-danger/30 bg-danger/8 p-3 font-mono text-xs leading-relaxed text-danger">
                    {execution.runtimeError}
                  </pre>
                )}

                {/* Lưới hộp test ẩn (Test Boxes) */}
                {!execution.compileError && (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                      <span>
                        Tiến trình {problem.hiddenTestCount} test ẩn (Input/Output ẩn hoàn toàn)
                      </span>
                      {execution.tests.some((t) => t.status === "SKIPPED") && (
                        <span className="font-mono text-warning">
                          SKIPPED = Dừng sớm ACM (tiết kiệm tài nguyên Worker)
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8">
                      {execution.tests.map((tc) => (
                        <div
                          key={tc.index}
                          className={cn(
                            "flex flex-col items-center justify-center rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-all",
                            tc.status === "PENDING" && "border-line bg-surface text-subtle",
                            tc.status === "RUNNING" &&
                              "animate-pulse-soft border-primary bg-primary/15 font-semibold text-primary",
                            tc.status !== "PENDING" &&
                              tc.status !== "RUNNING" &&
                              tc.status !== "SKIPPED" &&
                              "animate-pop-in",
                            tc.status === "AC" && "border-success/35 bg-success/12 font-semibold text-success",
                            (tc.status === "WA" || tc.status === "RE") &&
                              "border-danger/40 bg-danger/15 font-bold text-danger",
                            (tc.status === "TLE" || tc.status === "MLE") &&
                              "border-warning/40 bg-warning/15 font-bold text-warning",
                            tc.status === "SKIPPED" &&
                              "border-dashed border-line bg-elevated/35 text-subtle",
                          )}
                        >
                          <span>#{tc.index}</span>
                          <span className="text-[10px]">
                            {tc.status === "SKIPPED" ? "SKIP" : tc.status === "PENDING" ? "···" : tc.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
