"use client";

import { useState } from "react";
import { FileCode2, History, RotateCcw } from "lucide-react";
import { VERDICT_LABEL, type Language, type ProblemDetailData, type Submission } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { VerdictBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  buildDeterministicTests,
  formatSubmissionTime,
  getLanguageLabel,
} from "@/components/submissions/submission-utils";

export function ProblemSubmissionsTab({
  problem,
  submissions,
  onLoadCode,
}: {
  problem: Pick<ProblemDetailData, "id">;
  submissions: Submission[];
  onLoadCode: (code: string, lang: Language) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(submissions[0]?.id ?? null);

  const activeSubmission =
    submissions.find((s) => s.id === selectedId) ?? submissions[0] ?? null;

  if (submissions.length === 0) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-2 p-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl bg-elevated text-muted">
          <History className="size-5" />
        </div>
        <div className="text-sm font-medium text-fg">Chưa có lần nộp nào cho bài {problem.id}</div>
        <p className="max-w-xs text-xs text-muted">
          Hãy viết lời giải ở khung bên phải và nhấn <b>⬆ Submit</b> để gửi bài vào hàng đợi chấm Docker Sandbox.
        </p>
      </div>
    );
  }

  const tests = activeSubmission ? buildDeterministicTests(activeSubmission) : [];
  const passedCount = tests.filter((t) => t.status === "AC").length;

  return (
    <div className="space-y-4 p-4 md:p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-fg">
            Lịch sử nộp bài {problem.id} ({submissions.length})
          </h2>
          <p className="text-xs text-muted">Nhấn vào một lượt nộp để xem chi tiết từng test &amp; mã nguồn</p>
        </div>
      </div>

      {/* Danh sách các lần nộp */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="divide-y divide-line">
          {submissions.map((sub) => {
            const isSelected = activeSubmission?.id === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedId(sub.id)}
                className={cn(
                  "flex w-full flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors",
                  isSelected ? "bg-primary/10" : "hover:bg-elevated/60",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-muted">#{sub.id}</span>
                  <VerdictBadge verdict={sub.verdict} />
                  <span className="text-xs text-fg">{getLanguageLabel(sub.language)}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs text-muted">
                  <span>{sub.timeMs != null ? `${sub.timeMs} ms` : "—"}</span>
                  <span>{sub.memoryKb != null ? `${formatNumber(sub.memoryKb)} KB` : "—"}</span>
                  <span className="text-subtle">{formatSubmissionTime(sub.submittedAt)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chi tiết lượt nộp đang chọn */}
      {activeSubmission && (
        <div className="space-y-3.5 rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary">#{activeSubmission.id}</span>
                <VerdictBadge verdict={activeSubmission.verdict} />
                <span className="text-xs font-medium text-fg">{VERDICT_LABEL[activeSubmission.verdict]}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                <span>Ngôn ngữ: {getLanguageLabel(activeSubmission.language)}</span>
                <span>·</span>
                <span>
                  Test đạt:{" "}
                  <b className="font-mono text-fg">
                    {passedCount}/{activeSubmission.totalTests}
                  </b>
                </span>
                <span>·</span>
                <span>Nộp lúc {formatSubmissionTime(activeSubmission.submittedAt)}</span>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => onLoadCode(activeSubmission.sourceCode, activeSubmission.language)}
            >
              <RotateCcw className="size-3.5" />
              Nạp code vào Editor
            </Button>
          </div>

          {(activeSubmission.compileLog || activeSubmission.runtimeLog) && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-danger">
                {activeSubmission.compileLog ? "Nhật ký lỗi biên dịch (Compiler stderr)" : "Nhật ký lỗi thực thi (Sandbox stderr)"}
              </div>
              <pre className="overflow-x-auto rounded-lg border border-danger/30 bg-danger/8 p-3 font-mono text-xs leading-relaxed text-danger">
                {activeSubmission.compileLog ?? activeSubmission.runtimeLog}
              </pre>
            </div>
          )}

          {/* Ô trạng thái nhanh từng test */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Trạng thái {activeSubmission.totalTests} test ẩn</span>
              {activeSubmission.failedAt && activeSubmission.verdict !== "AC" && (
                <span className="font-mono text-[11px] text-warning">
                  Dừng tại test #{activeSubmission.failedAt}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tests.map((tc) => (
                <div
                  key={tc.index}
                  title={
                    tc.status === "SKIPPED"
                      ? `Test #${tc.index}: Bỏ qua`
                      : `Test #${tc.index}: ${tc.status} (${tc.timeMs ?? 0}ms)`
                  }
                  className={cn(
                    "flex h-7 min-w-11 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold",
                    tc.status === "AC" && "border-success/30 bg-success/12 text-success",
                    (tc.status === "WA" || tc.status === "RE") && "border-danger/35 bg-danger/15 text-danger",
                    (tc.status === "TLE" || tc.status === "MLE") && "border-warning/35 bg-warning/15 text-warning",
                    tc.status === "SKIPPED" && "border-line bg-elevated/40 text-subtle",
                  )}
                >
                  #{tc.index}
                </div>
              ))}
            </div>
          </div>

          {/* Mã nguồn đã nộp */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <FileCode2 className="size-3.5 text-primary" />
              Mã nguồn đã gửi ({activeSubmission.sourceCode.split("\n").length} dòng)
            </div>
            <pre className="max-h-56 overflow-auto rounded-xl border border-line bg-[#0f1922] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
              {activeSubmission.sourceCode}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
