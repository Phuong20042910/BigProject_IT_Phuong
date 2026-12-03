"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  FileArchive,
  FileText,
  Gauge,
  HardDrive,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { Badge, ProblemStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Callout, Progress, Table } from "@/components/ui/misc";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import {
  type AuthoringTestCase,
  BENCHMARK_METRICS,
  CHECKER_OPTIONS,
  type CheckerKind,
  INITIAL_TEST_CASES,
  LANGUAGE_MULTIPLIERS,
  MODEL_SOLUTION_PREVIEW,
  OFFICIAL_TOPIC_TAGS,
  TESTLIB_CHECKER_PREVIEW,
  UPLOADED_ZIP_BATCH,
  VISIBILITY_META,
} from "@/lib/mock/authoring";
import {
  type Difficulty,
  type Language,
  LANGUAGES,
  type Problem,
  type ProblemStatus,
  type ProblemVisibility,
  type ScoringType,
  type Subtask,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type EditorStep = "statement" | "limits" | "tests" | "checker" | "benchmark";

const DEFAULT_SUBTASKS: Subtask[] = [
  { id: 1, constraint: "N ≤ 100", tests: "#1–#6", points: 20 },
  { id: 2, constraint: "N ≤ 5.000", tests: "#7–#14", points: 30 },
  { id: 3, constraint: "N ≤ 10⁵", tests: "#15–#22", points: 50 },
];

export function ProblemEditor({ problem }: { problem: Problem }) {
  const { toast } = useToast();

  const [step, setStep] = useState<EditorStep>("statement");
  const [status, setStatus] = useState<ProblemStatus>(problem.status);

  // Bước 1: Đề bài
  const [title, setTitle] = useState(problem.title);
  const [difficulty, setDifficulty] = useState<Difficulty>(problem.difficulty);
  const [visibility, setVisibility] = useState<ProblemVisibility>(problem.visibility);
  const [tags, setTags] = useState<string[]>(problem.tags);
  const [tagInput, setTagInput] = useState("");
  const [statement, setStatement] = useState(problem.statement);
  const [inputSpec, setInputSpec] = useState(problem.inputSpec);
  const [outputSpec, setOutputSpec] = useState(problem.outputSpec);
  const [constraints, setConstraints] = useState(problem.constraints);

  // Bước 2: Giới hạn & Subtask
  const [timeLimitMs, setTimeLimitMs] = useState(problem.timeLimitMs);
  const [memoryLimitMb, setMemoryLimitMb] = useState(problem.memoryLimitMb);
  const [allowedLangs, setAllowedLangs] = useState<Language[]>([
    "cpp20",
    "java17",
    "python311",
    "go122",
    "node20",
  ]);
  const [scoringType, setScoringType] = useState<ScoringType>(problem.scoringType);
  const [subtasks, setSubtasks] = useState<Subtask[]>(
    problem.subtasks && problem.subtasks.length > 0 ? problem.subtasks : DEFAULT_SUBTASKS,
  );

  // Bước 3: Test case & Re-judge
  const [testCases, setTestCases] = useState<AuthoringTestCase[]>(INITIAL_TEST_CASES);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [zipUploaded, setZipUploaded] = useState(false);

  const [rejudgeRunning, setRejudgeRunning] = useState(false);
  const [rejudgeCount, setRejudgeCount] = useState(0);
  const [rejudgeDone, setRejudgeDone] = useState(false);

  // Bước 4: Special Judge (Checker)
  const [checkerKind, setCheckerKind] = useState<CheckerKind>(
    problem.id === "P002" ? "SPECIAL_JUDGE" : "IGNORE_WS",
  );
  const [checkerCode, setCheckerCode] = useState(TESTLIB_CHECKER_PREVIEW);

  // Bước 5: Benchmark & Gửi duyệt
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkedCount, setBenchmarkedCount] = useState(0);
  const [benchmarkDone, setBenchmarkDone] = useState(false);
  const [preChecks, setPreChecks] = useState<boolean[]>([true, true, true]);

  const uploadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rejudgeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const benchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (uploadTimerRef.current) clearTimeout(uploadTimerRef.current);
      if (rejudgeTimerRef.current) clearInterval(rejudgeTimerRef.current);
      if (benchTimerRef.current) clearInterval(benchTimerRef.current);
    };
  }, []);

  const totalSubtaskPoints = subtasks.reduce((acc, s) => acc + (Number(s.points) || 0), 0);
  const subtaskPointsValid = scoringType === "ACM_ICPC" || totalSubtaskPoints === 100;

  function handleAddTag(tagToAdd?: string) {
    const clean = (tagToAdd ?? tagInput).trim();
    if (!clean || tags.includes(clean)) {
      setTagInput("");
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagInput("");
  }

  function handleRemoveTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  function toggleLang(lang: Language) {
    setAllowedLangs((prev) =>
      prev.includes(lang) ? (prev.length > 1 ? prev.filter((l) => l !== lang) : prev) : [...prev, lang],
    );
  }

  function updateSubtask(index: number, patch: Partial<Subtask>) {
    setSubtasks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  }

  function addSubtaskRow() {
    setSubtasks((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        constraint: "N ≤ 10⁶",
        tests: `#${23 + prev.length}–#${26 + prev.length}`,
        points: 0,
      },
    ]);
  }

  function removeSubtaskRow(index: number) {
    if (subtasks.length <= 1) return;
    setSubtasks((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({ ...item, id: idx + 1 })),
    );
  }

  function handleSimulateZipUpload() {
    if (uploadingZip || zipUploaded) return;
    setUploadingZip(true);
    uploadTimerRef.current = setTimeout(() => {
      setUploadingZip(false);
      setZipUploaded(true);
      setTestCases((prev) => [...prev, ...UPLOADED_ZIP_BATCH]);
      toast({
        title: "Đã tải & băm SHA-256 gói testcases_v3.zip",
        description:
          "2 cặp file .in/.out mới (#23, #24) đã lưu bất biến lên bucket s3://cj-tests/ và đồng bộ manifest.",
        tone: "success",
      });
    }, 650);
  }

  function handleStartBulkRejudge() {
    if (rejudgeRunning) return;
    if (rejudgeTimerRef.current) clearInterval(rejudgeTimerRef.current);
    setRejudgeRunning(true);
    setRejudgeDone(false);
    setRejudgeCount(0);

    let current = 0;
    rejudgeTimerRef.current = setInterval(() => {
      current = Math.min(150, current + 25);
      setRejudgeCount(current);
      if (current >= 150) {
        if (rejudgeTimerRef.current) {
          clearInterval(rejudgeTimerRef.current);
          rejudgeTimerRef.current = null;
        }
        setRejudgeRunning(false);
        setRejudgeDone(true);
        toast({
          title: "Hoàn tất Chấm lại 150 bài nộp (Hàng đợi LOW)",
          description: "37 bài đổi từ WA → AC sau khi vá Test #12. Bảng xếp hạng đã tự động cập nhật!",
          tone: "success",
        });
      }
    }, 280);
  }

  function handleRunBenchmark() {
    if (benchmarkRunning) return;
    if (benchTimerRef.current) clearInterval(benchTimerRef.current);
    setBenchmarkRunning(true);
    setBenchmarkDone(false);
    setBenchmarkedCount(0);

    let count = 0;
    benchTimerRef.current = setInterval(() => {
      count += 2;
      if (count >= BENCHMARK_METRICS.length) {
        setBenchmarkedCount(BENCHMARK_METRICS.length);
        if (benchTimerRef.current) {
          clearInterval(benchTimerRef.current);
          benchTimerRef.current = null;
        }
        setBenchmarkRunning(false);
        setBenchmarkDone(true);
        toast({
          title: "Benchmark model_solution.cpp đạt 100% AC!",
          description: "Max time 0.35s / TL 1.0s · Biên an toàn ×2.9 ✓. Đã mở khóa nút Gửi Hội đồng duyệt.",
          tone: "success",
        });
      } else {
        setBenchmarkedCount(count);
      }
    }, 220);
  }

  function handleSubmitForReview() {
    if (!benchmarkDone) return;
    if (!subtaskPointsValid) {
      toast({
        title: "Tổng điểm Subtask chưa bằng 100",
        description: "Vui lòng kiểm tra lại Bước 2 để tổng điểm các Subtask đúng bằng 100 điểm.",
        tone: "danger",
      });
      setStep("limits");
      return;
    }
    setStatus("IN_REVIEW");
    toast({
      title: "Đã gửi đề bài lên Hội đồng duyệt (DRAFT → IN_REVIEW)",
      description: `"${title}" (${problem.id}) đã chuyển vào hàng đợi của Giám thị / Hội đồng chuyên môn.`,
      tone: "success",
    });
  }

  const allPreChecksDone = preChecks.every(Boolean);
  const canSubmitReview = benchmarkDone && allPreChecksDone && status !== "IN_REVIEW";

  return (
    <div className="space-y-6">
      {/* Thanh tiêu đề & lưu nháp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/setter"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-fg"
          >
            <ArrowLeft className="size-3.5" />
            Ngân hàng đề
          </Link>
          <span className="text-subtle">/</span>
          <span className="font-mono text-xs text-primary">{problem.id}</span>
          <ProblemStatusBadge status={status} />
          {benchmarkDone && <Badge tone="success">Benchmark ×2.9 ✓</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                title: "Đã lưu bản nháp đề bài",
                description: `Mọi thay đổi của "${title}" đã được ghi lại.`,
                tone: "info",
              })
            }
          >
            <Save className="size-3.5" />
            Lưu nháp
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!canSubmitReview}
            onClick={handleSubmitForReview}
            title={
              !benchmarkDone
                ? "Cần chạy Benchmark ở Bước 5 trước khi gửi duyệt"
                : undefined
            }
          >
            <Send className="size-3.5" />
            {status === "IN_REVIEW" ? "Đang chờ Hội đồng duyệt" : "Gửi Hội đồng duyệt"}
          </Button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Soạn thảo Đề thi: {title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Tác giả: <b className="text-fg">{problem.author}</b> · Hoàn tất tuần tự 5 bước kiểm định kỹ thuật trước khi xuất bản vào kỳ thi.
        </p>
      </div>

      {/* Thanh Tabs 5 bước */}
      <Card>
        <Tabs<EditorStep>
          value={step}
          onChange={setStep}
          items={[
            { value: "statement", label: "1. Đề bài", icon: <FileText /> },
            {
              value: "limits",
              label: "2. Giới hạn & Subtask",
              icon: <Sliders />,
              badge:
                scoringType === "IOI" ? (
                  <Badge tone={totalSubtaskPoints === 100 ? "success" : "danger"} className="px-1.5 py-0 text-[10px]">
                    {totalSubtaskPoints}đ
                  </Badge>
                ) : undefined,
            },
            {
              value: "tests",
              label: "3. Test case & Re-judge",
              icon: <FileArchive />,
              badge: (
                <Badge tone="neutral" className="px-1.5 py-0 text-[10px]">
                  {testCases.length}
                </Badge>
              ),
            },
            { value: "checker", label: "4. Special Judge (Checker)", icon: <Code2 /> },
            {
              value: "benchmark",
              label: "5. Benchmark & Gửi duyệt",
              icon: <Gauge />,
              badge: benchmarkDone ? (
                <Badge tone="success" className="px-1.5 py-0 text-[10px]">
                  Đạt
                </Badge>
              ) : undefined,
            },
          ]}
        />

        <CardBody className="p-5">
          {/* ==================== BƯỚC 1: ĐỀ BÀI ==================== */}
          {step === "statement" && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="label" htmlFor="ed-title">
                    Tiêu đề bài toán
                  </label>
                  <input
                    id="ed-title"
                    className="input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="ed-diff">
                    Độ khó phân loại
                  </label>
                  <select
                    id="ed-diff"
                    className="input"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  >
                    <option value="EASY">Dễ (EASY)</option>
                    <option value="MEDIUM">Trung bình (MEDIUM)</option>
                    <option value="HARD">Khó (HARD)</option>
                  </select>
                </div>
              </div>

              {/* Chọn Visibility kèm mô tả chi tiết */}
              <div>
                <span className="label">Phạm vi hiển thị (Problem Visibility)</span>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(Object.keys(VISIBILITY_META) as ProblemVisibility[]).map((vis) => {
                    const meta = VISIBILITY_META[vis];
                    const active = visibility === vis;
                    return (
                      <button
                        key={vis}
                        type="button"
                        onClick={() => setVisibility(vis)}
                        className={cn(
                          "rounded-xl border p-3.5 text-left transition-colors",
                          active
                            ? "border-primary bg-primary/10"
                            : "border-line bg-surface hover:border-line-strong",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-fg">{vis}</span>
                          {active && <Badge tone="primary">Đang chọn</Badge>}
                        </div>
                        <div className="mt-1 text-xs font-medium text-fg">{meta.badge}</div>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          {meta.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quản lý Tags */}
              <div>
                <span className="label">Nhãn chủ đề thuật toán (Tags)</span>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
                  {tags.map((tag) => (
                    <Badge key={tag} tone="primary" className="gap-1 py-1 pr-1.5 pl-2.5">
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="rounded p-0.5 hover:bg-primary/20"
                        aria-label={`Xóa nhãn ${tag}`}
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <input
                      className="h-7 rounded-md border border-line bg-bg px-2.5 text-xs text-fg outline-none focus:border-primary"
                      placeholder="Thêm nhãn mới..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                    />
                    <Button size="sm" variant="outline" onClick={() => handleAddTag()}>
                      <Plus className="size-3.5" />
                      Thêm
                    </Button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                  <span>Gợi ý nhanh:</span>
                  {OFFICIAL_TOPIC_TAGS.slice(0, 8)
                    .filter((t) => !tags.includes(t))
                    .map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleAddTag(t)}
                        className="rounded border border-line bg-surface px-2 py-0.5 text-[11px] hover:border-primary/50 hover:text-fg"
                      >
                        + {t}
                      </button>
                    ))}
                </div>
              </div>

              {/* Soạn thảo Markdown + Xem trước song song */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                      Soạn thảo Markdown
                    </span>
                    <span className="font-mono text-[11px] text-subtle">
                      Hỗ trợ **đậm**, `code`, công thức Unicode
                    </span>
                  </div>

                  <div>
                    <label className="label" htmlFor="ed-stmt">
                      Nội dung đề bài
                    </label>
                    <textarea
                      id="ed-stmt"
                      rows={5}
                      className="input font-mono text-xs leading-relaxed"
                      value={statement}
                      onChange={(e) => setStatement(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="ed-in">
                        Đặc tả Dữ liệu vào (Input)
                      </label>
                      <textarea
                        id="ed-in"
                        rows={3}
                        className="input font-mono text-xs"
                        value={inputSpec}
                        onChange={(e) => setInputSpec(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="ed-out">
                        Đặc tả Dữ liệu ra (Output)
                      </label>
                      <textarea
                        id="ed-out"
                        rows={3}
                        className="input font-mono text-xs"
                        value={outputSpec}
                        onChange={(e) => setOutputSpec(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label" htmlFor="ed-cons">
                      Giới hạn & Ràng buộc dữ liệu
                    </label>
                    <input
                      id="ed-cons"
                      className="input font-mono text-xs"
                      value={constraints}
                      onChange={(e) => setConstraints(e.target.value)}
                    />
                  </div>
                </div>

                {/* Cột Live Preview */}
                <div className="flex flex-col rounded-xl border border-line bg-surface p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-line pb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Eye className="size-3.5" />
                      Xem trước trực tiếp (Giao diện Thí sinh)
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      TL {(timeLimitMs / 1000).toFixed(1)}s · {memoryLimitMb} MB
                    </span>
                  </div>

                  <div className="space-y-3.5 text-sm leading-relaxed">
                    <div>
                      <h3 className="text-lg font-semibold text-fg">{title || "Chưa có tiêu đề"}</h3>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                          <Badge key={t} tone="neutral" className="text-[10px]">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <FormattedMarkdownText text={statement} />

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-lg border border-line bg-card p-3">
                        <div className="text-xs font-semibold text-fg">Dữ liệu vào (Input)</div>
                        <p className="mt-1 text-xs text-muted">{inputSpec}</p>
                      </div>
                      <div className="rounded-lg border border-line bg-card p-3">
                        <div className="text-xs font-semibold text-fg">Dữ liệu ra (Output)</div>
                        <p className="mt-1 text-xs text-muted">{outputSpec}</p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs text-info">
                      Ràng buộc: {constraints}
                    </div>

                    {problem.samples[0] && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-lg border border-line bg-bg p-2.5">
                          <div className="mb-1 text-[10px] font-medium text-subtle uppercase">
                            Sample Input #1
                          </div>
                          <pre className="font-mono text-xs text-fg">
                            {problem.samples[0].input}
                          </pre>
                        </div>
                        <div className="rounded-lg border border-line bg-bg p-2.5">
                          <div className="mb-1 text-[10px] font-medium text-subtle uppercase">
                            Sample Output #1
                          </div>
                          <pre className="font-mono text-xs text-success">
                            {problem.samples[0].output}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== BƯỚC 2: GIỚI HẠN & SUBTASK ==================== */}
          {step === "limits" && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Cpu className="size-4 text-primary" />
                    Giới hạn Thời gian chuẩn C++ (Time Limit)
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Đo bằng CPU cgroup v2 bên trong Docker Sandbox cô lập.
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <input
                      type="number"
                      min={250}
                      max={10000}
                      step={250}
                      className="input w-36 font-mono"
                      value={timeLimitMs}
                      onChange={(e) => setTimeLimitMs(Number(e.target.value) || 1000)}
                    />
                    <span className="font-mono text-xs text-muted">
                      ms ({(timeLimitMs / 1000).toFixed(2)} giây)
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <HardDrive className="size-4 text-info" />
                    Giới hạn Bộ nhớ RAM (Memory Limit)
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Vượt ngưỡng sẽ bị kernel OOM-killer dừng tức thì và trả về MLE.
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <input
                      type="number"
                      min={64}
                      max={1024}
                      step={64}
                      className="input w-36 font-mono"
                      value={memoryLimitMb}
                      onChange={(e) => setMemoryLimitMb(Number(e.target.value) || 256)}
                    />
                    <span className="font-mono text-xs text-muted">MB (cgroup memory.max)</span>
                  </div>
                </div>
              </div>

              {/* Ngôn ngữ cho phép & Hệ số nhân thời gian */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">
                      Ngôn ngữ được phép nộp & Hệ số nhân thời gian (Language Multipliers)
                    </div>
                    <p className="text-xs text-muted">
                      Đảm bảo công bằng cho Java / Python bằng công thức nhân tự động: C++ ×1.0, Java ×2.0, Python ×3.0
                    </p>
                  </div>
                  <Badge tone="primary">{allowedLangs.length} / {LANGUAGES.length} ngôn ngữ bật</Badge>
                </div>

                <Table>
                  <thead>
                    <tr>
                      <th className="w-20">Cho phép</th>
                      <th>Trình biên dịch / Runtime</th>
                      <th>Hệ số Time</th>
                      <th>Time Limit thực tế</th>
                      <th>Memory thực tế</th>
                      <th>Ghi chú kỹ thuật</th>
                    </tr>
                  </thead>
                  <tbody>
                    {LANGUAGE_MULTIPLIERS.map((lm) => {
                      const enabled = allowedLangs.includes(lm.id);
                      const effectiveSec = ((timeLimitMs * lm.timeMultiplier) / 1000).toFixed(2);
                      return (
                        <tr key={lm.id} className={cn(!enabled && "opacity-45")}>
                          <td>
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => toggleLang(lm.id)}
                              className="size-4 accent-primary"
                              aria-label={`Bật ${lm.label}`}
                            />
                          </td>
                          <td className="font-medium text-fg">{lm.label}</td>
                          <td>
                            <Badge
                              tone={
                                lm.timeMultiplier === 1
                                  ? "primary"
                                  : lm.timeMultiplier >= 2
                                    ? "warning"
                                    : "info"
                              }
                              className="font-mono"
                            >
                              ×{lm.timeMultiplier.toFixed(1)}
                            </Badge>
                          </td>
                          <td className="font-mono text-xs font-semibold text-fg">
                            {effectiveSec}s
                          </td>
                          <td className="font-mono text-xs text-muted">
                            {memoryLimitMb + lm.memoryBonusMb} MB
                          </td>
                          <td className="text-xs text-muted">{lm.reason}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>

              {/* Radio chọn ACM_ICPC vs IOI */}
              <div>
                <span className="label">Chế độ chấm điểm (Scoring Mode)</span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5",
                      scoringType === "ACM_ICPC"
                        ? "border-primary bg-primary/10"
                        : "border-line bg-surface",
                    )}
                  >
                    <input
                      type="radio"
                      name="scoringType"
                      checked={scoringType === "ACM_ICPC"}
                      onChange={() => setScoringType("ACM_ICPC")}
                      className="mt-1 size-4 accent-primary"
                    />
                    <div>
                      <div className="text-sm font-semibold">ACM_ICPC — Đúng toàn bộ (All-or-Nothing)</div>
                      <p className="mt-0.5 text-xs text-muted">
                        Dừng chấm ngay tại test sai đầu tiên để tiết kiệm tài nguyên Worker. Phù hợp luyện tập & thi ICPC.
                      </p>
                    </div>
                  </label>

                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5",
                      scoringType === "IOI"
                        ? "border-info bg-info/10"
                        : "border-line bg-surface",
                    )}
                  >
                    <input
                      type="radio"
                      name="scoringType"
                      checked={scoringType === "IOI"}
                      onChange={() => setScoringType("IOI")}
                      className="mt-1 size-4 accent-primary"
                    />
                    <div>
                      <div className="text-sm font-semibold">IOI — Chấm từng phần theo Subtask (100 điểm)</div>
                      <p className="mt-0.5 text-xs text-muted">
                        Chia test thành các nhóm ràng buộc tăng dần; tổng điểm các Subtask bắt buộc đúng bằng 100.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Bảng chỉnh sửa Subtasks kiểm tra tổng = 100 */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="size-4 text-info" />
                    <span className="text-sm font-semibold">
                      Cấu hình phân bổ điểm Subtask
                    </span>
                    {scoringType === "ACM_ICPC" && (
                      <Badge tone="neutral">Đang chọn ACM — Subtask ở chế độ tham khảo</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={totalSubtaskPoints === 100 ? "success" : "danger"} className="font-mono">
                      Tổng điểm: {totalSubtaskPoints} / 100
                    </Badge>
                    <Button size="sm" variant="outline" onClick={addSubtaskRow}>
                      <Plus className="size-3.5" />
                      Thêm Subtask
                    </Button>
                  </div>
                </div>

                <Table>
                  <thead>
                    <tr>
                      <th className="w-24">Subtask</th>
                      <th>Ràng buộc đặc thù (Constraint)</th>
                      <th className="w-44">Dải Test ánh xạ</th>
                      <th className="w-36">Điểm số</th>
                      <th className="w-16 text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subtasks.map((st, idx) => (
                      <tr key={st.id}>
                        <td className="font-mono font-semibold text-info">#{st.id}</td>
                        <td>
                          <input
                            className="input py-1.5 font-mono text-xs"
                            value={st.constraint}
                            onChange={(e) => updateSubtask(idx, { constraint: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            className="input py-1.5 font-mono text-xs"
                            value={st.tests}
                            onChange={(e) => updateSubtask(idx, { tests: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="input py-1.5 font-mono text-xs"
                            value={st.points}
                            onChange={(e) =>
                              updateSubtask(idx, { points: Number(e.target.value) || 0 })
                            }
                          />
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => removeSubtaskRow(idx)}
                            disabled={subtasks.length <= 1}
                            className="rounded p-1.5 text-muted hover:bg-danger/15 hover:text-danger disabled:opacity-30"
                            aria-label={`Xóa Subtask ${st.id}`}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>

                <div className="mt-3">
                  {totalSubtaskPoints === 100 ? (
                    <Callout tone="success" title="Tổng điểm Subtask hợp lệ (100 / 100 điểm)">
                      Cấu trúc điểm thỏa mãn quy chuẩn IOI. Hệ thống sẽ lấy max điểm từng Subtask qua các lần nộp của thí sinh.
                    </Callout>
                  ) : (
                    <Callout tone="danger" title={`Tổng điểm đang là ${totalSubtaskPoints} / 100 điểm`}>
                      Tổng điểm các Subtask bắt buộc bằng đúng <b>100 điểm</b> trước khi có thể gửi Hội đồng phê duyệt.
                    </Callout>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== BƯỚC 3: TEST CASE & RE-JUDGE ==================== */}
          {step === "tests" && (
            <div className="space-y-6 animate-fade-in">
              {/* Dropzone tải gói .zip lên MinIO / S3 */}
              <button
                type="button"
                onClick={handleSimulateZipUpload}
                disabled={uploadingZip}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
                  zipUploaded
                    ? "border-success/40 bg-success/8"
                    : "border-line-strong bg-surface hover:border-primary/60 hover:bg-primary/5",
                )}
              >
                <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <UploadCloud className="size-5" />
                </div>
                <div className="text-sm font-semibold text-fg">
                  {uploadingZip
                    ? "Đang giải nén .zip, kiểm tra cặp .in/.out & băm SHA-256..."
                    : zipUploaded
                      ? "✓ Đã đồng bộ thêm 2 cặp .in/.out mới lên MinIO / S3 (s3://cj-tests/)"
                      : "Nhấp để mô phỏng tải lên gói testcases_v3.zip (.in / .out)"}
                </div>
                <p className="max-w-xl text-xs text-muted">
                  Judge Worker tải bộ test từ Object Storage (MinIO/S3) và đối chiếu chữ ký{" "}
                  <code className="font-mono">SHA-256</code> để cache trên đĩa SSD cục bộ mà không cần truyền lại qua mạng.
                </p>
              </button>

              {/* Bảng danh sách Test case */}
              <div className="rounded-xl border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="text-sm font-semibold">
                    Danh mục Test Case trên MinIO / S3 (Hiển thị đại diện {testCases.length} gói)
                  </div>
                  <Badge tone="info" className="font-mono">
                    Bucket: s3://cj-tests/{problem.id}/
                  </Badge>
                </div>
                <Table>
                  <thead>
                    <tr>
                      <th className="w-16">#</th>
                      <th>Định danh cặp file</th>
                      <th>Phân loại</th>
                      <th>Subtask</th>
                      <th>Kích thước (.in / .out)</th>
                      <th>Mã băm SHA-256 & Object Key</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testCases.map((tc) => (
                      <tr
                        key={tc.index}
                        className={cn(tc.index === 12 && "bg-warning/6")}
                      >
                        <td className="font-mono text-xs font-semibold">#{tc.index}</td>
                        <td>
                          <div className="font-mono text-xs font-medium text-fg">{tc.name}</div>
                          {tc.note && (
                            <div
                              className={cn(
                                "mt-0.5 text-[11px]",
                                tc.index === 12 ? "font-medium text-warning" : "text-muted",
                              )}
                            >
                              {tc.note}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge tone={tc.kind === "SAMPLE" ? "info" : "neutral"}>
                            {tc.kind === "SAMPLE" ? "Mẫu (Công khai)" : "Ẩn (Chấm thi)"}
                          </Badge>
                        </td>
                        <td className="font-mono text-xs">Subtask #{tc.subtask}</td>
                        <td className="font-mono text-xs text-muted">
                          {tc.inputSize} / {tc.outputSize}
                        </td>
                        <td>
                          <div className="font-mono text-xs text-fg">{tc.sha256}</div>
                          <div className="font-mono text-[10px] text-subtle">{tc.s3ObjectKey}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Bảng điều khiển Bulk Re-judge */}
              <Card className="border-warning/40 bg-warning/5">
                <CardHeader
                  icon={<RefreshCw className={cn(rejudgeRunning && "animate-spin")} />}
                  title="Chấm lại hàng loạt (Bulk Re-judge) sau khi cập nhật Test #12"
                  description="Tình huống nghiệp vụ: Phát hiện Test #12 bị lỗi đáp án .out → Đẩy 150 bài nộp cũ vào hàng đợi ưu tiên THẤP (LOW Priority Queue)"
                  action={
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={rejudgeRunning}
                      onClick={handleStartBulkRejudge}
                    >
                      <RefreshCw className="size-3.5" />
                      {rejudgeRunning
                        ? `Đang chấm lại (${rejudgeCount}/150)...`
                        : rejudgeDone
                          ? "Chạy lại Bulk Re-judge"
                          : "Chấm lại 150 bài nộp (Queue LOW)"}
                    </Button>
                  }
                />
                <CardBody className="space-y-3">
                  <p className="text-xs leading-relaxed text-muted">
                    Tác vụ Re-judge được định tuyến riêng sang <b>Hàng đợi ưu tiên THẤP (LOW)</b> để tuyệt đối không làm nghẽn luồng nộp bài trực tiếp (<b>HIGH</b>) của các phòng thi đang diễn ra.
                  </p>

                  {(rejudgeRunning || rejudgeDone) && (
                    <div className="space-y-2 rounded-xl border border-line bg-card p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-fg">
                          {rejudgeRunning
                            ? "Worker Pool đang chấm đối soát lại 150 bài nộp lịch sử..."
                            : "✓ Đã hoàn tất đối soát toàn bộ 150 bài nộp!"}
                        </span>
                        <span className="font-mono text-muted">{rejudgeCount} / 150 bài</span>
                      </div>
                      <Progress
                        value={rejudgeCount}
                        max={150}
                        tone={rejudgeDone ? "success" : "warning"}
                      />
                      {rejudgeDone && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/35 bg-success/12 px-3 py-2 text-xs text-success">
                          <span className="font-semibold">
                            ✓ Kết quả Re-judge: 37 bài đổi từ WA → AC, bảng xếp hạng đã cập nhật!
                          </span>
                          <span className="font-mono text-[11px]">
                            113 bài giữ nguyên · 0 lỗi Sandbox
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          )}

          {/* ==================== BƯỚC 4: SPECIAL JUDGE (CHECKER) ==================== */}
          {step === "checker" && (
            <div className="space-y-5 animate-fade-in">
              <Callout
                tone="info"
                title="Vì sao bài truy vết Đường đi ngắn nhất cần Special Judge (Custom Checker)?"
              >
                Trong ví dụ đồ thị 4 đỉnh của bài <b>P002</b>, cả hai hành trình{" "}
                <code className="font-mono">1 → 2 → 4</code> (trọng số <code className="font-mono">2 + 3 = 5</code>) và{" "}
                <code className="font-mono">1 → 3 → 4</code> (trọng số <code className="font-mono">1 + 4 = 5</code>) đều là{" "}
                <b>đường đi ngắn nhất hợp lệ</b>. Nếu so khớp văn bản tĩnh với file <code className="font-mono">.out</code>,
                thí sinh in nghiệm thứ hai sẽ bị chấm <b>WA oan</b>. Trình chấm <code className="font-mono">testlib.h</code> giải
                quyết triệt để bằng cách kiểm tra tính hợp lệ của cạnh và tổng trọng số bằng đáp án tối ưu.
              </Callout>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {CHECKER_OPTIONS.map((opt) => {
                  const selected = checkerKind === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                        selected
                          ? "border-primary bg-primary/10"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="checkerKind"
                        checked={selected}
                        onChange={() => setCheckerKind(opt.id)}
                        className="mt-1 size-4 accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-fg">{opt.title}</span>
                          <Badge tone={selected ? "primary" : "neutral"} className="font-mono">
                            {opt.binary}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{opt.summary}</p>
                        <div className="mt-1.5 text-[11px] text-subtle">
                          Khuyên dùng: {opt.recommendedFor}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Khung mã nguồn C++ testlib.h */}
              <div className="rounded-xl border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Code2 className="size-4 text-primary" />
                    <span className="font-mono text-xs font-semibold">
                      checker_shortest_path.cpp (Chuẩn thư viện testlib.h — Codeforces / ICPC)
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toast({
                        title: "Biên dịch Checker thành công (g++ -O2 -std=c++20)",
                        description: "Binary checker_spj (142 KB) đã sẵn sàng chạy trong Sandbox chấm điểm.",
                        tone: "success",
                      })
                    }
                  >
                    <ShieldCheck className="size-3.5" />
                    Kiểm tra biên dịch Checker
                  </Button>
                </div>
                <div className="p-3">
                  <textarea
                    rows={16}
                    value={checkerCode}
                    onChange={(e) => setCheckerCode(e.target.value)}
                    disabled={checkerKind !== "SPECIAL_JUDGE"}
                    aria-label="Mã nguồn C++ Special Judge"
                    className={cn(
                      "w-full rounded-lg border border-line bg-bg p-3.5 font-mono text-xs leading-relaxed text-fg outline-none focus:border-primary",
                      checkerKind !== "SPECIAL_JUDGE" && "opacity-60",
                    )}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================== BƯỚC 5: BENCHMARK & GỬI DUYỆT ==================== */}
          {step === "benchmark" && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Cột trái: Lời giải mẫu model_solution.cpp */}
                <div className="space-y-3 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-fg">
                      model_solution.cpp (Lời giải chuẩn của tác giả)
                    </span>
                    <Badge tone="primary">C++20 · O((N+M) log N)</Badge>
                  </div>
                  <pre className="max-h-[340px] overflow-auto rounded-xl border border-line bg-bg p-3.5 font-mono text-[11px] leading-relaxed text-fg">
                    {MODEL_SOLUTION_PREVIEW}
                  </pre>
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={benchmarkRunning}
                    onClick={handleRunBenchmark}
                  >
                    <Play className="size-4" />
                    {benchmarkRunning
                      ? `Đang chạy Benchmark (${benchmarkedCount}/${BENCHMARK_METRICS.length} nhóm test)...`
                      : benchmarkDone
                        ? "↺ Chạy lại Benchmark lời giải chuẩn"
                        : "▶ Chạy Benchmark model_solution.cpp trên toàn bộ Test"}
                  </Button>
                </div>

                {/* Cột phải: Lưới kết quả chạy từng test + Tóm tắt biên an toàn */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="rounded-xl border border-line bg-surface p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        Kết quả đo đạc thực tế trên cụm Judge Worker
                      </span>
                      <span className="font-mono text-xs text-muted">
                        TL chuẩn = {(timeLimitMs / 1000).toFixed(1)}s · ML = {memoryLimitMb} MB
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                      {BENCHMARK_METRICS.map((m, idx) => {
                        const executed = idx < benchmarkedCount;
                        return (
                          <div
                            key={m.testIndex}
                            className={cn(
                              "rounded-lg border p-2.5 transition-all",
                              executed
                                ? "border-success/40 bg-success/10"
                                : benchmarkRunning && idx === benchmarkedCount
                                  ? "animate-pulse-soft border-primary bg-primary/10"
                                  : "border-line bg-card opacity-60",
                            )}
                          >
                            <div className="flex items-center justify-between font-mono text-xs">
                              <span className="font-semibold">Test #{m.testIndex}</span>
                              <span
                                className={cn(
                                  "font-bold",
                                  executed ? "text-success" : "text-subtle",
                                )}
                              >
                                {executed ? "AC" : "—"}
                              </span>
                            </div>
                            <div className="mt-1 font-mono text-[11px] text-muted">
                              {executed ? `${m.timeMs}ms · ${m.memoryMb}MB` : `Subtask #${m.subtask}`}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {benchmarkDone ? (
                      <div className="mt-4 rounded-xl border border-success/40 bg-success/12 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-success">
                            <CheckCircle2 className="size-4" />
                            Max time 0.35s / TL 1.0s · Biên an toàn ×2.9 ✓
                          </div>
                          <Badge tone="success">Đạt chuẩn xuất bản</Badge>
                        </div>
                        <p className="mt-1 text-xs text-fg/85">
                          Bộ nhớ đỉnh <b>42.0 MB / {memoryLimitMb} MB</b> (16.4%). Biên thời gian ×2.9 đảm bảo lời giải chuẩn cài bằng Java (TL ×2.0) và Python (TL ×3.0) không bị TLE do sai số phần cứng.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/8 px-3.5 py-2.5 text-xs text-warning">
                        <AlertTriangle className="size-4 shrink-0" />
                        Bắt buộc chạy hoàn tất Benchmark lời giải chuẩn để mở khóa nút &ldquo;Gửi Hội đồng duyệt&rdquo;.
                      </div>
                    )}
                  </div>

                  {/* Checklist tự kiểm tra trước khi gửi duyệt */}
                  <div className="rounded-xl border border-line bg-surface p-4">
                    <div className="mb-2.5 text-sm font-semibold">
                      Checklist cam kết của Giảng viên Ra đề trước khi gửi duyệt
                    </div>
                    <div className="space-y-2">
                      {[
                        "Đã rà soát công thức toán học, ràng buộc biên và ít nhất 1 Sample Test khớp đề.",
                        "Bộ test ẩn trên MinIO/S3 đã bao gồm test cực đại & đồ thị suy biến, tổng điểm Subtask = 100.",
                        "Đã chọn đúng trình chấm Checker / Special Judge và không chứa dữ liệu nhạy cảm.",
                      ].map((label, i) => (
                        <label
                          key={i}
                          className="flex cursor-pointer items-start gap-2.5 text-xs text-muted hover:text-fg"
                        >
                          <input
                            type="checkbox"
                            checked={preChecks[i]}
                            onChange={(e) =>
                              setPreChecks((prev) =>
                                prev.map((v, idx) => (idx === i ? e.target.checked : v)),
                              )
                            }
                            className="mt-0.5 size-4 accent-primary"
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <div className="text-xs text-muted">
                        Trạng thái hiện tại: <ProblemStatusBadge status={status} />
                        {status !== "DRAFT" && status !== "IN_REVIEW" && (
                          <button
                            type="button"
                            onClick={() => setStatus("DRAFT")}
                            className="ml-2 text-primary hover:underline"
                          >
                            (Chuyển về DRAFT để gửi duyệt lại)
                          </button>
                        )}
                      </div>
                      <Button
                        variant="primary"
                        disabled={!canSubmitReview}
                        onClick={handleSubmitForReview}
                      >
                        <Send className="size-4" />
                        {status === "IN_REVIEW"
                          ? "Đã gửi Hội đồng duyệt (IN_REVIEW)"
                          : "Gửi Hội đồng duyệt"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

/** Hiển thị đoạn văn Markdown tối giản (**bold** và `code`) an toàn không dùng innerHTML */
function FormattedMarkdownText({ text }: { text: string }) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <p className="text-sm leading-relaxed text-fg/90">
      {tokens.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={idx} className="font-semibold text-fg">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={idx}
              className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-xs text-primary"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}
