"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  Clock,
  Lock,
  Medal,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { PROBLEMS, STARTER_CODE } from "@/lib/mock/problems";
import { SUBMISSIONS } from "@/lib/mock/judge";
import { isOpen, phaseAt, useMockContests, useMockNow } from "@/lib/mock/contest-session";
import {
  DIFFICULTY_LABEL,
  LANGUAGES,
  VERDICT_LABEL,
  type Contest,
  type Language,
  type Problem,
  type Submission,
  type TestCaseResult,
  type Verdict,
} from "@/lib/types";
import { formatHMS } from "@/lib/utils";
import { APP_ENV } from "@/lib/config/env";
import { useApp } from "@/context/app-context";
import { useLiveSession } from "@/components/live/live-session";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented, Tabs } from "@/components/ui/tabs";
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
  type JudgeExecutionState,
  type SampleRunItem,
} from "./judge-console";

type IdeMode = "practice" | "contest";
type LeftPanelTab = "statement" | "subs" | "notes";

const SIMULATED_VERDICTS: Verdict[] = ["AC", "WA", "TLE", "RE", "MLE", "CE"];
const INITIAL_CONTEST_SECONDS = 1 * 3600 + 24 * 60 + 10;

const FILE_EXT: Record<Language, string> = {
  cpp20: "main.cpp",
  python311: "main.py",
  java17: "Main.java",
  go122: "main.go",
  node20: "main.js",
};

export function IdeWorkspace({ problem, contest, secondsLeft, onContestSubmit, onLargePaste, onPlayback, contestHistory }: {
  problem: Problem;
  contest?: Contest;
  secondsLeft?: number;
  contestHistory?: Submission[];
  onLargePaste?: (lines: number) => void;
  onPlayback?: (code: string, language: Language, event?: "Run" | "Submit") => void;
  onContestSubmit?: (submission: Submission, failAt: number, delayMs: number) => void;
}) {
  const router = useRouter();
  const { userName, tenant } = useApp();
  const { session, api } = useLiveSession();
  const { contests } = useMockContests(tenant.slug);
  const now = useMockNow();
  const { toast } = useToast();

  const [mode, setMode] = useState<IdeMode>(contest ? "contest" : "practice");
  const [contestSeconds, setContestSeconds] = useState<number>(
    contest ? Math.min(INITIAL_CONTEST_SECONDS, contest.durationMinutes * 60) : INITIAL_CONTEST_SECONDS,
  );
  const aiPanelRef = useRef<HTMLDivElement>(null);
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("statement");
  const [notes, setNotes] = useState<string>("");

  const [language, setLanguage] = useState<Language>("python311");
  const [code, setCode] = useState<string>(() => STARTER_CODE.python311 ?? "");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [simulatedVerdict, setSimulatedVerdict] = useState<Verdict>(() =>
    problem.myStatus && problem.myStatus !== "TRIED" ? problem.myStatus : "AC",
  );

  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("sample");
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(() => problem.samples[0]?.input ?? "");

  const [sessionSubmissions, setSessionSubmissions] = useState<Submission[]>([]);
  const [execution, setExecution] = useState<JudgeExecutionState>({ kind: "idle" });

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const submissionSeqRef = useRef<number>(784600);

  const activeContestId = contest?.id ?? "icpc-mock-2026";
  const activeExam = contests.some((item) => now && item.problemIds.includes(problem.id) &&
    (item.registrations?.includes(userName) || item.entrants?.includes(userName)) && isOpen(phaseAt(item, now)));
  const aiTutorLocked = mode === "contest" || !tenant.features.aiTutor || activeExam;

  const getDraftKey = useCallback(
    (lang: Language) =>
      `cj.draft:${tenant.slug}:${userName}:${contest?.id ?? "practice"}:${problem.id}:${lang}`,
    [tenant.slug, userName, contest?.id, problem.id],
  );

  useEffect(() => {
    const saved = localStorage.getItem(getDraftKey(language));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCode(saved ?? STARTER_CODE[language] ?? "");
  }, [getDraftKey, language]);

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
    if (mode !== "contest" || secondsLeft !== undefined) return;
    const interval = setInterval(() => {
      setContestSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [mode, secondsLeft]);

  const problemSubmissions = useMemo(() => {
    const historical = contestHistory ?? SUBMISSIONS.filter((s) => s.problemId === problem.id);
    const known = new Set(sessionSubmissions.map((item) => item.id));
    return [...sessionSubmissions, ...historical.filter((item) => !known.has(item.id))];
  }, [problem.id, sessionSubmissions, contestHistory]);

  const lastVerdict: Verdict | undefined =
    sessionSubmissions[0]?.verdict ??
    (problem.myStatus && problem.myStatus !== "TRIED" ? problem.myStatus : problemSubmissions[0]?.verdict);

  const isContestExpired = mode === "contest" && (secondsLeft ?? contestSeconds) <= 0;
  const isBusy =
    execution.kind === "running-sample" ||
    (execution.kind === "submitting" && execution.phase !== "DONE");

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    onPlayback?.(nextCode, language);
    localStorage.setItem(getDraftKey(language), nextCode);
    setDraftSavedAt(
      new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    );
  };

  const handleLanguageChange = (nextLang: Language) => {
    setLanguage(nextLang);
    const saved = localStorage.getItem(getDraftKey(nextLang));
    setCode(saved ?? (STARTER_CODE[nextLang] ?? ""));
  };

  const handleResetCode = () => {
    const starter = STARTER_CODE[language] ?? "";
    setCode(starter);
    localStorage.removeItem(getDraftKey(language));
    setDraftSavedAt(null);
    toast({
      title: "Đã đặt lại code mẫu khởi tạo",
      description: `Khôi phục template mặc định cho ${LANGUAGES.find((l) => l.id === language)?.label}.`,
      tone: "info",
    });
  };

  const handleLoadSubmissionCode = (sourceCode: string, lang: Language) => {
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

  const handleRunSample = () => {
    clearAllTimers();
    onPlayback?.(code, language, "Run");
    setConsoleTab("result");
    setExecution({ kind: "running-sample" });

    if (session) {
      const sample =
        selectedSampleIdx >= 0
          ? problem.samples[selectedSampleIdx]
          : undefined;
      const stdin = selectedSampleIdx === -1 ? customInput : (sample?.input ?? problem.samples[0]?.input ?? "");
      api<{ verdict: string; stdout?: string; stderr?: string; timeMs?: number; compileError?: string }>(
        "/judge/run",
        "POST",
        { language, sourceCode: code, stdin },
      )
        .then((res) => {
          if (res.verdict === "CE" || res.compileError) {
            setExecution({
              kind: "sample-done",
              verdict: "CE",
              compileError: res.compileError || res.stderr || "Compile Error",
              cases: [],
            });
            return;
          }
          const actualOut = (res.stdout ?? "").trim();
          const expectedOut = sample?.output?.trim();
          const passed = expectedOut !== undefined ? actualOut === expectedOut : res.verdict === "AC" || !res.stderr;
          setExecution({
            kind: "sample-done",
            verdict: (res.verdict as Verdict) || (passed ? "AC" : "WA"),
            cases: [
              {
                label: selectedSampleIdx === -1 ? "Custom Input" : `Test ${selectedSampleIdx + 1}`,
                input: stdin,
                stdout: res.stdout || res.stderr || "",
                expected: sample?.output,
                passed,
                timeMs: res.timeMs ?? 12,
              },
            ],
          });
        })
        .catch((err) => {
          setExecution({
            kind: "sample-done",
            verdict: "RE",
            cases: [
              {
                label: "Backend Judge",
                input: stdin,
                stdout: err instanceof Error ? err.message : "Lỗi gọi /api/v1/judge/run",
                passed: false,
                timeMs: 0,
              },
            ],
          });
        });
      return;
    }

    const t = setTimeout(() => {
      if (simulatedVerdict === "CE") {
        setExecution({
          kind: "sample-done",
          verdict: "CE",
          compileError: buildCompileErrorLog(language),
          cases: [],
        });
        return;
      }

      const sampleCases: SampleRunItem[] = problem.samples.map((s, idx) => {
        const failThisSample = simulatedVerdict === "WA" && idx === problem.samples.length - 1;
        return {
          label: `Test ${idx + 1}`,
          input: s.input,
          stdout: failThisSample ? "[]" : s.output,
          expected: s.output,
          passed: !failThisSample,
          timeMs: 11 + idx * 4,
        };
      });

      const trimmedCustom = customInput.trim();
      const matchesExistingSample = problem.samples.some((s) => s.input.trim() === trimmedCustom);
      if (selectedSampleIdx === -1 && trimmedCustom && !matchesExistingSample) {
        sampleCases.push({
          label: "Custom Input",
          input: customInput,
          stdout: problem.samples[0]?.output ?? "1 2",
          expected: undefined,
          passed: true,
          timeMs: 14,
        });
      }

      setExecution({
        kind: "sample-done",
        verdict: simulatedVerdict,
        cases: sampleCases,
      });
    }, 650);

    timersRef.current.push(t);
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

    onPlayback?.(code, language, "Submit");
    const submittedIso = new Date().toISOString();
    const nextSubId = contest ? crypto.randomUUID() : String(++submissionSeqRef.current);
    const isAcm = (contest?.scoringType ?? problem.scoringType) === "ACM_ICPC";
    const failAt = simulatedVerdict === "AC" ? totalTests + 1 : getDeterministicFailTest(simulatedVerdict, totalTests);
    const stopAt = isAcm && simulatedVerdict !== "AC" ? failAt : totalTests;
    onContestSubmit?.({
      id: nextSubId, problemId: problem.id, problemTitle: problem.title,
      contestId: contest?.id, userName, language, verdict: simulatedVerdict,
      submittedAt: submittedIso, sourceCode: code, totalTests,
    }, failAt, simulatedVerdict === "CE" ? 400 : 800 + stopAt * 350);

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
                : `Dừng tại test #${failAt}/${totalTests}. ${aiTutorLocked ? "" : "Xem gợi ý từ AI Tutor bên phải."}`,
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
              ĐANG THI: {contest?.title ?? "ICPC Mock Contest 2026"}
            </span>
            <Badge tone={isContestExpired ? "danger" : "warning"} className="font-mono">
              <Clock className="size-3" />
              {isContestExpired ? "Hết giờ" : formatHMS(secondsLeft ?? contestSeconds)}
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

          <div className="relative ml-1 hidden md:block">
            <select
              aria-label="Chuyển nhanh bài tập"
              value={problem.id}
              onChange={(e) => router.push(`/problems/${e.target.value}`)}
              className="h-8 cursor-pointer appearance-none rounded-lg border border-line bg-card pr-7 pl-2.5 text-xs font-medium text-muted outline-none hover:border-line-strong hover:text-fg"
            >
              {PROBLEMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}. {p.title} ({DIFFICULTY_LABEL[p.difficulty]})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-subtle" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {APP_ENV.IS_DEMO_MODE && !contest && (
            <Segmented<IdeMode>
              size="sm"
              value={mode}
              onChange={(nextMode) => {
                setMode(nextMode);
                if (nextMode === "contest") {
                  toast({
                    title: "Đã bật Chế độ đang thi (Proctoring Active)",
                    description: "AI Tutor bị khóa và hệ thống ghi nhận TAB_SWITCH / LARGE_PASTE.",
                    tone: "warning",
                  });
                }
              }}
              items={[
                { value: "practice", label: "Luyện tập" },
                { value: "contest", label: "Đang thi" },
              ]}
            />
          )}

          <span className="hidden rounded-lg bg-surface px-2.5 py-1.5 text-xs text-muted sm:inline-block">
            {draftSavedAt ? `Đã lưu lúc ${draftSavedAt}` : "Đã lưu bản nháp"}
          </span>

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
        </div>
      </div>

      {/* 3-Column IDE Workspace (Statement | Dark Editor + Console | AI Tutor) */}
      {mode === "practice" && activeExam &&
        <p role="status" className="rounded border border-warning p-3">AI Tutor tạm khóa vì bài này thuộc kỳ thi bạn đang tham gia.</p>}
      <div className={!aiTutorLocked ? "grid items-start gap-4 xl:grid-cols-[340px_1fr_340px]" : "grid items-start gap-4 xl:grid-cols-[340px_1fr]"}>
        {/* COLUMN 1: Problem Statement / Submissions / Notes */}
        <Card className="flex min-h-[660px] flex-col overflow-hidden">
          <Tabs<LeftPanelTab>
            value={leftTab}
            onChange={setLeftTab}
            items={[
              { value: "statement", label: "Đề bài" },
              { value: "subs", label: "Lịch sử nộp" },
              { value: "notes", label: "Ghi chú" },
            ]}
          />
          <div className="max-h-[610px] flex-1 overflow-y-auto">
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
          </div>
        </Card>

        {/* COLUMN 2: Dark Slate Monaco Editor + Bottom Run/Judge Console */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="overflow-hidden rounded-2xl border border-[#1e3142] bg-[#0f1922] shadow-sm">
            {/* Dark Editor Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2e3d] bg-[#14222e] px-4 py-2.5">
              <span className="font-mono text-xs font-medium text-slate-200">{FILE_EXT[language]}</span>

              <div className="flex items-center gap-2">
                {APP_ENV.IS_DEMO_MODE && (
                  <select
                    aria-label="Giả lập verdict"
                    value={simulatedVerdict}
                    onChange={(e) => setSimulatedVerdict(e.target.value as Verdict)}
                    className="h-7 cursor-pointer rounded-md border border-[#2a4256] bg-[#0f1922] px-2 font-mono text-[11px] font-semibold text-[#5eead4] outline-none"
                  >
                    {SIMULATED_VERDICTS.map((v) => (
                      <option key={v} value={v}>
                        Mock: {v}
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
              onLargePaste={onLargePaste}
              readOnly={isContestExpired}
            />

            {/* Dark Editor Footer */}
            <div className="flex items-center justify-between border-t border-[#1d2e3d] bg-[#14222e] px-4 py-1.5 font-mono text-[11px] text-slate-400">
              <span>{LANGUAGES.find((l) => l.id === language)?.label} · UTF-8</span>
              <span>Docker Sandbox Isolated</span>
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
              onAskAiTutor={aiTutorLocked ? undefined : () => aiPanelRef.current?.scrollIntoView({ block: "nearest" })}
            />
          </Card>
        </div>

        {/* COLUMN 3: Dedicated AI Tutor Panel (matches Figma Screen 2) */}
        {!aiTutorLocked && <div ref={aiPanelRef}><Card className="flex min-h-[660px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <div className="flex items-center gap-2">
              {aiTutorLocked ? (
                <Lock className="size-4 text-danger" />
              ) : (
                <Sparkles className="size-4 text-primary" />
              )}
              <div>
                <div className="text-sm font-bold text-fg">AI Tutor</div>
                <div className="text-[11px] text-muted">Hiểu lỗi sai, không chỉ sửa code.</div>
              </div>
            </div>
            <Badge tone={aiTutorLocked ? "danger" : "primary"} className="font-mono text-[10px]">
              {aiTutorLocked ? "LOCKED" : "BETA"}
            </Badge>
          </div>

          <div className="max-h-[600px] flex-1 overflow-y-auto">
            <AiTutorTab
              problem={problem}
              language={language}
              code={code}
              lastVerdict={lastVerdict}
              contestMode={false}
              onSwitchToPractice={() => setMode("practice")}
            />
          </div>
        </Card></div>}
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
