"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronLeft,
  Clock,
  GripVertical,
  Lock,
  Medal,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { CODE_TEMPLATES } from "@/lib/code-templates";
import {
  LANGUAGES,
  VERDICT_LABEL,
  type Contest,
  type Language,
  type ProblemDetailData,
  type Submission,
  type TestCaseResult,
  type Verdict,
} from "@/lib/types";
import { formatHMS } from "@/lib/utils";
import { APP_ENV } from "@/lib/config/env";
import { judgeApi } from "@/lib/api/services/judge.api";
import { useApp } from "@/context/app-context";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import {
  buildCompileErrorLog,
  buildRuntimeErrorLog,
  getDeterministicFailTest,
  getLanguageMonaco,
} from "@/components/submissions/submission-utils";
import { IdeCodeEditor } from "./code-editor";
import { ProblemStatementTab } from "./problem-statement-tab";
import { ProblemSubmissionsTab } from "./problem-submissions-tab";
import { AiTutorTab } from "./ai-tutor-tab";
import {
  JudgeConsole,
  type ConsoleTab,
  type DryRunCaseResult,
  type DryRunCaseStatus,
  type JudgeExecutionState,
} from "./judge-console";

type IdeMode = "practice" | "contest";
type LeftPanelTab = "statement" | "subs" | "notes" | "ai";

const SIMULATED_VERDICTS: Verdict[] = ["AC", "WA", "TLE", "RE", "MLE", "CE"];
const INITIAL_CONTEST_SECONDS = 1 * 3600 + 24 * 60 + 10;

const FILE_EXT: Record<Language, string> = {
  cpp20: "main.cpp",
  python311: "main.py",
  java17: "Main.java",
  go122: "main.go",
  node20: "main.js",
};

export function IdeWorkspace({ problem, contest }: { problem: ProblemDetailData; contest?: Contest }) {
  const { userName, tenant } = useApp();
  const { toast } = useToast();

  const [mode, setMode] = useState<IdeMode>(contest ? "contest" : "practice");
  const [contestSeconds, setContestSeconds] = useState<number>(
    contest ? Math.min(INITIAL_CONTEST_SECONDS, contest.durationMinutes * 60) : INITIAL_CONTEST_SECONDS,
  );
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("statement");
  const [problemPaneRatio, setProblemPaneRatio] = useState(0.5);
  const [notes, setNotes] = useState<string>("");

  const [language, setLanguage] = useState<Language>("python311");
  const [code, setCode] = useState<string>(() => CODE_TEMPLATES.python311);
  const [simulatedVerdict, setSimulatedVerdict] = useState<Verdict>("AC");

  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("sample");
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(() => problem.samples[0]?.input ?? "");

  const [sessionSubmissions, setSessionSubmissions] = useState<Submission[]>([]);
  const [execution, setExecution] = useState<JudgeExecutionState>({ kind: "idle" });

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const isResizingRef = useRef(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const submissionSeqRef = useRef<number>(784600);
  const codeByLanguageRef = useRef<Partial<Record<Language, string>>>({ python311: CODE_TEMPLATES.python311 });

  const activeContestId = contest?.id ?? "";

  useEffect(() => {
    const scopeKey = contest?.id ?? "practice";
    const legacyPrefix = `cj.draft:v2:${tenant.slug}:${scopeKey}:${problem.id}:`;
    const accountScopedSuffix = `:${tenant.slug}:${scopeKey}:${problem.id}:`;
    const clearPersistedCode = () => {
      try {
        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
          const key = localStorage.key(index);
          if (key && (key.startsWith(legacyPrefix) || (key.startsWith("cj.draft:v3:") && key.includes(accountScopedSuffix)))) {
            localStorage.removeItem(key);
          }
        }
      } catch {
        // Code remains session-only even when browser storage is unavailable.
      }
    };

    clearPersistedCode();
    return clearPersistedCode;
  }, [contest?.id, problem.id, tenant.slug]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  useEffect(() => {
    if (mode !== "contest") return;
    const interval = setInterval(() => {
      setContestSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [mode]);

  useEffect(() => {
    if (mode !== "contest") return;
    const handleWindowBlur = () => {
      toast({
        title: "TAB_SWITCH đã được ghi nhận",
        description: "Sự kiện rời cửa sổ thi đã gửi về Proctoring Telemetry.",
        tone: "warning",
      });
    };
    window.addEventListener("blur", handleWindowBlur);
    return () => window.removeEventListener("blur", handleWindowBlur);
  }, [mode, toast]);

  const problemSubmissions = sessionSubmissions;

  const lastVerdict: Verdict | undefined = sessionSubmissions[0]?.verdict;

  const isContestExpired = mode === "contest" && contestSeconds === 0;
  const isBusy =
    execution.kind === "running-sample" ||
    (execution.kind === "submitting" && execution.phase !== "DONE");

  const handleCodeChange = (nextCode: string) => {
    codeByLanguageRef.current[language] = nextCode;
    setCode(nextCode);
  };

  const handleLanguageChange = (nextLang: Language) => {
    codeByLanguageRef.current[language] = code;
    setLanguage(nextLang);
    const nextCode = codeByLanguageRef.current[nextLang] ?? CODE_TEMPLATES[nextLang];
    codeByLanguageRef.current[nextLang] = nextCode;
    setCode(nextCode);
  };

  const handleResetCode = () => {
    const starter = CODE_TEMPLATES[language];
    codeByLanguageRef.current[language] = starter;
    setCode(starter);
    toast({
      title: "Đã đặt lại code mẫu khởi tạo",
      description: `Khôi phục template mặc định cho ${LANGUAGES.find((l) => l.id === language)?.label}.`,
      tone: "info",
    });
  };

  const handleLoadSubmissionCode = (sourceCode: string, lang: Language) => {
    codeByLanguageRef.current[language] = code;
    codeByLanguageRef.current[lang] = sourceCode;
    setLanguage(lang);
    setCode(sourceCode);
    toast({
      title: "Đã nạp mã nguồn vào Editor",
      description: "Bạn có thể chỉnh sửa tiếp và chạy thử ngay.",
      tone: "info",
    });
  };

  const handleUseCustomInput = (sampleInput: string) => {
    setSelectedSampleIdx(-1);
    setCustomInput(sampleInput);
    setConsoleTab("sample");
    toast({ title: "Đã đưa dữ liệu mẫu vào Custom Input", tone: "info" });
  };

  const handleStatementResizeStart = (event: PointerEvent<HTMLDivElement>) => {
    if (!workspaceRef.current) return;
    isResizingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    handleStatementResizeMove(event);
  };

  const handleStatementResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isResizingRef.current) return;
    const bounds = workspaceRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const nextRatio = (event.clientX - bounds.left - 5) / (bounds.width - 10);
    setProblemPaneRatio(Math.min(0.68, Math.max(0.32, nextRatio)));
  };

  const stopStatementResize = () => {
    isResizingRef.current = false;
  };

  const adjustProblemPaneRatio = (delta: number) =>
    setProblemPaneRatio((ratio) => Math.min(0.68, Math.max(0.32, ratio + delta)));

  const handleRunSample = async () => {
    clearAllTimers();
    setConsoleTab("result");
    setExecution({ kind: "running-sample" });
    try {
      const inputs: Array<{ index: number; input: string; sampleIndex?: number; customInput?: string }> = selectedSampleIdx >= 0 && problem.samples.length > 0
        ? problem.samples.map((sample, index) => ({ index: index + 1, input: sample.input, sampleIndex: index }))
        : [{ index: 1, input: customInput, customInput }];
      const cases: DryRunCaseResult[] = [];

      for (const test of inputs) {
        try {
          const result = await judgeApi.runCode({
            problemId: problem.id,
            language,
            sourceCode: code,
            ...(test.sampleIndex !== undefined
              ? { sampleIndex: test.sampleIndex }
              : { customInput: test.customInput }),
          }, { tenantSlug: tenant.slug });
          cases.push({
            index: test.index,
            input: test.input,
            expectedOutput: result.expectedOutput,
            stdout: result.stdout,
            stderr: result.stderr,
            status: result.status === "OK" && result.matched === true
              ? "AC"
              : result.status === "OK" && result.matched === false
                ? "WA"
                : result.status,
            timeMs: result.timeMs,
            memoryKb: result.memoryKb,
            sandboxMode: result.sandboxMode,
          });
          if (result.status !== "OK") break;
        } catch (cause) {
          cases.push({
            index: test.index,
            input: test.input,
            stdout: "",
            stderr: cause instanceof Error ? cause.message : "Không thể kết nối tới Judge Sandbox.",
            status: "SYSTEM_ERROR",
            timeMs: 0,
            memoryKb: 0,
          });
          break;
        }
      }

      const failure = cases.find((test) => test.status !== "AC" && test.status !== "WA" && test.status !== "OK");
      const hasExpectedOutput = cases.some((test) => test.expectedOutput !== undefined);
      const status: DryRunCaseStatus = failure?.status ?? (hasExpectedOutput
        ? cases.every((test) => test.status === "AC") ? "AC" : "WA"
        : cases.every((test) => test.status === "OK") ? "OK" : "SYSTEM_ERROR");
      setExecution({
        kind: "sample-done",
        status,
        cases,
        timeMs: cases.reduce((total, test) => total + test.timeMs, 0),
        memoryKb: Math.max(0, ...cases.map((test) => test.memoryKb)),
        sandboxMode: cases.find((test) => test.sandboxMode)?.sandboxMode,
      });
    } catch (cause) {
      setExecution({
        kind: "sample-done",
        status: "SYSTEM_ERROR",
        cases: [{
          index: 1,
          input: selectedSampleIdx >= 0 ? problem.samples[selectedSampleIdx]?.input ?? "" : customInput,
          stdout: "",
          stderr: cause instanceof Error ? cause.message : "Không thể kết nối tới Judge Sandbox.",
          status: "SYSTEM_ERROR",
          timeMs: 0,
          memoryKb: 0,
        }],
        timeMs: 0,
        memoryKb: 0,
      });
    }
  };

  const handleSubmitSolution = () => {
    if (isContestExpired) {
      toast({
        title: "Kỳ thi đã hết thời gian nộp bài",
        description: "Hệ thống đã khóa cổng Submit theo đồng hồ Server.",
        tone: "danger",
      });
      return;
    }
    clearAllTimers();
    setConsoleTab("result");

    const totalTests = problem.hiddenTestCount;
    const initialTests: TestCaseResult[] = Array.from({ length: totalTests }, (_, idx) => ({
      index: idx + 1,
      status: "PENDING",
    }));

    setExecution({
      kind: "submitting",
      phase: "PENDING",
      targetVerdict: simulatedVerdict,
      tests: initialTests,
    });

    const submittedIso = new Date().toISOString();
    const nextSubId = String(++submissionSeqRef.current);

    if (simulatedVerdict === "CE") {
      const ceTimer = setTimeout(() => {
        const compileLog = buildCompileErrorLog(language);
        const skippedTests: TestCaseResult[] = initialTests.map((tc) => ({
          ...tc,
          status: "SKIPPED",
        }));

        setExecution({
          kind: "submitting",
          phase: "DONE",
          targetVerdict: "CE",
          tests: skippedTests,
          finalVerdict: "CE",
          compileError: compileLog,
        });

        setSessionSubmissions((prev) => [
          {
            id: nextSubId,
            problemId: problem.id,
            problemTitle: problem.title,
            contestId: mode === "contest" ? activeContestId : undefined,
            userName,
            language,
            verdict: "CE",
            submittedAt: submittedIso,
            totalTests,
            compileLog,
            sourceCode: code,
          },
          ...prev,
        ]);

        toast({
          title: `Kết quả chấm #${nextSubId}: CE`,
          description: "Trình biên dịch báo lỗi cú pháp.",
          tone: "danger",
        });
      }, 400);

      timersRef.current.push(ceTimer);
      return;
    }

    const isAcm = problem.scoringType === "ACM_ICPC";
    const failAt =
      simulatedVerdict === "AC"
        ? totalTests + 1
        : getDeterministicFailTest(simulatedVerdict, totalTests);
    const stopAt = isAcm && simulatedVerdict !== "AC" ? failAt : totalTests;

    const startRunningTimer = setTimeout(() => {
      setExecution((prev) =>
        prev.kind === "submitting"
          ? {
              ...prev,
              phase: "RUNNING",
              tests: prev.tests.map((tc, i) => (i === 0 ? { ...tc, status: "RUNNING" } : tc)),
            }
          : prev,
      );
    }, 300);
    timersRef.current.push(startRunningTimer);

    for (let step = 1; step <= stopAt; step++) {
      const stepTimer = setTimeout(() => {
        const isLastStep = step === stopAt;

        setExecution((prev) => {
          if (prev.kind !== "submitting") return prev;

          const updatedTests: TestCaseResult[] = prev.tests.map((tc) => {
            if (tc.index < step) return tc;
            if (tc.index === step) {
              const testStatus =
                simulatedVerdict === "AC" || step < failAt ? "AC" : simulatedVerdict;
              return {
                index: tc.index,
                status: testStatus,
                timeMs: testStatus === "TLE" ? problem.timeLimitMs : 18 + step * 5,
                memoryKb: testStatus === "MLE" ? problem.memoryLimitMb * 1024 : 8400 + step * 110,
              };
            }
            if (!isLastStep && tc.index === step + 1) {
              return { ...tc, status: "RUNNING" };
            }
            if (isLastStep && isAcm && simulatedVerdict !== "AC" && tc.index > stopAt) {
              return { index: tc.index, status: "SKIPPED" };
            }
            return tc;
          });

          if (!isLastStep) {
            return { ...prev, phase: "RUNNING", tests: updatedTests };
          }

          const finalTimeMs =
            simulatedVerdict === "TLE" ? problem.timeLimitMs : simulatedVerdict === "AC" ? 32 : 124;
          const finalMemoryKb =
            simulatedVerdict === "MLE" ? problem.memoryLimitMb * 1024 : 14200;
          const passedTests = updatedTests.filter((t) => t.status === "AC").length;
          const ioiScore =
            problem.scoringType === "IOI"
              ? simulatedVerdict === "AC"
                ? 100
                : Math.round((passedTests / totalTests) * 100)
              : undefined;

          return {
            ...prev,
            phase: "DONE",
            tests: updatedTests,
            finalVerdict: simulatedVerdict,
            timeMs: finalTimeMs,
            memoryKb: finalMemoryKb,
            failedAt: simulatedVerdict === "AC" ? undefined : failAt,
            runtimeError: simulatedVerdict === "RE" ? buildRuntimeErrorLog(language) : undefined,
            ioiScore,
          };
        });

        if (isLastStep) {
          const finalTimeMs =
            simulatedVerdict === "TLE" ? problem.timeLimitMs : simulatedVerdict === "AC" ? 32 : 124;
          const finalMemoryKb =
            simulatedVerdict === "MLE" ? problem.memoryLimitMb * 1024 : 14200;

          setSessionSubmissions((prev) => [
            {
              id: nextSubId,
              problemId: problem.id,
              problemTitle: problem.title,
              contestId: mode === "contest" ? activeContestId : undefined,
              userName,
              language,
              verdict: simulatedVerdict,
              timeMs: finalTimeMs,
              memoryKb: finalMemoryKb,
              submittedAt: submittedIso,
              failedAt: simulatedVerdict === "AC" ? undefined : failAt,
              totalTests,
              runtimeLog: simulatedVerdict === "RE" ? buildRuntimeErrorLog(language) : undefined,
              sourceCode: code,
            },
            ...prev,
          ]);

          toast({
            title: `Lượt nộp #${nextSubId}: ${simulatedVerdict} — ${VERDICT_LABEL[simulatedVerdict]}`,
            description:
              simulatedVerdict === "AC"
                ? `Xuất sắc! Vượt qua toàn bộ ${totalTests}/${totalTests} test ẩn (${finalTimeMs} ms).`
                : `Dừng tại test #${failAt}/${totalTests}. Xem gợi ý từ AI Tutor bên phải.`,
            tone:
              simulatedVerdict === "AC"
                ? "success"
                : simulatedVerdict === "TLE" || simulatedVerdict === "MLE"
                  ? "warning"
                  : "danger",
          });
        }
      }, 300 + step * 160);

      timersRef.current.push(stepTimer);
    }
  };

  return (
    <div className="space-y-3">
      {/* Contest Active Banner */}
      {mode === "contest" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/6 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-danger">
              ĐANG THI: {contest?.title ?? "Kỳ thi"}
            </span>
            <Badge tone={isContestExpired ? "danger" : "warning"} className="font-mono">
              <Clock className="size-3" />
              {isContestExpired ? "Hết giờ" : formatHMS(contestSeconds)}
            </Badge>
            {contest && (
              <div className="flex items-center gap-1">
                {contest.problemIds.map((pid, idx) => (
                  <Link
                    key={pid}
                    href={`/problems/${pid}?contestId=${contest.id}`}
                    className={
                      pid === problem.id
                        ? "rounded-md bg-primary px-2 py-0.5 font-mono text-[11px] font-bold text-white"
                        : "rounded-md border border-line bg-card px-2 py-0.5 font-mono text-[11px] text-muted hover:text-fg"
                    }
                  >
                    {String.fromCharCode(65 + idx)}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="danger" dot>
              <ShieldAlert className="size-3" /> Proctoring
            </Badge>
            <Badge tone="neutral">
              <Lock className="size-3 text-danger" /> AI Tutor khóa
            </Badge>
            <Link
              href={`/contests/${activeContestId}/scoreboard`}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1 font-medium text-fg hover:border-primary/40"
            >
              <Medal className="size-3.5 text-warning" /> Bảng xếp hạng
            </Link>
          </div>
        </div>
      )}

      {/* Top IDE Breadcrumb & Primary Actions Bar (matches Figma Screen 2) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/problems"
            className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg"
          >
            <ChevronLeft className="size-4" />
            Thư viện bài tập
          </Link>
          <span className="text-subtle">/</span>
          <span className="font-semibold text-fg">
            {problem.id}. {problem.title}
          </span>

        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!contest && <Badge tone="primary">Luyện tập</Badge>}

          <Button variant="secondary" size="md" onClick={handleRunSample} disabled={isBusy}>
            <Play className="size-3.5" />
            Chạy thử
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmitSolution}
            disabled={isBusy || isContestExpired}
          >
            <Upload className="size-3.5" />
            Nộp bài
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => setLeftTab("ai")}
          >
            <Sparkles className="size-3.5" />
            AI Tutor
          </Button>
        </div>
      </div>

      {/* LeetCode-style split workspace: statement left, IDE right. */}
      <div
        ref={workspaceRef}
        className="grid items-start gap-4 xl:h-[calc(100vh-17rem)] xl:min-h-[600px] xl:grid-cols-[var(--problem-left-track)_10px_var(--problem-right-track)] xl:gap-0"
        style={{
          "--problem-left-track": `${problemPaneRatio}fr`,
          "--problem-right-track": `${1 - problemPaneRatio}fr`,
        } as CSSProperties}
      >
        {/* COLUMN 1: Problem Statement / Submissions / Notes */}
        <Card className="flex min-h-[660px] flex-col overflow-hidden xl:h-full xl:min-h-0">
          <Tabs<LeftPanelTab>
            value={leftTab}
            onChange={setLeftTab}
            items={[
              { value: "statement", label: "Đề bài" },
              { value: "subs", label: "Lịch sử nộp" },
              { value: "notes", label: "Ghi chú" },
              { value: "ai", label: "AI Tutor" },
            ]}
          />
          <div className="min-h-0 flex-1 overflow-y-auto">
            {leftTab === "statement" && (
              <ProblemStatementTab problem={problem} onUseCustomInput={handleUseCustomInput} />
            )}
            {leftTab === "subs" && (
              <ProblemSubmissionsTab
                problem={problem}
                submissions={problemSubmissions}
                onLoadCode={handleLoadSubmissionCode}
              />
            )}
            {leftTab === "notes" && (
              <div className="p-4">
                <label className="label">Ghi chú cá nhân cho bài {problem.id}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={14}
                  placeholder="Ghi lại ý tưởng thuật toán, độ phức tạp O(N), các trường hợp biên..."
                  className="input resize-none font-sans text-xs leading-relaxed"
                />
              </div>
            )}
            {leftTab === "ai" && (
              <>
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="size-4 text-primary" />
                    AI Tutor
                  </div>
                  <Badge tone={mode === "contest" || !tenant.features.aiTutor ? "danger" : "primary"} className="font-mono text-[10px]">
                    {mode === "contest" || !tenant.features.aiTutor ? "LOCKED" : "BETA"}
                  </Badge>
                </div>
                <AiTutorTab
                  problem={problem}
                  language={language}
                  code={code}
                  lastVerdict={lastVerdict}
                  contestMode={mode === "contest"}
                  onSwitchToPractice={() => setMode("practice")}
                />
              </>
            )}
          </div>
        </Card>

        <div
          role="separator"
          aria-label="Thay đổi tỷ lệ giữa đề bài và IDE"
          aria-orientation="vertical"
          aria-valuemin={32}
          aria-valuemax={68}
          aria-valuenow={Math.round(problemPaneRatio * 100)}
          tabIndex={0}
          onPointerDown={handleStatementResizeStart}
          onPointerMove={handleStatementResizeMove}
          onPointerUp={stopStatementResize}
          onPointerCancel={stopStatementResize}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              adjustProblemPaneRatio(-0.02);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              adjustProblemPaneRatio(0.02);
            }
          }}
          title="Kéo để thay đổi tỷ lệ giữa đề bài và IDE"
          className="group hidden min-h-[600px] cursor-col-resize touch-none items-center justify-center xl:flex"
        >
          <GripVertical className="size-4 text-muted/60 transition-colors group-hover:text-primary group-focus-visible:text-primary" />
        </div>

        {/* COLUMN 2: Dark Slate Monaco Editor + Bottom Run/Judge Console */}
        <div className="flex min-w-0 flex-col gap-3 xl:h-full xl:min-h-0">
          <div className="overflow-hidden rounded-2xl border border-[#1e3142] bg-[#0f1922] shadow-sm">
            {/* Dark Editor Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2e3d] bg-[#14222e] px-4 py-2.5">
              <span className="font-mono text-xs font-medium text-slate-200">{FILE_EXT[language]}</span>

              <div className="flex items-center gap-2">
                {APP_ENV.IS_DEMO_MODE && (
                  <select
                    aria-label="Giả lập kết quả Submit (chỉ dùng trong demo)"
                    title="Chỉ mô phỏng kết quả nộp bài; nút Chạy thử thực thi code thật trong Sandbox."
                    value={simulatedVerdict}
                    onChange={(e) => setSimulatedVerdict(e.target.value as Verdict)}
                    className="h-7 cursor-pointer rounded-md border border-[#2a4256] bg-[#0f1922] px-2 font-mono text-[11px] font-semibold text-[#5eead4] outline-none"
                  >
                    {SIMULATED_VERDICTS.map((v) => (
                      <option key={v} value={v}>
                        Submit demo: {v}
                      </option>
                    ))}
                  </select>
                )}

                <div className="relative">
                  <select
                    aria-label="Ngôn ngữ lập trình"
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value as Language)}
                    className="h-7 cursor-pointer appearance-none rounded-md bg-transparent pr-6 pl-2 text-xs font-medium text-slate-300 outline-none hover:text-white"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id} className="bg-[#14222e] text-slate-100">
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                <button
                  type="button"
                  onClick={handleResetCode}
                  title="Khôi phục code mẫu"
                  className="cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="size-3.5" />
                </button>
              </div>
            </div>

            <IdeCodeEditor
              language={getLanguageMonaco(language)}
              value={code}
              onChange={handleCodeChange}
              contestMode={mode === "contest"}
            />

            {/* Dark Editor Footer */}
            <div className="flex items-center justify-between border-t border-[#1d2e3d] bg-[#14222e] px-4 py-1.5 font-mono text-[11px] text-slate-400">
              <span>{LANGUAGES.find((l) => l.id === language)?.label} · UTF-8</span>
              <span>Sandbox Isolated</span>
            </div>
          </div>

          {/* Bottom Console Card */}
          <Card className="overflow-hidden">
            <JudgeConsole
              problem={problem}
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              selectedSampleIdx={selectedSampleIdx}
              onSelectSampleIdx={setSelectedSampleIdx}
              customInput={customInput}
              onCustomInputChange={setCustomInput}
              execution={execution}
              onAskAiTutor={() => {}}
            />
          </Card>
        </div>
      </div>

      {/* Slim Bottom Sandbox Status Bar (matches Figma Screen 2) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" />
            Sandbox sẵn sàng
          </span>
          <span className="text-subtle">·</span>
          <span>Mạng bị vô hiệu hóa</span>
          <span className="text-subtle">·</span>
          <span>Tự hủy sau khi chạy</span>
        </div>
        <div className="font-mono text-[11px] text-subtle">
          Giới hạn: 1 CPU / {problem.memoryLimitMb} MB / {(problem.timeLimitMs / 1000).toFixed(1).replace(".", ",")} s
        </div>
      </div>
    </div>
  );
}
