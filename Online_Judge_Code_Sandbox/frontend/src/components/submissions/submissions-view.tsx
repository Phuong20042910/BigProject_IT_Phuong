"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Copy,
  Search,
} from "lucide-react";
import { SUBMISSIONS } from "@/lib/mock/judge";
import { PROBLEMS } from "@/lib/mock/problems";
import { VERDICT_LABEL, type Verdict } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Card, StatCard } from "@/components/ui/card";
import { Table } from "@/components/ui/misc";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import {
  buildDeterministicTests,
  formatSubmissionTime,
  getLanguageLabel,
} from "./submission-utils";

type DetailTab = "tests" | "source" | "logs" | "history";

const TEST_LABELS = ["Mẫu", "Trùng giá trị", "Số âm", "Biên nhỏ nhất", "Dữ liệu lớn"];

export function SubmissionsView() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string>(SUBMISSIONS[0]?.id ?? "");
  const [activeTab, setActiveTab] = useState<DetailTab>("tests");
  const [showAllTests, setShowAllTests] = useState(false);
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const selected = useMemo(
    () => SUBMISSIONS.find((s) => s.id === selectedId) ?? SUBMISSIONS[0],
    [selectedId],
  );

  const testBreakdown = useMemo(
    () => (selected ? buildDeterministicTests(selected) : []),
    [selected],
  );

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUBMISSIONS;
    return SUBMISSIONS.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.problemId.toLowerCase().includes(q) ||
        s.problemTitle.toLowerCase().includes(q) ||
        s.verdict.toLowerCase().includes(q),
    );
  }, [query]);

  const nextProblem = useMemo(() => {
    if (!selected) return PROBLEMS[0];
    return PROBLEMS.find((p) => p.id !== selected.problemId) ?? PROBLEMS[0];
  }, [selected]);

  if (!selected) {
    return (
      <Card className="p-10 text-center text-sm text-muted">
        Chưa có bài nộp nào. Hãy chọn một bài tập để bắt đầu luyện tập.
      </Card>
    );
  }

  const passedCount = testBreakdown.filter((t) => t.status === "AC").length;
  const passPct = selected.totalTests > 0 ? Math.round((passedCount / selected.totalTests) * 100) : 0;
  const isAc = selected.verdict === "AC";
  const isWarn = selected.verdict === "TLE" || selected.verdict === "MLE";
  const memMb = selected.memoryKb != null ? (selected.memoryKb / 1024).toFixed(1).replace(".", ",") : "—";
  const visibleTests = showAllTests ? testBreakdown : testBreakdown.slice(0, 5);

  const handleCopySource = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(false), 1600);
    toast({ title: "Đã sao chép mã nguồn bài nộp", tone: "info" });
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Heading + Back Button (matches Figma Screen 3) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span>Bài nộp</span>
            <span>/</span>
            <span className="font-mono font-medium text-fg">#SUB-{selected.id}</span>
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-fg">Kết quả bài nộp</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Chọn bài nộp"
            value={selected.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setShowAllTests(false);
            }}
            className="h-9 cursor-pointer rounded-xl border border-line bg-card px-3 text-xs font-medium text-fg outline-none hover:border-line-strong focus:border-primary"
          >
            {SUBMISSIONS.map((s) => (
              <option key={s.id} value={s.id}>
                #SUB-{s.id} · {s.problemId} ({s.verdict})
              </option>
            ))}
          </select>

          <Link
            href={`/problems/${selected.problemId}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-card px-4 text-xs font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface"
          >
            <ChevronLeft className="size-3.5" />
            Quay lại bài tập
          </Link>
        </div>
      </div>

      {/* Hero Verdict Banner */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-6 py-5",
          isAc
            ? "border-[#c7ebd9] bg-[#e9f7f0]"
            : isWarn
              ? "border-[#f5dfb2] bg-[#fef7e6]"
              : "border-[#f4cdcd] bg-[#fdf0f0]",
        )}
      >
        <div className="flex items-center gap-4">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              isAc
                ? "bg-[#c9eddc] text-[#0d8a6a]"
                : isWarn
                  ? "bg-[#fae6be] text-[#c47f17]"
                  : "bg-[#f8d3d3] text-[#d14343]",
            )}
          >
            {isAc ? <Check className="size-6 stroke-[2.5]" /> : <AlertCircle className="size-6" />}
          </div>
          <div>
            <div
              className={cn(
                "text-xl font-bold tracking-tight",
                isAc ? "text-[#0d8a6a]" : isWarn ? "text-[#b87615]" : "text-[#c83a3a]",
              )}
            >
              {VERDICT_LABEL[selected.verdict]}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {isAc
                ? `Chính xác! Bạn đã vượt qua toàn bộ ${selected.totalTests} test case.`
                : `Đạt ${passedCount}/${selected.totalTests} test case${selected.failedAt ? ` · Dừng tại test #${selected.failedAt}` : ""}.`}
            </p>
          </div>
        </div>

        <div className="text-right">
          {isAc && (
            <div className="inline-block rounded-lg bg-[#d4f2e3] px-3 py-1 text-xs font-semibold text-[#0d8a6a]">
              +20 điểm luyện tập
            </div>
          )}
          <div className="mt-1.5 text-xs text-muted">
            {selected.problemId}. {selected.problemTitle}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
        {/* Left Column: 3 KPIs + Tabbed Details + Next Challenge Banner */}
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Test case"
              value={`${passedCount} / ${selected.totalTests}`}
              hint={`${passPct}% hoàn thành`}
              tone={isAc ? "success" : "warning"}
            />
            <StatCard
              label="Thời gian chạy"
              value={selected.timeMs != null ? `${selected.timeMs} ms` : "—"}
              hint="Giới hạn: 1.000 ms"
            />
            <StatCard
              label="Bộ nhớ sử dụng"
              value={memMb !== "—" ? `${memMb} MB` : "—"}
              hint="Giới hạn: 128 MB"
            />
          </div>

          <Card className="overflow-hidden">
            <Tabs<DetailTab>
              value={activeTab}
              onChange={setActiveTab}
              items={[
                { value: "tests", label: "Test case" },
                { value: "source", label: "Mã nguồn đã nộp" },
                { value: "logs", label: "Nhật ký thực thi" },
                { value: "history", label: `Lịch sử (${SUBMISSIONS.length})` },
              ]}
            />

            {activeTab === "tests" && (
              <div>
                <div className="flex items-center justify-between px-5 pt-4 pb-2">
                  <div className="text-sm font-semibold text-fg">
                    {isAc ? "Tất cả test case đều đạt" : `Kết quả chi tiết (${passedCount}/${selected.totalTests} đạt)`}
                  </div>
                  <Badge tone={isAc ? "success" : "warning"}>{passedCount} passed</Badge>
                </div>

                <Table>
                  <thead>
                    <tr>
                      <th>Test case</th>
                      <th>Trạng thái</th>
                      <th>Thời gian</th>
                      <th className="text-right">Bộ nhớ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTests.map((tc) => {
                      const label = TEST_LABELS[(tc.index - 1) % TEST_LABELS.length];
                      const tcMb =
                        tc.memoryKb != null ? `${(tc.memoryKb / 1024).toFixed(1).replace(".", ",")} MB` : "—";
                      return (
                        <tr key={tc.index}>
                          <td className="font-mono text-xs text-muted">
                            #{String(tc.index).padStart(2, "0")} · {label}
                          </td>
                          <td>
                            {tc.status === "AC" ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                <Check className="size-3.5 stroke-[2.5]" />
                                Accepted
                              </span>
                            ) : (
                              <VerdictBadge verdict={tc.status} />
                            )}
                          </td>
                          <td className="font-mono text-xs text-muted">
                            {tc.timeMs != null ? `${tc.timeMs} ms` : "—"}
                          </td>
                          <td className="text-right font-mono text-xs text-muted">{tcMb}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>

                <div className="space-y-3 px-5 py-4">
                  {testBreakdown.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllTests((v) => !v)}
                      className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                    >
                      {showAllTests
                        ? "Thu gọn danh sách ↑"
                        : `Xem ${testBreakdown.length - 5} test case còn lại ↓`}
                    </button>
                  )}

                  <div className="rounded-xl bg-surface px-4 py-3 text-xs text-muted">
                    Dữ liệu của test ẩn được bảo mật để đảm bảo tính công bằng.
                  </div>
                </div>
              </div>
            )}

            {activeTab === "source" && (
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">
                    Ngôn ngữ: <strong className="text-fg">{getLanguageLabel(selected.language)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopySource(selected.sourceCode)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-medium text-fg hover:bg-surface"
                  >
                    {copiedCode ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
                    {copiedCode ? "Đã sao chép" : "Sao chép mã nguồn"}
                  </button>
                </div>
                <pre className="max-h-96 overflow-auto rounded-xl bg-[#0f1922] p-4 font-mono text-xs leading-relaxed text-slate-200">
                  {selected.sourceCode}
                </pre>
              </div>
            )}

            {activeTab === "logs" && (
              <div className="p-5">
                {selected.compileLog || selected.runtimeLog ? (
                  <pre className="overflow-x-auto rounded-xl border border-danger/25 bg-danger/6 p-4 font-mono text-xs leading-relaxed text-danger">
                    {selected.compileLog ?? selected.runtimeLog}
                  </pre>
                ) : (
                  <div className="rounded-xl bg-surface p-4 text-xs text-muted">
                    Không có lỗi biên dịch hoặc lỗi thực thi. Container thoát sạch với exit code <code className="font-mono font-semibold text-primary">0</code>.
                  </div>
                )}
              </div>
            )}

            {activeTab === "history" && (
              <div>
                <div className="border-b border-line px-5 py-3">
                  <div className="relative max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Tìm mã nộp hoặc tên bài..."
                      className="input h-9 pl-9 text-xs"
                    />
                  </div>
                </div>
                <Table>
                  <thead>
                    <tr>
                      <th>Mã nộp</th>
                      <th>Bài tập</th>
                      <th>Ngôn ngữ</th>
                      <th>Kết quả</th>
                      <th className="text-right">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => {
                          setSelectedId(s.id);
                          setActiveTab("tests");
                        }}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-primary/5",
                          s.id === selected.id && "bg-primary/8",
                        )}
                      >
                        <td className="font-mono text-xs font-semibold text-primary">#SUB-{s.id}</td>
                        <td className="text-xs font-medium text-fg">
                          {s.problemId}. {s.problemTitle}
                        </td>
                        <td className="text-xs text-muted">{getLanguageLabel(s.language)}</td>
                        <td>
                          <VerdictBadge verdict={s.verdict} />
                        </td>
                        <td className="text-right font-mono text-xs text-muted">
                          {s.timeMs != null ? `${s.timeMs} ms` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card>

          {/* Bottom Deep Forest Next Challenge CTA Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#103b30] px-6 py-5 text-white">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-[#95e2c6] uppercase">
                SẴN SÀNG CHO THỬ THÁCH TIẾP THEO?
              </div>
              <div className="mt-1 text-base font-bold">
                {nextProblem.id}. {nextProblem.title}
              </div>
            </div>
            <Link
              href={`/problems/${nextProblem.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#d6f3e8] px-4 text-sm font-semibold text-[#103b30] transition-colors hover:bg-[#c5ecdd]"
            >
              Luyện tiếp
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        {/* Right Column: Submission Info + Sandbox Execution Pipeline */}
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-fg">Thông tin bài nộp</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Mã bài nộp</dt>
                <dd className="font-mono font-semibold text-fg">#SUB-{selected.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Bài tập</dt>
                <dd className="font-medium text-fg">
                  {selected.problemId}. {selected.problemTitle}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Người nộp</dt>
                <dd className="font-medium text-fg">{selected.userName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Ngôn ngữ</dt>
                <dd className="font-medium text-fg">{getLanguageLabel(selected.language)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Thời điểm</dt>
                <dd className="font-mono text-fg">{formatSubmissionTime(selected.submittedAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Chế độ</dt>
                <dd className="font-medium text-fg">
                  {selected.contestId ? "Thi đấu (Contest)" : "Chấm toàn bộ test"}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setActiveTab("source")}
              className="mt-4 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Xem mã nguồn đã nộp
              <ArrowUpRight className="size-3.5" />
            </button>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-bold text-fg">Được chấm trong Sandbox</h2>
            <p className="mt-1 text-xs text-muted">Mỗi lần nộp là một môi trường cách ly.</p>

            <div className="mt-4 space-y-3.5">
              {[
                { step: "01 Tiếp nhận bài nộp", sub: "API → Redis BullMQ" },
                { step: "02 Khởi tạo Sandbox", sub: "Worker → Docker Container" },
                { step: "03 Thực thi & so sánh", sub: `${passedCount} / ${selected.totalTests} test case hoàn thành` },
                { step: "04 Dọn dẹp môi trường", sub: "Container đã được hủy" },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-2.5 text-xs">
                  <Check className="mt-0.5 size-3.5 shrink-0 stroke-[2.5] text-primary" />
                  <div>
                    <div className="font-semibold text-fg">{item.step}</div>
                    <div className="text-[11px] text-muted">{item.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 inline-flex items-center rounded-lg bg-[#e6f6f0] px-3 py-1.5 text-[11px] font-semibold text-[#0d8a6a]">
              Không mạng · Không quyền root
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
