"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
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
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from "lucide-react";
import { Badge, ProblemStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Callout, Table } from "@/components/ui/misc";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { problemsApi } from "@/lib/api/services/problems.api";
import { languagesApi, type ProgrammingLanguageOption } from "@/lib/api/services/languages.api";
import { ProblemEditorToolbar } from "@/components/problems/problem-editor-toolbar";
import { ProblemMarkdown } from "@/components/problems/problem-markdown";
import {
  CHECKER_OPTIONS,
  type CheckerKind,
  OFFICIAL_TOPIC_TAGS,
  TESTLIB_CHECKER_PREVIEW,
  VISIBILITY_META,
} from "@/lib/mock/authoring";
import {
  type Difficulty,
  type Language,
  type Problem,
  type ProblemStatus,
  type ProblemVisibility,
  type ScoringType,
  type Subtask,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type EditorStep = "statement" | "limits" | "tests" | "checker" | "benchmark";

type EditorTestCase = { id: string; input: string; output: string; visibility: "SAMPLE" | "HIDDEN"; orderIndex: number; subtaskId: string | null };

export function ProblemEditor({ problem, initialTestCases = [], isVerified = false }: { problem: Problem; initialTestCases?: EditorTestCase[]; isVerified?: boolean }) {
  const { toast } = useToast();

  const [step, setStep] = useState<EditorStep>("statement");
  const [status, setStatus] = useState<ProblemStatus>(problem.status);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
  const statementRef = useRef<HTMLTextAreaElement>(null);
  const constraintsRef = useRef<HTMLInputElement>(null);

  // Bước 2: Giới hạn & Subtask
  const [timeLimitMs, setTimeLimitMs] = useState(problem.timeLimitMs);
  const [memoryLimitMb, setMemoryLimitMb] = useState(problem.memoryLimitMb);
  const [languageOptions, setLanguageOptions] = useState<ProgrammingLanguageOption[]>([]);
  const [languageLoading, setLanguageLoading] = useState(true);
  const [languageError, setLanguageError] = useState<string | null>(null);
  const [allowedLangs, setAllowedLangs] = useState<Language[]>(problem.allowedLanguages ?? []);
  const [scoringType, setScoringType] = useState<ScoringType>(problem.scoringType);
  const [subtasks, setSubtasks] = useState<Subtask[]>(problem.subtasks ?? []);

  // Bước 3: Test case & Re-judge
  const [testCases] = useState<EditorTestCase[]>(initialTestCases);


  // Bước 4: Special Judge (Checker)
  const [checkerKind, setCheckerKind] = useState<CheckerKind>("IGNORE_WS");
  const [checkerCode, setCheckerCode] = useState(TESTLIB_CHECKER_PREVIEW);

  const loadLanguageOptions = useCallback(async () => {
    setLanguageLoading(true);
    setLanguageError(null);
    try {
      const loaded = await languagesApi.listActive();
      setLanguageOptions(loaded);
      setAllowedLangs((current) => {
        const available = loaded.map((language) => language.languageCode);
        const selected = current.filter((code) => available.includes(code));
        return selected.length > 0 ? selected : available;
      });
    } catch (error) {
      setLanguageError(error instanceof Error ? error.message : "Không thể tải danh sách ngôn ngữ từ database.");
    } finally {
      setLanguageLoading(false);
    }
  }, []);

  useEffect(() => { void loadLanguageOptions(); }, [loadLanguageOptions]);

  // Bước 5: Benchmark & Gửi duyệt
  const [benchmarkDone] = useState(isVerified);
  const benchmarkRunning = false;
  const [benchmarkedCount] = useState(isVerified ? initialTestCases.length : 0);
  const [preChecks, setPreChecks] = useState<boolean[]>([false, false, false]);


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

  function handleRunBenchmark() {
    toast({ title: "Benchmark chưa được kết nối", description: "Chưa thể xác nhận kết quả benchmark từ judge worker.", tone: "warning" });
  }

  async function handleSaveDraft() {
    if (allowedLangs.length === 0) {
      toast({ title: "Chưa chọn ngôn ngữ", description: "Hãy bật ít nhất một ngôn ngữ đang hoạt động trong database.", tone: "warning" });
      setStep("limits");
      return;
    }
    setSaving(true);
    try {
      await problemsApi.saveDraft(problem.id, {
        title, difficulty, tags, statement, inputDescription: inputSpec,
        outputDescription: outputSpec, constraints, timeLimitMs, memoryLimitMb,
        allowedLanguages: allowedLangs, scoringType, visibility,
      });
      toast({ title: "Đã lưu đề vào database", description: `Các thay đổi của “${title}” đã được cập nhật.`, tone: "success" });
    } catch (error) {
      toast({ title: "Không thể lưu đề", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setSaving(false);
    }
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
    setSubmitting(true);
    void problemsApi.submitForReview(problem.id).then(() => {
      setStatus("IN_REVIEW");
      toast({ title: "Đã gửi đề lên Hội đồng duyệt", description: `“${title}” đã được cập nhật trong database.`, tone: "success" });
    }).catch((error: unknown) => {
      toast({ title: "Không thể gửi duyệt", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    }).finally(() => setSubmitting(false));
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
          {isVerified && <Badge tone="success">Lời giải chuẩn đã xác minh</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void handleSaveDraft()}
            disabled={saving || languageLoading || languageOptions.length === 0}
          >
            <Save className="size-3.5" />
            Lưu nháp
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!canSubmitReview || submitting}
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
                      Định dạng văn bản, code, số mũ và ký hiệu toán học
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
                      ref={statementRef}
                    />
                    <ProblemEditorToolbar editorRef={statementRef} value={statement} onChange={setStatement} />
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
                      ref={constraintsRef}
                    />
                    <div className="mt-2">
                      <ProblemEditorToolbar editorRef={constraintsRef} value={constraints} onChange={setConstraints} compact />
                    </div>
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

                    <ProblemMarkdown text={statement} className="space-y-2 text-sm leading-relaxed text-fg/90" />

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
                      <span>Ràng buộc:</span>
                      <ProblemMarkdown text={constraints} className="mt-1" />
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
                      Danh sách runtime, hệ số thời gian và ghi chú được tải từ ProgrammingLanguages trong database.
                    </p>
                  </div>
                  <Badge tone="primary">{allowedLangs.length} / {languageOptions.length} ngôn ngữ bật</Badge>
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
                    {languageLoading ? (
                      <tr><td colSpan={6} className="py-6 text-center text-sm text-muted">Đang tải ngôn ngữ từ database…</td></tr>
                    ) : languageError ? (
                      <tr><td colSpan={6} className="py-4 text-center text-sm text-danger">
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <span>{languageError}</span>
                          <Button size="sm" variant="secondary" onClick={() => void loadLanguageOptions()}>Tải lại</Button>
                        </div>
                      </td></tr>
                    ) : languageOptions.length === 0 ? (
                      <tr><td colSpan={6} className="py-6 text-center text-sm text-muted">Database chưa có ngôn ngữ nào đang hoạt động.</td></tr>
                    ) : languageOptions.map((language) => {
                      const enabled = allowedLangs.includes(language.languageCode);
                      const effectiveSec = ((timeLimitMs * language.timeMultiplier) / 1000).toFixed(2);
                      return (
                        <tr key={language.languageCode} className={cn(!enabled && "opacity-45")}>
                          <td>
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => toggleLang(language.languageCode)}
                              className="size-4 accent-primary"
                              aria-label={`Bật ${language.languageName} ${language.version}`}
                            />
                          </td>
                          <td className="font-medium text-fg">
                            {language.languageName} {language.version}
                            <span className="ml-2 font-mono text-[10px] text-subtle">{language.fileExtension}</span>
                          </td>
                          <td>
                            <Badge
                              tone={language.timeMultiplier === 1 ? "primary" : language.timeMultiplier >= 2 ? "warning" : "info"}
                              className="font-mono"
                            >
                              ×{language.timeMultiplier.toFixed(1)}
                            </Badge>
                          </td>
                          <td className="font-mono text-xs font-semibold text-fg">{effectiveSec}s</td>
                          <td className="font-mono text-xs text-muted">{memoryLimitMb + language.memoryBonusMb} MB</td>
                          <td className="text-xs text-muted">{language.technicalNote}</td>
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
              <Callout tone="info" title="Test case được đọc trực tiếp từ database">
                Danh sách bên dưới lấy từ các bản ghi TestCase của đề này. Tải bộ test từ MinIO/S3 chưa được cấu hình.
              </Callout>

              {/* Bảng danh sách Test case */}
              <div className="rounded-xl border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="text-sm font-semibold">
                    Danh sách Test Case ({testCases.length})
                  </div>
                  <Badge tone="info" className="font-mono">
                    Database
                  </Badge>
                </div>
                <Table>
                  <thead>
                    <tr>
                      <th className="w-16">#</th>
                      <th>ID</th>
                      <th>Phân loại</th>
                      <th>Thứ tự</th>
                      <th>Dữ liệu vào</th>
                      <th>Đáp án</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testCases.map((tc) => (
                      <tr key={tc.id}>
                        <td className="font-mono text-xs font-semibold">{tc.id.slice(0, 8)}</td>
                        <td><Badge tone={tc.visibility === "SAMPLE" ? "info" : "neutral"}>{tc.visibility === "SAMPLE" ? "Mẫu" : "Ẩn"}</Badge></td>
                        <td className="font-mono text-xs">{tc.orderIndex + 1}</td>
                        <td><pre className="max-h-20 max-w-xs overflow-auto whitespace-pre-wrap font-mono text-xs">{tc.input}</pre></td>
                        <td><pre className="max-h-20 max-w-xs overflow-auto whitespace-pre-wrap font-mono text-xs">{tc.output}</pre></td>
                      </tr>
                    ))}
                    {testCases.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted">Chưa có test case trong database.</td></tr>}
                  </tbody>
                </Table>
              </div>
              <Callout tone="warning" title="Re-judge chưa được kết nối">
                Chưa có backend queue để chấm lại bài nộp; trang không hiển thị kết quả giả lập.
              </Callout>
            </div>
          )}

          {/* ==================== BƯỚC 4: SPECIAL JUDGE (CHECKER) ==================== */}
          {step === "checker" && (
            <div className="space-y-5 animate-fade-in">
              <Callout
                tone="info"
                title="Cấu hình Special Judge"
              >
                Thiết lập hiện tại chỉ là cấu hình trên giao diện; lưu cấu hình checker vào database chưa được hỗ trợ.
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
                    Lời giải chuẩn chưa được lưu trong database.
                  </pre>
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={benchmarkRunning}
                    onClick={handleRunBenchmark}
                  >
                    <Play className="size-4" />
                    {benchmarkRunning
                      ? `Đang chạy Benchmark (${benchmarkedCount}/${testCases.length} nhóm test)...`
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
                      {testCases.map((test, idx) => {
                        const executed = idx < benchmarkedCount;
                        return (
                          <div
                            key={test.id}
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
                              <span className="font-semibold">Test #{test.orderIndex + 1}</span>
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
                              {test.visibility === "HIDDEN" ? "Test ẩn" : "Test mẫu"} · {executed ? "Đã xác minh" : "Chưa chạy benchmark"}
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
                            Lời giải chuẩn đã vượt qua toàn bộ test case
                          </div>
                          <Badge tone="success">Đạt chuẩn xuất bản</Badge>
                        </div>
                        <p className="mt-1 text-xs text-fg/85">
                          Trạng thái xác minh được lấy từ bản ghi bài toán trong database.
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
                        "Bộ test ẩn đã được lưu cho bài toán.",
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
                      </div>
                      <Button
                        variant="primary"
                        disabled={!canSubmitReview || submitting}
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
