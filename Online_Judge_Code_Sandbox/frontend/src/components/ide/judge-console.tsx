"use client";

import { useState } from "react";
import { Clock, Cpu, Info, Loader2, Sparkles, Terminal } from "lucide-react";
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

export type DryRunStatus = "OK" | "CE" | "TLE" | "MLE" | "RE" | "SYSTEM_ERROR";
export type DryRunCaseStatus = DryRunStatus | "AC" | "WA";

function hiddenTestStatusLabel(status: TestCaseResult["status"]) {
  switch (status) {
    case "AC": return "Đạt · AC";
    case "WA": return "Sai · WA";
    case "TLE": return "Quá thời gian · TLE";
    case "MLE": return "Vượt bộ nhớ · MLE";
    case "RE": return "Lỗi chạy · RE";
    case "SKIPPED": return "Chưa chạy · SKIP";
    case "RUNNING": return "Đang chạy";
    default: return "Đang chờ";
  }
}

export interface DryRunCaseResult {
  index: number;
  input: string;
  expectedOutput?: string;
  stdout: string;
  stderr?: string;
  status: DryRunCaseStatus;
  timeMs: number;
  memoryKb: number;
  sandboxMode?: "docker" | "local";
}

export type JudgeExecutionState =
  | { kind: "idle" }
  | { kind: "running-sample" }
  | {
      kind: "sample-done";
      status: DryRunCaseStatus;
      cases: DryRunCaseResult[];
      timeMs: number;
      memoryKb: number;
      sandboxMode?: "docker" | "local";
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
  problem: Pick<Problem, "samples" | "hiddenTestCount" | "scoringType">;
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
  const [selectedResultCase, setSelectedResultCase] = useState(0);
  const resultCase = execution.kind === "sample-done"
    ? execution.cases[Math.min(selectedResultCase, Math.max(0, execution.cases.length - 1))]
    : undefined;
  const hiddenTests = execution.kind === "submitting" ? execution.tests : [];
  const passedHiddenTests = hiddenTests.filter((test) => test.status === "AC").length;
  const skippedHiddenTests = hiddenTests.filter((test) => test.status === "SKIPPED").length;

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
                <Badge tone={execution.status === "AC" || execution.status === "OK" ? "success" : execution.status === "WA" ? "warning" : "danger"} className="px-1.5 py-0 text-[10px]">
                  {execution.status}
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
                <div className="text-sm font-medium text-fg">Sẵn sàng biên dịch &amp; thực thi trong Sandbox cô lập</div>
                <p className="max-w-md text-xs leading-relaxed text-muted">
                  Chọn <b>▶ Run</b> với test mẫu để chạy toàn bộ test của đề (không lưu lịch sử, không tính penalty) hoặc{" "}
                  <b>⬆ Submit</b> để chấm chính thức trên <b>{problem.hiddenTestCount} test ẩn</b>.
                </p>
              </div>
            )}

            {execution.kind === "running-sample" && (
              <div className="flex min-h-[190px] flex-col items-center justify-center gap-2.5 rounded-xl border border-line bg-surface/60 px-4 text-center animate-shimmer">
                <Loader2 className="size-6 animate-spin text-primary" />
                <div className="text-sm font-medium text-fg">
                  Đang biên dịch &amp; chạy code trong Sandbox cô lập...
                </div>
                <div className="text-xs text-muted">Kết quả sẽ xuất hiện ở đây sau khi chương trình kết thúc.</div>
              </div>
            )}

            {execution.kind === "sample-done" && (
              <div className="space-y-3 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <Badge tone={execution.status === "AC" || execution.status === "OK" ? "success" : execution.status === "WA" ? "danger" : "danger"} className="font-mono">
                      {execution.status === "AC" ? "Accepted" : execution.status === "WA" ? "Wrong Answer" : execution.status === "OK" ? "Chạy thành công" : execution.status}
                    </Badge>
                    {execution.status !== "AC" && execution.status !== "WA" && execution.status !== "OK" && (
                      <span className="text-xs font-semibold text-danger">
                        {getDryRunErrorTitle(execution.status, resultCase?.stderr)}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-muted">
                    Runtime: {execution.timeMs} ms
                    {execution.memoryKb > 0 && ` · ${formatNumber(Math.round(execution.memoryKb / 1024))} MB`}
                    {execution.sandboxMode && ` · ${execution.sandboxMode === "docker" ? "Docker" : "Local"}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-b border-line pb-2" role="tablist" aria-label="Test case đã chạy">
                  {execution.cases.map((testCase, idx) => {
                    const passed = testCase.status === "AC" || testCase.status === "OK";
                    return (
                      <button
                        key={testCase.index}
                        type="button"
                        role="tab"
                        aria-selected={selectedResultCase === idx}
                        onClick={() => setSelectedResultCase(idx)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                          selectedResultCase === idx ? "border-line-strong bg-elevated text-fg" : "border-transparent text-muted hover:bg-surface hover:text-fg",
                        )}
                      >
                        <span className={cn("size-2 rounded-full", passed ? "bg-success" : testCase.status === "WA" ? "bg-danger" : "bg-warning")} />
                        Case {testCase.index} · {testCase.status === "AC" || testCase.status === "WA" ? testCase.status : passed ? "OK" : testCase.status}
                      </button>
                    );
                  })}
                </div>

                {resultCase && (
                  <div className={cn("grid gap-3", resultCase.expectedOutput !== undefined ? "lg:grid-cols-3" : "grid-cols-2")}>
                    <OutputPanel title="Input" value={resultCase.input} tone="neutral" />
                    <OutputPanel
                      title="Output"
                      value={resultCase.stdout || resultCase.stderr || ""}
                      tone={resultCase.status === "AC" || resultCase.status === "OK" ? "success" : "danger"}
                    />
                    {resultCase.expectedOutput !== undefined && (
                      <OutputPanel title="Expected" value={resultCase.expectedOutput} tone="neutral" />
                    )}
                  </div>
                )}

                <Callout tone="info" icon={<Info />}>
                  Chế độ <b>▶ Run</b> chạy toàn bộ test của đề khi chọn test mẫu; hệ thống hiển thị Input, Output,
                  Expected và trạng thái từng case. Chạy Custom Input chỉ chạy dữ liệu bạn nhập. Run <b>không lưu lịch sử
                  nộp bài</b> và <b>không cộng phút phạt (Penalty)</b> trong kỳ thi.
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

                {/* Chỉ hiện số thứ tự và verdict; không gửi input/output test ẩn về giao diện. */}
                {!execution.compileError && (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-fg">Kết quả từng test ẩn</span>
                        {execution.phase === "DONE" && execution.finalVerdict !== "CE" && (
                          <Badge tone={passedHiddenTests === problem.hiddenTestCount ? "success" : "warning"}>
                            {passedHiddenTests}/{problem.hiddenTestCount} đạt
                          </Badge>
                        )}
                        <span>Chỉ hiện trạng thái; dữ liệu test được giữ kín.</span>
                      </div>
                      {execution.tests.some((t) => t.status === "SKIPPED") && (
                        <span className="font-mono text-warning">
                          {skippedHiddenTests} test chưa chạy do ACM dừng sớm
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8">
                      {execution.tests.map((tc) => (
                        <div
                          key={tc.index}
                          aria-label={`Test ẩn #${tc.index}: ${hiddenTestStatusLabel(tc.status)}`}
                          title={`Test ẩn #${tc.index} · ${hiddenTestStatusLabel(tc.status)}. Input và output được giữ kín.`}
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
                            {tc.status === "PENDING" || tc.status === "RUNNING"
                              ? (tc.status === "RUNNING" ? "ĐANG CHẠY" : "CHỜ")
                              : tc.status === "SKIPPED" ? "BỎ QUA" : tc.status}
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

function getDryRunErrorTitle(status: DryRunStatus, stderr?: string) {
  if (status === "CE" || (status === "RE" && /SyntaxError|IndentationError|Syntax error/i.test(stderr ?? ""))) {
    return "Lỗi cú pháp hoặc biên dịch";
  }
  if (status === "TLE") return "Chương trình vượt quá thời gian cho phép";
  if (status === "MLE") return "Chương trình vượt quá bộ nhớ cho phép";
  if (status === "RE") return "Lỗi khi chạy chương trình";
  return "Không thể khởi chạy môi trường chấm";
}

function OutputPanel({ title, value, tone }: { title: string; value: string; tone: "success" | "danger" | "neutral" }) {
  const color = tone === "success" ? "text-success" : tone === "danger" ? "text-danger" : "text-fg";
  return (
    <div className="rounded-lg border border-line bg-surface p-3">
      <div className="mb-1.5 text-[11px] font-semibold text-muted">{title}</div>
      <pre className={cn("max-h-48 min-h-12 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed", color)}>
        {value || "(Chương trình không in ra output)"}
      </pre>
    </div>
  );
}
