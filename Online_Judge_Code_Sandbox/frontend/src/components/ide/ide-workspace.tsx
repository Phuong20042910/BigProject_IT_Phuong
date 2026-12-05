"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  History,
  Lock,
  Medal,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { PROBLEMS, STARTER_CODE } from "@/lib/mock/problems";
import { SUBMISSIONS } from "@/lib/mock/judge";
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
type LeftPanelTab = "statement" | "subs" | "ai";

const SIMULATED_VERDICTS: Verdict[] = ["TLE", "AC", "WA", "RE", "MLE", "CE"];
const INITIAL_CONTEST_SECONDS = 1 * 3600 + 24 * 60 + 10; // 01:24:10

export function IdeWorkspace({ problem, contest }: { problem: Problem; contest?: Contest }) {
  const router = useRouter();
  const { userName, tenant } = useApp();
  const { toast } = useToast();

  const [mode, setMode] = useState<IdeMode>(contest ? "contest" : "practice");
  const [contestSeconds, setContestSeconds] = useState<number>(
    contest ? Math.min(INITIAL_CONTEST_SECONDS, contest.durationMinutes * 60) : INITIAL_CONTEST_SECONDS,
  );
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("statement");

  const [language, setLanguage] = useState<Language>("cpp20");
  const [code, setCode] = useState<string>(() => STARTER_CODE.cpp20 ?? "");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [simulatedVerdict, setSimulatedVerdict] = useState<Verdict>(() =>
    problem.myStatus && problem.myStatus !== "TRIED" ? problem.myStatus : "TLE",
  );

  const [consoleTab, setConsoleTab] = useState<ConsoleTab>("sample");
  const [selectedSampleIdx, setSelectedSampleIdx] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(() => problem.samples[0]?.input ?? "");

  const [sessionSubmissions, setSessionSubmissions] = useState<Submission[]>([]);
  const [execution, setExecution] = useState<JudgeExecutionState>({ kind: "idle" });

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const submissionSeqRef = useRef<number>(784600);

  const activeContestId = contest?.id ?? "icpc-mock-2026";
  const aiTutorLocked = mode === "contest" || !tenant.features.aiTutor;

  const getDraftKey = useCallback(
    (lang: Language) =>
      `cj.draft:${tenant.slug}:${contest?.id ?? "practice"}:${problem.id}:${lang}`,
    [tenant.slug, contest?.id, problem.id],
  );

  // Khôi phục draft từ localStorage sau khi mount hoặc khi đổi ngôn ngữ/bài
  useEffect(() => {
    const saved = localStorage.getItem(getDraftKey(language));
    if (saved !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- khôi phục draft một lần theo key
      setCode(saved);
    }
  }, [getDraftKey, language]);

  // Tự động chuyển khỏi tab AI Tutor nếu bị khóa (vào Contest hoặc Tenant tắt AI Tutor)
  useEffect(() => {
    if (aiTutorLocked && leftTab === "ai") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- bảo vệ không ở lại tab bị khóa
      setLeftTab("statement");
    }
  }, [aiTutorLocked, leftTab]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // Đồng hồ đếm ngược khi đang ở Chế độ đang thi (01:24:10)
  useEffect(() => {
    if (mode !== "contest") return;
    const interval = setInterval(() => {
      setContestSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [mode]);

  // Ghi nhận sự kiện rời cửa sổ thi (TAB_SWITCH Proctoring Telemetry)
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

  // Gộp danh sách bài nộp trong phiên hiện tại + mock SUBMISSIONS của bài này
  const problemSubmissions = useMemo(() => {
    const historical = SUBMISSIONS.filter((s) => s.problemId === problem.id);
    return [...sessionSubmissions, ...historical];
  }, [problem.id, sessionSubmissions]);

  const lastVerdict: Verdict | undefined =
    sessionSubmissions[0]?.verdict ??
    (problem.myStatus && problem.myStatus !== "TRIED" ? problem.myStatus : problemSubmissions[0]?.verdict);

  const isContestExpired = mode === "contest" && contestSeconds === 0;
  const isBusy =
    execution.kind === "running-sample" ||
    (execution.kind === "submitting" && execution.phase !== "DONE");

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    localStorage.setItem(getDraftKey(language), nextCode);
    setDraftSavedAt(
      new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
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

  // ▶ Run: chạy thử test mẫu (~700ms), không lưu lịch sử, không tính penalty
  const handleRunSample = () => {
    clearAllTimers();
    setConsoleTab("result");
    setExecution({ kind: "running-sample" });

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
          label: `Ví dụ mẫu #${idx + 1}`,
          input: s.input,
          stdout: failThisSample ? "-1" : s.output,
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
    }, 700);

    timersRef.current.push(t);
  };

  // ⬆ Submit: xếp hàng PENDING -> chạy từng test ẩn (~180ms/test) -> kết luận & lưu lịch sử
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

    // Trường hợp lỗi biên dịch CE: dừng ngay sau bước biên dịch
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

        const newSub: Submission = {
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
        };
        setSessionSubmissions((prev) => [newSub, ...prev]);

        toast({
          title: `Kết quả chấm #${nextSubId}: CE (Compilation Error)`,
          description: "Trình biên dịch báo lỗi cú pháp. Xem chi tiết tại khung Kết quả chấm.",
          tone: "danger",
        });
      }, 420);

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
    }, 340);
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

            // Đánh dấu test kế tiếp đang RUNNING nếu chưa kết thúc
            if (!isLastStep && tc.index === step + 1) {
              return { ...tc, status: "RUNNING" };
            }

            // Nếu đã chạm điểm dừng sớm của ACM -> các test còn lại thành SKIPPED
            if (isLastStep && isAcm && simulatedVerdict !== "AC" && tc.index > stopAt) {
              return { index: tc.index, status: "SKIPPED" };
            }

            return tc;
          });

          if (!isLastStep) {
            return {
              ...prev,
              phase: "RUNNING",
              tests: updatedTests,
            };
          }

          const finalTimeMs =
            simulatedVerdict === "TLE"
              ? problem.timeLimitMs
              : simulatedVerdict === "AC"
                ? 76
                : simulatedVerdict === "WA"
                  ? 142
                  : simulatedVerdict === "MLE"
                    ? 235
                    : 94;

          const finalMemoryKb =
            simulatedVerdict === "MLE"
              ? problem.memoryLimitMb * 1024
              : simulatedVerdict === "AC"
                ? 9420
                : 12480;

          const passedTests = updatedTests.filter((t) => t.status === "AC").length;
          const ioiScore =
            problem.scoringType === "IOI"
              ? simulatedVerdict === "AC"
                ? 100
                : Math.round((passedTests / totalTests) * 100)
              : undefined;

          const runtimeError =
            simulatedVerdict === "RE" ? buildRuntimeErrorLog(language) : undefined;

          return {
            ...prev,
            phase: "DONE",
            tests: updatedTests,
            finalVerdict: simulatedVerdict,
            timeMs: finalTimeMs,
            memoryKb: finalMemoryKb,
            failedAt: simulatedVerdict === "AC" ? undefined : failAt,
            runtimeError,
            ioiScore,
          };
        });

        if (isLastStep) {
          const finalTimeMs =
            simulatedVerdict === "TLE"
              ? problem.timeLimitMs
              : simulatedVerdict === "AC"
                ? 76
                : simulatedVerdict === "WA"
                  ? 142
                  : simulatedVerdict === "MLE"
                    ? 235
                    : 94;
          const finalMemoryKb =
            simulatedVerdict === "MLE"
              ? problem.memoryLimitMb * 1024
              : simulatedVerdict === "AC"
                ? 9420
                : 12480;

          const newSub: Submission = {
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
          };
          setSessionSubmissions((prev) => [newSub, ...prev]);

          toast({
            title: `Lượt nộp #${nextSubId}: ${simulatedVerdict} — ${VERDICT_LABEL[simulatedVerdict]}`,
            description:
              simulatedVerdict === "AC"
                ? `Xuất sắc! Vượt qua toàn bộ ${totalTests}/${totalTests} test ẩn (${finalTimeMs} ms).`
                : isAcm
                  ? `Dừng sớm ACM tại test #${failAt}/${totalTests}. Bạn có thể hỏi AI Tutor để xem gợi ý.`
                  : `Đạt ${failAt - 1}/${totalTests} test ẩn theo thể thức IOI.`,
            tone:
              simulatedVerdict === "AC"
                ? "success"
                : simulatedVerdict === "TLE" || simulatedVerdict === "MLE"
                  ? "warning"
                  : "danger",
          });
        }
      }, 340 + step * 180);

      timersRef.current.push(stepTimer);
    }
  };

  return (
    <div className="space-y-3">
      {/* Banner cảnh báo đỏ/vàng khi bật Chế độ đang thi */}
      {mode === "contest" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/45 bg-gradient-to-r from-danger/18 via-warning/12 to-danger/15 px-4 py-2.5 text-xs shadow-lg shadow-danger/10 animate-fade-in">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-danger">
              🔴 ĐANG THI: {contest?.title ?? "ICPC Mock Contest 2026"}
            </span>
            <Badge tone={isContestExpired ? "danger" : "warning"} className="font-mono">
              <Clock className="size-3" />
              {isContestExpired ? "Đã hết giờ (00:00:00)" : `Còn lại: ${formatHMS(contestSeconds)}`}
            </Badge>
            {contest && (
              <div className="flex flex-wrap items-center gap-1">
                {contest.problemIds.map((pid, idx) => {
                  const label = String.fromCharCode(65 + idx);
                  const active = pid === problem.id;
                  return (
                    <Link
                      key={pid}
                      href={`/problems/${pid}?contestId=${contest.id}`}
                      className={
                        active
                          ? "rounded-md border border-primary bg-primary/20 px-2 py-0.5 font-mono text-[11px] font-bold text-primary"
                          : "rounded-md border border-line bg-card/70 px-2 py-0.5 font-mono text-[11px] text-muted hover:border-line-strong hover:text-fg"
                      }
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="danger" dot>
              <ShieldAlert className="size-3" />
              Proctoring đang bật
            </Badge>
            <Badge tone="neutral">
              <Lock className="size-3 text-danger" />
              AI Tutor bị khóa
            </Badge>
            <Link
              href={`/contests/${activeContestId}/scoreboard`}
              className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-elevated px-2.5 py-1 font-medium text-fg transition-colors hover:border-primary/50"
            >
              <Medal className="size-3.5 text-warning" />
              Bảng xếp hạng
            </Link>
          </div>
        </div>
      )}

      {/* Header Bar của IDE */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/problems" className="text-muted transition-colors hover:text-fg">
            Bài tập
          </Link>
          <ChevronRight className="size-4 text-subtle" />
          <span className="font-semibold text-fg">
            {problem.id} · {problem.title}
          </span>

          {/* Quick problem switcher dropdown */}
          <div className="relative ml-1">
            <select
              aria-label="Chuyển nhanh bài tập"
              value={problem.id}
              onChange={(e) => router.push(`/problems/${e.target.value}`)}
              className="h-8 cursor-pointer appearance-none rounded-lg border border-line bg-surface pr-7 pl-2.5 text-xs font-medium text-muted outline-none transition-colors hover:border-line-strong hover:text-fg focus:border-primary"
            >
              {PROBLEMS.map((p) => (
                <option key={p.id} value={p.id} className="bg-card text-fg">
                  {p.id} · {p.title} ({DIFFICULTY_LABEL[p.difficulty]})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-subtle" />
          </div>
        </div>

        {/* Toggle Chế độ luyện tập vs Chế độ đang thi (chỉ hiện ở Demo Mode) */}
        {APP_ENV.IS_DEMO_MODE && !contest && (
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<IdeMode>
              value={mode}
              onChange={(nextMode) => {
                setMode(nextMode);
                if (nextMode === "contest") {
                  toast({
                    title: "Đã bật Chế độ đang thi (Proctoring Active)",
                    description: "Rời tab (TAB_SWITCH) hoặc dán >= 8 dòng code (LARGE_PASTE) sẽ phát cảnh báo giám thị.",
                    tone: "warning",
                  });
                }
              }}
              items={[
                { value: "practice", label: "Chế độ luyện tập" },
                { value: "contest", label: "Chế độ đang thi" },
              ]}
            />
          </div>
        )}
      </div>

      {/* Split Layout: Left Panel (Đề bài / Bài nộp / AI Tutor) & Right Panel (Editor + Console) */}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {/* LEFT PANEL */}
        <Card className="flex min-h-[680px] flex-col overflow-hidden">
          <Tabs<LeftPanelTab>
            value={leftTab}
            onChange={setLeftTab}
            className="bg-surface/60"
            items={[
              {
                value: "statement",
                label: "Đề bài",
                icon: <BookOpen />,
              },
              {
                value: "subs",
                label: "Bài nộp",
                icon: <History />,
                badge: (
                  <Badge tone="neutral" className="px-1.5 py-0 font-mono text-[10px]">
                    {problemSubmissions.length}
                  </Badge>
                ),
              },
              {
                value: "ai",
                label: "AI Tutor",
                icon: aiTutorLocked ? <Lock className="text-danger" /> : <Sparkles className="text-primary" />,
                badge:
                  aiTutorLocked ? (
                    <Badge tone="danger" className="px-1.5 py-0 font-mono text-[10px]">
                      {mode === "contest" ? "403" : "OFF"}
                    </Badge>
                  ) : (
                    <Badge tone="primary" className="px-1.5 py-0 text-[10px]">
                      Socratic
                    </Badge>
                  ),
              },
            ]}
          />

          <div className="max-h-[640px] flex-1 overflow-y-auto">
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
            {leftTab === "ai" && (
              <AiTutorTab
                problem={problem}
                language={language}
                code={code}
                lastVerdict={lastVerdict}
                contestMode={mode === "contest"}
                onSwitchToPractice={() => setMode("practice")}
              />
            )}
          </div>
        </Card>

        {/* RIGHT PANEL */}
        <Card className="flex min-h-[680px] flex-col overflow-hidden">
          {/* IDE Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Language Selector */}
              <div className="relative">
                <select
                  aria-label="Ngôn ngữ lập trình"
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as Language)}
                  className="h-8 cursor-pointer appearance-none rounded-lg border border-line bg-card pr-7 pl-2.5 text-xs font-medium text-fg outline-none hover:border-line-strong focus:border-primary"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id} className="bg-card">
                      {l.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-subtle" />
              </div>

              {/* Giả lập kết quả chấm (chỉ hiện ở Demo Mode để reviewer kiểm thử đủ 6 Verdict) */}
              {APP_ENV.IS_DEMO_MODE && (
                <label className="flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/8 px-2.5 py-1 text-xs">
                  <span className="text-muted">Giả lập kết quả:</span>
                  <select
                    value={simulatedVerdict}
                    onChange={(e) => setSimulatedVerdict(e.target.value as Verdict)}
                    className="cursor-pointer bg-transparent font-mono text-xs font-bold text-primary outline-none"
                  >
                    {SIMULATED_VERDICTS.map((v) => (
                      <option key={v} value={v} className="bg-card font-sans text-fg">
                        {v} — {VERDICT_LABEL[v]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {draftSavedAt && (
                <span className="hidden text-[11px] text-subtle sm:inline">
                  Đã lưu {draftSavedAt}
                </span>
              )}
              <Button variant="ghost" size="sm" onClick={handleResetCode} title="Khôi phục code khởi tạo">
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
              <Button variant="secondary" size="sm" onClick={handleRunSample} disabled={isBusy}>
                ▶ Run
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSubmitSolution}
                disabled={isBusy || isContestExpired}
                title={isContestExpired ? "Đã hết thời gian nộp bài" : "Nộp bài chấm chính thức"}
              >
                ⬆ Submit
              </Button>
            </div>
          </div>

          {/* Monaco Code Editor */}
          <IdeCodeEditor
            language={getLanguageMonaco(language)}
            value={code}
            onChange={handleCodeChange}
            contestMode={mode === "contest"}
          />

          {/* Bottom Console */}
          <JudgeConsole
            problem={problem}
            activeTab={consoleTab}
            onTabChange={setConsoleTab}
            selectedSampleIdx={selectedSampleIdx}
            onSelectSampleIdx={setSelectedSampleIdx}
            customInput={customInput}
            onCustomInputChange={setCustomInput}
            execution={execution}
            onAskAiTutor={() => setLeftTab("ai")}
          />
        </Card>
      </div>
    </div>
  );
}
