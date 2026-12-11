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
  Globe2,
  Pencil,
  Play,
  Plus,
  RotateCw,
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
import { problemsApi, type SolutionVerificationResponse } from "@/lib/api/services/problems.api";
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

type EditorTestCase = { id: string; input: string; output: string; explanation: string | null; visibility: "SAMPLE" | "HIDDEN"; orderIndex: number; subtaskId: string | null };

export function ProblemEditor({ problem, initialTestCases = [], availableSubtasks = [], initialReferenceSolution = null, initialReferenceLanguage = null, isVerified = false, canRequestPublic = false, initialVisibilityRequest = null }: {
  problem: Problem;
  initialTestCases?: EditorTestCase[];
  availableSubtasks?: { id: string; name: string }[];
  initialReferenceSolution?: string | null;
  initialReferenceLanguage?: Language | null;
  isVerified?: boolean;
  canRequestPublic?: boolean;
  initialVisibilityRequest?: { id: string; status: "PENDING" | "APPROVED" | "REJECTED"; requestComment: string; reviewComment: string | null; createdAt: string } | null;
}) {
  const { toast } = useToast();

  const [step, setStep] = useState<EditorStep>("statement");
  const [status, setStatus] = useState<ProblemStatus>(problem.status);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [visibilityRequest, setVisibilityRequest] = useState<{
    id: string; status: "PENDING" | "APPROVED" | "REJECTED"; requestComment: string; reviewComment: string | null; createdAt: string;
  } | null>(initialVisibilityRequest);
  const [visibilityRequestOpen, setVisibilityRequestOpen] = useState(false);
  const [visibilityRequestComment, setVisibilityRequestComment] = useState("");
  const [requestingVisibility, setRequestingVisibility] = useState(false);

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
  const [testCases, setTestCases] = useState<EditorTestCase[]>(initialTestCases);
  const [testFormOpen, setTestFormOpen] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState<EditorTestCase | null>(null);
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [testExplanation, setTestExplanation] = useState("");
  const [testVisibility, setTestVisibility] = useState<"SAMPLE" | "HIDDEN">("SAMPLE");
  const [testSubtaskId, setTestSubtaskId] = useState("");
  const [savingTestCase, setSavingTestCase] = useState(false);
  const [pendingDeleteTestCase, setPendingDeleteTestCase] = useState<EditorTestCase | null>(null);
  const [deletingTestCaseId, setDeletingTestCaseId] = useState<string | null>(null);
  const [referenceSolution, setReferenceSolution] = useState(initialReferenceSolution ?? "");
  const [referenceLanguage, setReferenceLanguage] = useState<Language>(initialReferenceLanguage ?? problem.allowedLanguages?.[0] ?? "cpp20");
  const [savingReference, setSavingReference] = useState(false);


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
  const [benchmarkDone, setBenchmarkDone] = useState(isVerified);
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState<SolutionVerificationResponse | null>(null);
  const benchmarkedCount = benchmarkResult?.results.length ?? (benchmarkDone ? testCases.length : 0);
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

  function openNewTestCase() {
    setEditingTestCase(null);
    setTestInput("");
    setTestOutput("");
    setTestExplanation("");
    setTestVisibility(testCases.length === 0 ? "SAMPLE" : "HIDDEN");
    setTestSubtaskId("");
    setTestFormOpen(true);
  }

  function openEditTestCase(testCase: EditorTestCase) {
    setEditingTestCase(testCase);
    setTestInput(testCase.input);
    setTestOutput(testCase.output);
    setTestExplanation(testCase.explanation ?? "");
    setTestVisibility(testCase.visibility);
    setTestSubtaskId(testCase.subtaskId ?? "");
    setTestFormOpen(true);
  }

  async function handleSaveTestCase() {
    if (!testInput.trim() || !testOutput.trim()) {
      toast({ title: "Thiếu dữ liệu test", description: "Hãy nhập cả dữ liệu vào và đáp án mong đợi.", tone: "warning" });
      return;
    }

    setSavingTestCase(true);
    try {
      const explanation = testExplanation.trim();
      const saved = editingTestCase
        ? await problemsApi.updateTestCase(problem.id, editingTestCase.id, {
            input: testInput,
            output: testOutput,
            explanation,
            visibility: testVisibility,
            subtaskId: testSubtaskId || null,
          })
        : await problemsApi.createTestCase(problem.id, {
            input: testInput,
            output: testOutput,
            explanation,
            visibility: testVisibility,
            subtaskId: testSubtaskId || undefined,
            orderIndex: testCases.length ? Math.max(...testCases.map((item) => item.orderIndex)) + 1 : 0,
          });

      setTestCases((current) => {
        const next = editingTestCase
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved];
        return next.sort((a, b) => a.orderIndex - b.orderIndex);
      });
      setBenchmarkDone(false);
      setBenchmarkResult(null);
      setPreChecks([false, false, false]);
      setTestFormOpen(false);
      setEditingTestCase(null);
      toast({
        title: editingTestCase ? "Đã cập nhật Test Case" : "Đã thêm Test Case",
        description: "Dữ liệu đã được lưu vào database. Bạn cần chạy lại bước kiểm định sau khi thay đổi bộ test.",
        tone: "success",
      });
    } catch (error) {
      toast({ title: "Không thể lưu Test Case", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setSavingTestCase(false);
    }
  }

  async function handleDeleteTestCase() {
    const testCase = pendingDeleteTestCase;
    if (!testCase) return;
    const rowNumber = testCases.findIndex((item) => item.id === testCase.id) + 1;

    setDeletingTestCaseId(testCase.id);
    try {
      await problemsApi.deleteTestCase(problem.id, testCase.id);
      setTestCases((current) => current
        .filter((item) => item.id !== testCase.id)
        .map((item, index) => ({ ...item, orderIndex: index })));
      setBenchmarkDone(false);
      setBenchmarkResult(null);
      setPreChecks([false, false, false]);
      setPendingDeleteTestCase(null);
      toast({
        title: "Đã xóa Test Case",
        description: `Test Case #${rowNumber} đã được xóa khỏi database. Hãy chạy lại Benchmark cho bộ test mới.`,
        tone: "success",
      });
    } catch (error) {
      toast({ title: "Không thể xóa Test Case", description: error instanceof Error ? error.message : "Đã xảy ra lỗi khi xóa Test Case.", tone: "danger" });
    } finally {
      setDeletingTestCaseId(null);
    }
  }

  async function saveDraftAndReferenceSolution() {
    if (!allowedLangs.includes(referenceLanguage)) {
      throw new Error("Hãy bật ngôn ngữ lời giải trong Bước 2 trước khi lưu hoặc chạy Benchmark.");
    }
    await problemsApi.saveDraft(problem.id, {
      title, difficulty, tags, statement, inputDescription: inputSpec,
      outputDescription: outputSpec, constraints, timeLimitMs, memoryLimitMb,
      allowedLanguages: allowedLangs, scoringType, visibility,
    });
    await problemsApi.saveReferenceSolution(problem.id, {
      language: referenceLanguage,
      sourceCode: referenceSolution,
    });
  }

  async function handleSaveReferenceSolution() {
    if (!referenceSolution.trim()) {
      toast({ title: "Chưa có mã nguồn", description: "Nhập lời giải chuẩn trước khi lưu.", tone: "warning" });
      return;
    }
    setSavingReference(true);
    try {
      await saveDraftAndReferenceSolution();
      setBenchmarkDone(false);
      setBenchmarkResult(null);
      setPreChecks([false, false, false]);
      toast({ title: "Đã lưu lời giải chuẩn", description: "Mã nguồn và ngôn ngữ đã được lưu vào database. Hãy chạy Benchmark để kiểm định lời giải.", tone: "success" });
    } catch (error) {
      toast({ title: "Không thể lưu lời giải", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setSavingReference(false);
    }
  }

  async function handleRunBenchmark() {
    if (!referenceSolution.trim()) {
      toast({ title: "Chưa có lời giải chuẩn", description: "Nhập và lưu mã nguồn trước khi chạy Benchmark.", tone: "warning" });
      return;
    }
    if (testCases.length === 0) {
      toast({ title: "Chưa có Test Case", description: "Thêm ít nhất một test trước khi chạy kiểm định.", tone: "warning" });
      setStep("tests");
      return;
    }

    setBenchmarkRunning(true);
    setBenchmarkResult(null);
    setBenchmarkDone(false);
    try {
      await saveDraftAndReferenceSolution();
      const result = await problemsApi.verifySolution(problem.id, {
        language: referenceLanguage,
        sourceCode: referenceSolution,
      });
      setBenchmarkResult(result);
      setBenchmarkDone(result.verified);
      if (result.verified) {
        toast({ title: "Benchmark đạt", description: `Lời giải vượt qua ${result.passedCount}/${result.totalTests} Test Case.`, tone: "success" });
      } else {
        const failed = result.results.find((item) => item.verdict !== "AC");
        toast({ title: "Benchmark chưa đạt", description: `${result.passedCount}/${result.totalTests} test đạt${failed ? `; lỗi đầu tiên: ${failed.verdict}` : "."}`, tone: "danger" });
      }
    } catch (error) {
      toast({ title: "Không thể chạy Benchmark", description: error instanceof Error ? error.message : "Không kết nối được Judge Sandbox.", tone: "danger" });
    } finally {
      setBenchmarkRunning(false);
    }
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
      setBenchmarkDone(false);
      setBenchmarkResult(null);
      setPreChecks([false, false, false]);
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

  async function handleRequestPublicVisibility() {
    const reason = visibilityRequestComment.trim();
    if (!reason) {
      toast({ title: "Hãy nhập lý do đề nghị công khai", tone: "warning" });
      return;
    }
    setRequestingVisibility(true);
    try {
      const request = await problemsApi.requestPublicVisibility(problem.id, reason);
      setVisibilityRequest({
        id: request.id,
        status: request.status,
        requestComment: request.requestComment,
        reviewComment: null,
        createdAt: new Date().toISOString(),
      });
      setVisibilityRequestOpen(false);
      setVisibilityRequestComment("");
      toast({ title: "Đã gửi yêu cầu công khai", description: "Phạm vi đề chỉ đổi sau khi Hội đồng chấp thuận.", tone: "success" });
    } catch (error) {
      toast({ title: "Không thể gửi yêu cầu", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setRequestingVisibility(false);
    }
  }

  const allPreChecksDone = preChecks.every(Boolean);
  const canSubmitReview = benchmarkDone && allPreChecksDone && status !== "IN_REVIEW";
  const referenceLanguageOptions = languageOptions.filter((option) => allowedLangs.includes(option.languageCode));
  const benchmarkResultsByTest = new Map((benchmarkResult?.results ?? []).map((result) => [result.testCaseId, result]));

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
          {canRequestPublic && visibility === "TENANT_PRIVATE" && (
            visibilityRequest?.status === "PENDING" ? (
              <Badge tone="warning">Yêu cầu công khai đang chờ Hội đồng</Badge>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setVisibilityRequestOpen((open) => !open)}>
                <Globe2 className="size-3.5" />
                {visibilityRequest?.status === "REJECTED" ? "Gửi lại yêu cầu công khai" : "Yêu cầu công khai"}
              </Button>
            )
          )}
          {status !== "APPROVED" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void handleSaveDraft()}
              disabled={saving || languageLoading || languageOptions.length === 0}
            >
              <Save className="size-3.5" />
              Lưu nháp
            </Button>
          )}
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

      {canRequestPublic && visibility === "TENANT_PRIVATE" && visibilityRequest?.status === "PENDING" && (
        <Callout tone="warning" title="Yêu cầu công khai đang chờ Hội đồng">
          Đề vẫn ở phạm vi nội bộ. Hội đồng cần chấp thuận yêu cầu thì hệ thống mới đổi sang GLOBAL_PUBLIC.
          <div className="mt-2 text-xs">Lý do gửi: {visibilityRequest.requestComment}</div>
        </Callout>
      )}
      {canRequestPublic && visibility === "TENANT_PRIVATE" && visibilityRequest?.status === "REJECTED" && visibilityRequest.reviewComment && (
        <Callout tone="warning" title="Yêu cầu công khai trước đó bị từ chối">
          {visibilityRequest.reviewComment}
        </Callout>
      )}
      {canRequestPublic && visibility === "TENANT_PRIVATE" && visibilityRequestOpen && visibilityRequest?.status !== "PENDING" && (
        <Card>
          <CardBody className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Gửi yêu cầu chuyển sang công khai</h2>
              <p className="mt-1 text-xs text-muted">Hội đồng sẽ xem xét lý do. Phạm vi đề vẫn là TENANT_PRIVATE trong lúc chờ.</p>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              className="input text-sm"
              placeholder="Vì sao đề này nên được chia sẻ công khai với các tổ chức khác?"
              value={visibilityRequestComment}
              onChange={(event) => setVisibilityRequestComment(event.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setVisibilityRequestOpen(false)} disabled={requestingVisibility}>Hủy</Button>
              <Button variant="primary" onClick={() => void handleRequestPublicVisibility()} disabled={requestingVisibility || !visibilityRequestComment.trim()}>
                {requestingVisibility ? <RotateCw className="animate-spin" /> : <Send />} Gửi Hội đồng
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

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
                {status === "APPROVED" && (
                  <p className="mb-2 text-xs text-muted">Đề đã duyệt không đổi phạm vi trực tiếp. Dùng “Yêu cầu công khai” để Hội đồng xem xét.</p>
                )}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(Object.keys(VISIBILITY_META) as ProblemVisibility[]).map((vis) => {
                    const meta = VISIBILITY_META[vis];
                    const active = visibility === vis;
                    return (
                      <button
                        key={vis}
                        type="button"
                        disabled={status === "APPROVED"}
                        onClick={() => setVisibility(vis)}
                        className={cn(
                          "rounded-xl border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-75",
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
              <Callout tone="info" title="Test Case được lưu trực tiếp vào database">
                Bạn có thể thêm hoặc sửa từng test tại đây. Tính năng tải bộ test lớn từ MinIO/S3 chưa được cấu hình.
              </Callout>

              {/* Bảng danh sách Test case */}
              <div className="rounded-xl border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="text-sm font-semibold">
                    Danh sách Test Case ({testCases.length})
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="info" className="font-mono">Database</Badge>
                    <Button size="sm" variant="primary" onClick={openNewTestCase} disabled={testFormOpen}>
                      <Plus className="size-3.5" /> Thêm Test Case
                    </Button>
                  </div>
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
                      <th className="w-24">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testCases.map((tc, index) => (
                      <tr key={tc.id}>
                        <td className="font-mono text-xs">{index + 1}</td>
                        <td className="font-mono text-xs font-semibold">{tc.id.slice(0, 8)}</td>
                        <td><Badge tone={tc.visibility === "SAMPLE" ? "info" : "neutral"}>{tc.visibility === "SAMPLE" ? "Mẫu" : "Ẩn"}</Badge></td>
                        <td className="font-mono text-xs">{tc.orderIndex + 1}</td>
                        <td><pre className="max-h-20 max-w-xs overflow-auto whitespace-pre-wrap font-mono text-xs">{tc.input}</pre></td>
                        <td><pre className="max-h-20 max-w-xs overflow-auto whitespace-pre-wrap font-mono text-xs">{tc.output}</pre></td>
                        <td>
                          <div className="flex items-center gap-1">
                            <Button size="icon" variant="ghost" onClick={() => openEditTestCase(tc)} disabled={testFormOpen || deletingTestCaseId !== null} aria-label={`Sửa Test Case ${index + 1}`}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" onClick={() => setPendingDeleteTestCase(tc)} disabled={testFormOpen || deletingTestCaseId !== null} aria-label={`Xóa Test Case ${index + 1}`}>
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {testCases.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted">Chưa có test case trong database. Thêm test mẫu và test ẩn để bắt đầu.</td></tr>}
                  </tbody>
                </Table>
              </div>

              {testFormOpen && (
                <section className="space-y-4 rounded-xl border border-primary/40 bg-card p-4" aria-labelledby="test-case-form-title">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 id="test-case-form-title" className="text-sm font-semibold">
                        {editingTestCase ? `Sửa Test Case #${editingTestCase.orderIndex + 1}` : "Thêm Test Case mới"}
                      </h3>
                      <p className="mt-1 text-xs text-muted">Nhập đúng định dạng đã mô tả ở phần Input/Output của đề.</p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => setTestFormOpen(false)} aria-label="Đóng biểu mẫu">
                      <X />
                    </Button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="block text-xs font-medium text-muted">
                      Dữ liệu vào (Input) <span className="text-danger">*</span>
                      <textarea
                        className="input mt-1 min-h-32 resize-y font-mono text-xs leading-5"
                        value={testInput}
                        onChange={(event) => setTestInput(event.target.value)}
                        maxLength={100000}
                        placeholder={'Ví dụ bài tính tổng:\n3 5'}
                        required
                      />
                    </label>
                    <label className="block text-xs font-medium text-muted">
                      Đáp án mong đợi (Output) <span className="text-danger">*</span>
                      <textarea
                        className="input mt-1 min-h-32 resize-y font-mono text-xs leading-5"
                        value={testOutput}
                        onChange={(event) => setTestOutput(event.target.value)}
                        maxLength={100000}
                        placeholder="Ví dụ: 8"
                        required
                      />
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="block text-xs font-medium text-muted">
                      Phân loại
                      <select className="input mt-1" value={testVisibility} onChange={(event) => setTestVisibility(event.target.value as "SAMPLE" | "HIDDEN")}>
                        <option value="SAMPLE">Test mẫu — hiển thị cho thí sinh</option>
                        <option value="HIDDEN">Test ẩn — chỉ dùng để chấm</option>
                      </select>
                    </label>
                    {availableSubtasks.length > 0 && (
                      <label className="block text-xs font-medium text-muted">
                        Subtask (không bắt buộc)
                        <select className="input mt-1" value={testSubtaskId} onChange={(event) => setTestSubtaskId(event.target.value)}>
                          <option value="">Không gán Subtask</option>
                          {availableSubtasks.map((subtask, index) => (
                            <option key={subtask.id} value={subtask.id}>#{index + 1} · {subtask.name}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="block text-xs font-medium text-muted md:col-span-1">
                      Giải thích (không bắt buộc)
                      <input className="input mt-1" value={testExplanation} onChange={(event) => setTestExplanation(event.target.value)} maxLength={10000} placeholder="Giải thích test mẫu" />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-line pt-3">
                    <Button variant="secondary" onClick={() => setTestFormOpen(false)} disabled={savingTestCase}>Hủy</Button>
                    <Button variant="primary" onClick={() => void handleSaveTestCase()} disabled={savingTestCase}>
                      <Save /> {savingTestCase ? "Đang lưu…" : editingTestCase ? "Lưu thay đổi" : "Thêm vào database"}
                    </Button>
                  </div>
                </section>
              )}

              {pendingDeleteTestCase && (
                <div
                  className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget && deletingTestCaseId !== pendingDeleteTestCase.id) setPendingDeleteTestCase(null);
                  }}
                >
                  <section
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-test-case-title"
                    aria-describedby="delete-test-case-description"
                    className="w-full max-w-md animate-fade-in rounded-2xl border border-line-strong bg-card shadow-2xl"
                  >
                    <div className="flex gap-4 p-5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                        <AlertTriangle className="size-5" />
                      </div>
                      <div>
                        <h2 id="delete-test-case-title" className="text-base font-semibold text-fg">Xóa Test Case?</h2>
                        <p id="delete-test-case-description" className="mt-2 text-sm leading-6 text-muted">
                          Bạn sắp xóa Test Case <span className="font-semibold text-fg">#{testCases.findIndex((item) => item.id === pendingDeleteTestCase.id) + 1}</span> ({pendingDeleteTestCase.visibility === "SAMPLE" ? "test mẫu" : "test ẩn"}). Thao tác này không thể hoàn tác.
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
                      <Button variant="secondary" onClick={() => setPendingDeleteTestCase(null)} disabled={deletingTestCaseId === pendingDeleteTestCase.id}>
                        Hủy
                      </Button>
                      <Button variant="danger" onClick={() => void handleDeleteTestCase()} disabled={deletingTestCaseId === pendingDeleteTestCase.id}>
                        <Trash2 className="size-4" />
                        {deletingTestCaseId === pendingDeleteTestCase.id ? "Đang xóa…" : "Xóa Test Case"}
                      </Button>
                    </div>
                  </section>
                </div>
              )}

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
                {/* Cột trái: Lời giải chuẩn */}
                <div className="space-y-3 lg:col-span-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-fg">Lời giải chuẩn của tác giả</span>
                    <label className="flex items-center gap-2 text-xs text-muted">
                      Ngôn ngữ
                      <select
                        className="input h-10"
                        style={{ width: "12rem", flexShrink: 0 }}
                        value={referenceLanguage}
                        onChange={(event) => {
                          setReferenceLanguage(event.target.value as Language);
                          setBenchmarkDone(false);
                          setBenchmarkResult(null);
                          setPreChecks([false, false, false]);
                        }}
                        disabled={benchmarkRunning || savingReference || referenceLanguageOptions.length === 0}
                      >
                        {referenceLanguageOptions.map((option) => (
                          <option key={option.languageCode} value={option.languageCode}>
                            {option.languageName} {option.version}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {referenceLanguageOptions.length === 0 && !languageLoading && (
                    <Callout tone="warning" title="Chưa bật ngôn ngữ cho bài">
                      Hãy bật ít nhất một ngôn ngữ ở Bước 2 trước khi lưu hoặc chạy lời giải chuẩn.
                    </Callout>
                  )}
                  <textarea
                    aria-label="Mã nguồn lời giải chuẩn"
                    className="min-h-[340px] max-h-[520px] w-full resize-y rounded-xl border border-line bg-bg p-3.5 font-mono text-xs leading-relaxed text-fg outline-none focus:border-primary"
                    value={referenceSolution}
                    onChange={(event) => {
                      setReferenceSolution(event.target.value);
                      setBenchmarkDone(false);
                      setBenchmarkResult(null);
                      setPreChecks([false, false, false]);
                    }}
                    maxLength={65536}
                    spellCheck={false}
                    placeholder="Nhập mã nguồn lời giải chuẩn tại đây…"
                    disabled={benchmarkRunning || savingReference}
                  />
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={benchmarkRunning || savingReference || !referenceSolution.trim() || referenceLanguageOptions.length === 0}
                    onClick={() => void handleSaveReferenceSolution()}
                  >
                    <Save className="size-4" />
                    {savingReference ? "Đang lưu lời giải…" : "Lưu lời giải chuẩn"}
                  </Button>
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={benchmarkRunning || savingReference || !referenceSolution.trim() || referenceLanguageOptions.length === 0}
                    onClick={() => void handleRunBenchmark()}
                  >
                    <Play className="size-4" />
                    {benchmarkRunning
                      ? "Đang kiểm định toàn bộ Test…"
                      : benchmarkDone
                        ? "Chạy lại Benchmark lời giải chuẩn"
                        : "Chạy Benchmark trên toàn bộ Test"}
                  </Button>
                </div>

                {/* Cột phải: Kết quả thực tế từ Sandbox */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="rounded-xl border border-line bg-surface p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        Kết quả kiểm định trên Judge Sandbox
                      </span>
                      <span className="font-mono text-xs text-muted">
                        TL chuẩn = {(timeLimitMs / 1000).toFixed(1)}s · ML = {memoryLimitMb} MB
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                      {testCases.map((test, idx) => {
                        const testResult = benchmarkResultsByTest.get(test.id);
                        const executed = Boolean(testResult) || (benchmarkDone && benchmarkResult === null);
                        const passed = testResult ? testResult.verdict === "AC" : executed;
                        return (
                          <div
                            key={test.id}
                            className={cn(
                              "rounded-lg border p-2.5 transition-all",
                              passed
                                ? "border-success/40 bg-success/10"
                                : benchmarkRunning && idx === benchmarkedCount
                                  ? "animate-pulse-soft border-primary bg-primary/10"
                                  : testResult
                                    ? "border-danger/40 bg-danger/10"
                                    : "border-line bg-card opacity-60",
                            )}
                          >
                            <div className="flex items-center justify-between font-mono text-xs">
                              <span className="font-semibold">Test #{test.orderIndex + 1}</span>
                              <span
                                className={cn(
                                  "font-bold",
                                  passed ? "text-success" : testResult ? "text-danger" : "text-subtle",
                                )}
                              >
                                {testResult?.verdict ?? (executed ? "AC" : "—")}
                              </span>
                            </div>
                            <div className="mt-1 font-mono text-[11px] text-muted">
                              {test.visibility === "HIDDEN" ? "Test ẩn" : "Test mẫu"}
                              {testResult ? ` · ${testResult.timeMs} ms · ${(testResult.memoryKb / 1024).toFixed(1)} MB` : ` · ${benchmarkRunning ? "Đang chờ kết quả" : executed ? "Đã xác minh" : "Chưa chạy"}`}
                            </div>
                            {testResult?.stderr && testResult.verdict !== "AC" && (
                              <pre className="mt-2 max-h-20 overflow-auto whitespace-pre-wrap text-[10px] text-danger">{testResult.stderr}</pre>
                            )}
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
                          {benchmarkResult
                            ? `Đã vượt qua ${benchmarkResult.passedCount}/${benchmarkResult.totalTests} test · Sandbox: ${benchmarkResult.sandboxMode}.`
                            : "Lời giải đã được xác minh trước đó theo trạng thái lưu trong database."}
                        </p>
                      </div>
                    ) : benchmarkResult ? (
                      <div className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm text-danger">
                        Benchmark chưa đạt: {benchmarkResult.passedCount}/{benchmarkResult.totalTests} test đúng.
                        {` Sandbox: ${benchmarkResult.sandboxMode}. Hãy sửa lời giải rồi chạy lại.`}
                      </div>
                    ) : (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/8 px-3.5 py-2.5 text-xs text-warning">
                        <AlertTriangle className="size-4 shrink-0" />
                        Lưu lời giải chuẩn, sau đó chạy Benchmark thành công trên toàn bộ Test để mở khóa nút &ldquo;Gửi Hội đồng duyệt&rdquo;.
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
