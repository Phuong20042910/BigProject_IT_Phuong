"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  FileCode2,
  History,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Zap,
} from "lucide-react";
import { SUBMISSIONS } from "@/lib/mock/judge";
import { VERDICT_LABEL, type Verdict } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui/card";
import { Callout, PageHeader, Table } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import {
  buildDeterministicTests,
  formatSubmissionTime,
  getLanguageLabel,
} from "./submission-utils";

type VerdictFilter = "ALL" | Verdict;

export function SubmissionsView() {
  const { toast } = useToast();
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(SUBMISSIONS[0]?.id ?? "");
  const [copiedCode, setCopiedCode] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Tính toán các chỉ số thống kê từ SUBMISSIONS
  const stats = useMemo(() => {
    const total = SUBMISSIONS.length;
    const acList = SUBMISSIONS.filter((s) => s.verdict === "AC");
    const acRate = total > 0 ? ((acList.length / total) * 100).toFixed(1).replace(".", ",") : "0";
    const bestAc = acList.reduce<(typeof SUBMISSIONS)[number] | null>((best, cur) => {
      if (cur.timeMs == null) return best;
      if (!best || (best.timeMs ?? Infinity) > cur.timeMs) return cur;
      return best;
    }, null);

    return {
      total,
      acCount: acList.length,
      acRate,
      bestTimeMs: bestAc?.timeMs ?? 80,
      bestProblemId: bestAc?.problemId ?? "P001",
    };
  }, []);

  // Lọc danh sách bài nộp
  const filteredSubmissions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUBMISSIONS.filter((s) => {
      if (verdictFilter !== "ALL" && s.verdict !== verdictFilter) return false;
      if (q) {
        const hitId = s.id.toLowerCase().includes(q);
        const hitPid = s.problemId.toLowerCase().includes(q);
        const hitTitle = s.problemTitle.toLowerCase().includes(q);
        if (!hitId && !hitPid && !hitTitle) return false;
      }
      return true;
    });
  }, [verdictFilter, query]);

  const selectedSubmission = useMemo(() => {
    return (
      filteredSubmissions.find((s) => s.id === selectedId) ??
      filteredSubmissions[0] ??
      null
    );
  }, [filteredSubmissions, selectedId]);

  const testBreakdown = useMemo(() => {
    return selectedSubmission ? buildDeterministicTests(selectedSubmission) : [];
  }, [selectedSubmission]);

  const handleCopySource = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(false), 1600);
    toast({ title: "Đã sao chép mã nguồn bài nộp", tone: "info" });
  };

  const resetFilters = () => {
    setVerdictFilter("ALL");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Học tập & Thi đấu"
        title="Lịch sử nộp bài"
        description="Tra cứu kết quả chấm chi tiết từng test case, nhật ký biên dịch/thực thi và xem lại mã nguồn đã gửi vào Docker Sandbox."
        actions={
          <Link
            href="/problems"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-fg shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
          >
            <Terminal className="size-4" />
            Tiếp tục luyện tập
          </Link>
        }
      />

      {/* Top StatCards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tổng số lần nộp"
          value={`${stats.total} lượt`}
          hint="Lưu trữ đầy đủ mã nguồn & log biên dịch"
          icon={<History />}
          tone="primary"
        />
        <StatCard
          label="Tỷ lệ AC"
          value={`${stats.acRate}%`}
          hint={`${stats.acCount} / ${stats.total} lượt đạt Accepted`}
          icon={<CheckCircle2 />}
          tone="success"
        />
        <StatCard
          label="Lỗi thường gặp nhất"
          value="TLE / WA"
          hint="Quá thời gian O(N²) & sai trường hợp biên"
          icon={<AlertTriangle />}
          tone="warning"
        />
        <StatCard
          label="Thời gian chạy tốt nhất"
          value={`${stats.bestTimeMs} ms`}
          hint={`Bài ${stats.bestProblemId} · C++20 (GCC 12) tối ưu O(N)`}
          icon={<Zap />}
          tone="info"
        />
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">Kết quả chấm:</span>
            <Segmented<VerdictFilter>
              size="sm"
              value={verdictFilter}
              onChange={setVerdictFilter}
              items={[
                { value: "ALL", label: "Tất cả" },
                { value: "AC", label: "AC" },
                { value: "WA", label: "WA" },
                { value: "TLE", label: "TLE" },
                { value: "MLE", label: "MLE" },
                { value: "RE", label: "RE" },
                { value: "CE", label: "CE" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo mã nộp (#784512) hoặc bài tập..."
                className="input h-9 pl-9 text-xs"
              />
            </div>
            {(verdictFilter !== "ALL" || query.trim() !== "") && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="size-3.5" />
                Xóa lọc
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Master-Detail Grid */}
      <div className="grid items-start gap-6 xl:grid-cols-[1.2fr_1fr]">
        {/* Master Table */}
        <Card className="overflow-hidden">
          <CardHeader
            icon={<Trophy />}
            title={`Danh sách lượt nộp (${filteredSubmissions.length})`}
            description="Chọn một hàng để mở bảng phân tích chi tiết từng test ẩn ở khung bên phải"
          />

          <Table>
            <thead>
              <tr>
                <th>Mã nộp</th>
                <th>Bài tập</th>
                <th>Ngôn ngữ</th>
                <th>Kết quả</th>
                <th>Thời gian</th>
                <th>Bộ nhớ</th>
                <th className="text-right">Thời điểm</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="space-y-2">
                      <div className="text-sm font-medium text-fg">Không có lượt nộp nào khớp bộ lọc</div>
                      <p className="text-xs text-muted">Hãy chọn trạng thái chấm khác hoặc xóa từ khóa tìm kiếm.</p>
                      <Button variant="secondary" size="sm" onClick={resetFilters}>
                        <RotateCcw className="size-3.5" />
                        Hiển thị tất cả
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredSubmissions.map((s) => {
                  const active = selectedSubmission?.id === s.id;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        active ? "bg-primary/10" : "hover:bg-elevated/50",
                      )}
                    >
                      <td className="font-mono text-xs font-semibold text-primary">#{s.id}</td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/problems/${s.problemId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-medium text-fg hover:text-primary hover:underline"
                          >
                            <span className="font-mono text-xs text-muted">{s.problemId}</span> · {s.problemTitle}
                          </Link>
                          {s.contestId && (
                            <Badge tone="warning" className="px-1.5 py-0 text-[10px]">
                              Contest
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="text-xs text-muted">{getLanguageLabel(s.language)}</td>
                      <td>
                        <VerdictBadge verdict={s.verdict} />
                      </td>
                      <td className="font-mono text-xs tabular-nums text-fg">
                        {s.timeMs != null ? `${s.timeMs} ms` : "—"}
                      </td>
                      <td className="font-mono text-xs tabular-nums text-muted">
                        {s.memoryKb != null ? `${formatNumber(s.memoryKb)} KB` : "—"}
                      </td>
                      <td className="text-right font-mono text-xs whitespace-nowrap text-subtle">
                        {formatSubmissionTime(s.submittedAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </Card>

        {/* Detail Pane */}
        {selectedSubmission ? (
          <Card className="overflow-hidden">
            <CardHeader
              icon={<FileCode2 className="text-primary" />}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-primary">#{selectedSubmission.id}</span>
                  <VerdictBadge verdict={selectedSubmission.verdict} />
                  <span>{VERDICT_LABEL[selectedSubmission.verdict]}</span>
                </span>
              }
              description={
                <span>
                  Bài{" "}
                  <Link
                    href={`/problems/${selectedSubmission.problemId}`}
                    className="font-medium text-fg hover:text-primary hover:underline"
                  >
                    {selectedSubmission.problemId} · {selectedSubmission.problemTitle}
                  </Link>{" "}
                  · Nộp lúc {formatSubmissionTime(selectedSubmission.submittedAt)}
                </span>
              }
            />

            <CardBody className="space-y-4">
              {/* Tóm tắt thông số thực thi */}
              <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-line bg-surface p-3 text-xs">
                <div>
                  <div className="text-subtle">Ngôn ngữ</div>
                  <div className="mt-0.5 font-medium text-fg">{getLanguageLabel(selectedSubmission.language)}</div>
                </div>
                <div>
                  <div className="text-subtle">Thời gian cực đại</div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono font-semibold text-fg">
                    <Clock className="size-3.5 text-info" />
                    {selectedSubmission.timeMs != null ? `${selectedSubmission.timeMs} ms` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-subtle">Bộ nhớ đỉnh</div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono font-semibold text-fg">
                    <Cpu className="size-3.5 text-accent" />
                    {selectedSubmission.memoryKb != null
                      ? `${formatNumber(selectedSubmission.memoryKb)} KB`
                      : "—"}
                  </div>
                </div>
              </div>

              {/* Compile / Runtime Error Log nếu có */}
              {(selectedSubmission.compileLog || selectedSubmission.runtimeLog) && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-danger">
                    {selectedSubmission.compileLog
                      ? "Nhật ký lỗi biên dịch (Compilation Log)"
                      : "Nhật ký lỗi thực thi (Runtime Error Trace)"}
                  </div>
                  <pre className="overflow-x-auto rounded-lg border border-danger/35 bg-danger/8 p-3 font-mono text-xs leading-relaxed text-danger">
                    {selectedSubmission.compileLog ?? selectedSubmission.runtimeLog}
                  </pre>
                </div>
              )}

              {/* Bảng chi tiết từng Test Case */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-fg">
                    Chi tiết từng test ẩn ({testBreakdown.filter((t) => t.status === "AC").length}/
                    {selectedSubmission.totalTests} đạt AC)
                  </span>
                  {selectedSubmission.failedAt && selectedSubmission.verdict !== "AC" && (
                    <span className="font-mono text-[11px] text-warning">
                      Dừng sớm từ test #{selectedSubmission.failedAt}
                    </span>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto rounded-xl border border-line bg-surface">
                  <Table>
                    <thead>
                      <tr>
                        <th>Test</th>
                        <th>Trạng thái</th>
                        <th>Thời gian</th>
                        <th className="text-right">Bộ nhớ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {testBreakdown.map((tc) => (
                        <tr key={tc.index}>
                          <td className="font-mono text-xs font-medium text-muted">Test #{tc.index}</td>
                          <td>
                            {tc.status === "SKIPPED" ? (
                              <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
                                <VerdictBadge verdict="SKIPPED" />
                                <span>Bỏ qua</span>
                              </span>
                            ) : (
                              <VerdictBadge verdict={tc.status} />
                            )}
                          </td>
                          <td className="font-mono text-xs tabular-nums text-fg">
                            {tc.timeMs != null ? `${tc.timeMs} ms` : "—"}
                          </td>
                          <td className="text-right font-mono text-xs tabular-nums text-muted">
                            {tc.memoryKb != null ? `${formatNumber(tc.memoryKb)} KB` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>

              {/* Mã nguồn bài nộp */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">Mã nguồn bài nộp</span>
                  <button
                    type="button"
                    onClick={() => handleCopySource(selectedSubmission.sourceCode)}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-elevated px-2 py-1 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-fg"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="size-3 text-success" />
                        Đã sao chép
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        Sao chép code
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-48 overflow-auto rounded-lg border border-line bg-[#0f131c] p-3.5 font-mono text-xs leading-relaxed text-fg">
                  {selectedSubmission.sourceCode}
                </pre>
              </div>

              {/* Callout bảo mật bộ test ẩn */}
              <Callout tone="info" icon={<ShieldCheck />} title="Chính sách bảo mật dữ liệu Test ẩn">
                Hệ thống chỉ công bố trạng thái chấm, thời gian và bộ nhớ của từng test ẩn. Dữ liệu Input/Output gốc
                không bao giờ được trả về trình duyệt nhằm bảo vệ ngân hàng đề và chống học vẹt đáp án.
              </Callout>

              {/* Action Link Button */}
              <Link
                href={`/problems/${selectedSubmission.problemId}`}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-fg shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
              >
                <Sparkles className="size-4" />
                Mở trong IDE / Hỏi AI Tutor
                <ArrowUpRight className="size-4" />
              </Link>
            </CardBody>
          </Card>
        ) : (
          <Card className="p-8 text-center text-sm text-muted">
            Chọn một lượt nộp ở bảng bên trái để xem chi tiết kết quả chấm.
          </Card>
        )}
      </div>
    </div>
  );
}
