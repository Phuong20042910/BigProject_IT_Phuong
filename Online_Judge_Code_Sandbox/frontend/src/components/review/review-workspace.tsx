"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  ClipboardCheck,
  Code2,
  Cpu,
  Database,
  FileClock,
  HardDrive,
  MessageSquareWarning,
  RotateCcw,
  ShieldCheck,
  Tags,
  UserCheck,
  X,
} from "lucide-react";
import {
  Badge,
  DifficultyBadge,
  ProblemStatusBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui/card";
import { Callout, PageHeader, Progress, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import {
  INITIAL_REVIEW_QUEUE,
  OFFICIAL_TOPIC_TAGS,
  REVIEW_CHECKLIST_LABELS,
  type ReviewProblemItem,
  VISIBILITY_META,
} from "@/lib/mock/authoring";
import type { ProblemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ReviewWorkspace() {
  const { toast } = useToast();

  const [items, setItems] = useState<ReviewProblemItem[]>(INITIAL_REVIEW_QUEUE);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_REVIEW_QUEUE[0].id);

  // Lưu trạng thái 4 checkbox kiểm định theo từng mã đề
  const [checksByProblem, setChecksByProblem] = useState<Record<string, boolean[]>>(() => {
    const init: Record<string, boolean[]> = {};
    for (const item of INITIAL_REVIEW_QUEUE) {
      init[item.id] = item.tlWarning
        ? [true, true, false, true]
        : [true, true, true, true];
    }
    return init;
  });

  // Lưu nhận xét phản biện theo từng mã đề
  const [feedbackByProblem, setFeedbackByProblem] = useState<Record<string, string>>({
    P007: "Lời giải chuẩn chạy hết 0.92s / 1.0s trên test #14 (biên an toàn chỉ ×1.09). Đề nghị nâng Time Limit lên 2.0s hoặc tối ưu hằng số đọc/ghi trước khi xuất bản.",
    P002: "Bộ test 3 Subtask phân tầng rõ ràng, Special Judge bằng testlib.h kiểm tra đầy đủ đồ thị không liên thông và đường đi đồng trọng số.",
    P009: "",
  });

  const selected = items.find((i) => i.id === selectedId) ?? items[0];
  const currentChecks = checksByProblem[selected.id] ?? [false, false, false, false];
  const currentFeedback = feedbackByProblem[selected.id] ?? "";
  const checkedCount = currentChecks.filter(Boolean).length;
  const allChecked = checkedCount === REVIEW_CHECKLIST_LABELS.length;

  const pendingCount = items.filter((i) => i.status === "IN_REVIEW").length;
  const approvedCount = items.filter((i) => i.status === "APPROVED").length;
  const rejectedCount = items.filter((i) => i.status === "REJECTED").length;
  const warningCount = items.filter((i) => Boolean(i.tlWarning) && i.status === "IN_REVIEW").length;

  const safetyFactor = (selected.timeLimitMs / Math.max(1, selected.maxModelTimeMs)).toFixed(2);
  const timeRatioPct = Math.min(
    100,
    Math.round((selected.maxModelTimeMs / selected.timeLimitMs) * 100),
  );
  const memRatioPct = Math.min(
    100,
    Math.round((selected.maxModelMemoryMb / selected.memoryLimitMb) * 100),
  );

  function toggleCheck(idx: number) {
    setChecksByProblem((prev) => {
      const arr = prev[selected.id] ?? [false, false, false, false];
      return {
        ...prev,
        [selected.id]: arr.map((v, i) => (i === idx ? !v : v)),
      };
    });
  }

  function checkAllCurrent() {
    setChecksByProblem((prev) => ({
      ...prev,
      [selected.id]: REVIEW_CHECKLIST_LABELS.map(() => true),
    }));
  }

  function toggleOfficialTag(tag: string) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== selected.id) return it;
        const exists = it.officialTags.includes(tag);
        return {
          ...it,
          officialTags: exists
            ? it.officialTags.filter((t) => t !== tag)
            : [...it.officialTags, tag],
        };
      }),
    );
  }

  function transitionStatus(nextStatus: ProblemStatus) {
    if (nextStatus === "APPROVED" && !allChecked) {
      toast({
        title: "Chưa hoàn thành đủ 4 tiêu chí kiểm định",
        description: "Hội đồng cần tích xác nhận cả 4 mục kiểm tra kỹ thuật trước khi phê duyệt xuất bản.",
        tone: "warning",
      });
      return;
    }

    if (nextStatus === "REJECTED" && !currentFeedback.trim()) {
      toast({
        title: "Vui lòng ghi rõ lý do từ chối",
        description: "Giảng viên ra đề cần nhận xét cụ thể (VD: chỉnh Time Limit, bổ sung test biên) để khắc phục.",
        tone: "warning",
      });
      return;
    }

    setItems((prev) =>
      prev.map((it) => (it.id === selected.id ? { ...it, status: nextStatus } : it)),
    );

    if (nextStatus === "APPROVED") {
      toast({
        title: `✓ Đã phê duyệt đề bài ${selected.id} (APPROVED)`,
        description: `"${selected.title}" đã được gắn ${selected.officialTags.length} nhãn chính thức và sẵn sàng đưa vào kỳ thi.`,
        tone: "success",
      });
    } else if (nextStatus === "REJECTED") {
      toast({
        title: `✕ Đã từ chối & trả lại đề bài ${selected.id} (REJECTED)`,
        description: `Phản hồi của Hội đồng đã gửi về cho ${selected.author} để hiệu chỉnh.`,
        tone: "danger",
      });
    } else {
      toast({
        title: `Đã đưa ${selected.id} trở lại hàng đợi IN_REVIEW`,
        tone: "info",
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hội đồng Chuyên môn & Giám thị (Problem Reviewer)"
        title="Kiểm định & Phê duyệt Đề thi"
        description="Rà soát độc lập biên an toàn Time Limit, độ phủ bộ test ẩn, trình chấm Special Judge và chuẩn hóa cây phân loại chủ đề thuật toán trước khi đưa đề vào ngân hàng chính thức."
      />

      {/* Thẻ thống kê nhanh hàng đợi */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Đang chờ duyệt (IN_REVIEW)"
          value={pendingCount}
          hint="Cần phản biện kỹ thuật trước giờ mở kỳ thi"
          icon={<FileClock />}
          tone="warning"
        />
        <StatCard
          label="Cảnh báo sát Time Limit"
          value={warningCount}
          hint="Biên an toàn < ×1.5 dễ gây TLE oan"
          icon={<AlertTriangle />}
          tone="danger"
        />
        <StatCard
          label="Đã phê duyệt (APPROVED)"
          value={approvedCount}
          hint="Đã khóa hash bộ test chuẩn trên S3"
          icon={<ShieldCheck />}
          tone="success"
        />
        <StatCard
          label="Từ chối & Yêu cầu sửa"
          value={rejectedCount}
          hint="Đã gửi kèm biên bản góp ý cho tác giả"
          icon={<MessageSquareWarning />}
          tone="info"
        />
      </div>

      {/* Bố cục Master - Detail */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* CỘT TRÁI: MASTER QUEUE */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">
              Hàng đợi đề gửi duyệt ({items.length})
            </span>
            <span className="text-[11px] text-subtle">Nhấp để kiểm tra chi tiết</span>
          </div>

          <div className="space-y-2.5">
            {items.map((item) => {
              const active = item.id === selected.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-all",
                    active
                      ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                      : "border-line bg-card hover:border-line-strong",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {item.id}
                    </span>
                    <ProblemStatusBadge status={item.status} />
                  </div>

                  <div className="mt-1.5 text-sm font-semibold text-fg">{item.title}</div>

                  <div className="mt-1 text-xs text-muted">
                    {item.author} · <span className="text-subtle">{item.submittedAt}</span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <DifficultyBadge difficulty={item.difficulty} />
                    <Badge tone={item.scoringType === "ACM_ICPC" ? "primary" : "info"}>
                      {item.scoringType === "ACM_ICPC" ? "ACM" : "IOI · Subtask"}
                    </Badge>
                    <Badge tone="neutral">{item.hiddenTestCount} test ẩn</Badge>
                  </div>

                  {item.tlWarning ? (
                    <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-warning/35 bg-warning/12 px-2.5 py-1.5 font-mono text-[11px] font-medium text-warning">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      {item.tlWarning}
                    </div>
                  ) : (
                    <div className="mt-2 font-mono text-[11px] text-success">
                      ✓ Benchmark {(item.maxModelTimeMs / 1000).toFixed(2)}s /{" "}
                      {(item.timeLimitMs / 1000).toFixed(1)}s
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* CỘT PHẢI: DETAIL PANEL */}
        <div className="space-y-5 lg:col-span-8">
          <Card className="border-line-strong">
            <CardHeader
              icon={<ClipboardCheck />}
              title={
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-primary">{selected.id}</span>
                  <span>— {selected.title}</span>
                  <ProblemStatusBadge status={selected.status} />
                </div>
              }
              description={`Gửi bởi ${selected.author} (${selected.department}) lúc ${selected.submittedAt} · Hiển thị: ${VISIBILITY_META[selected.visibility].badge}`}
              action={
                selected.status !== "IN_REVIEW" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => transitionStatus("IN_REVIEW")}
                  >
                    <RotateCcw className="size-3.5" />
                    Mở xét duyệt lại
                  </Button>
                ) : undefined
              }
            />

            <CardBody className="space-y-5 p-5">
              {/* Cảnh báo nổi bật nếu lời giải chuẩn quá sát Time Limit */}
              {selected.tlWarning && (
                <Callout
                  tone="warning"
                  icon={<AlertTriangle />}
                  title={`Cảnh báo Hiệu năng Benchmark: ${selected.tlWarning}`}
                >
                  Lời giải chuẩn C++20 của tác giả tiêu tốn tới{" "}
                  <b>{(selected.maxModelTimeMs / 1000).toFixed(2)}s</b> trên giới hạn{" "}
                  <b>{(selected.timeLimitMs / 1000).toFixed(1)}s</b> (biên an toàn chỉ đạt{" "}
                  <b>×{safetyFactor}</b>, thấp hơn ngưỡng khuyến nghị <b>≥ ×2.0</b>). Thí sinh cài đúng
                  thuật toán chuẩn nhưng dùng cấu trúc I/O thông thường rất dễ bị chấm TLE sai lệch!
                </Callout>
              )}

              {/* Chỉ số Benchmark, Số lượng Test & Checker */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                <div
                  className={cn(
                    "rounded-xl border p-3.5",
                    selected.tlWarning
                      ? "border-warning/45 bg-warning/8"
                      : "border-line bg-surface",
                  )}
                >
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="size-3.5 text-primary" />
                      Benchmark Thời gian
                    </span>
                    <Badge tone={selected.tlWarning ? "warning" : "success"} className="font-mono">
                      ×{safetyFactor}
                    </Badge>
                  </div>
                  <div className="mt-1.5 font-mono text-base font-bold text-fg">
                    {(selected.maxModelTimeMs / 1000).toFixed(2)}s{" "}
                    <span className="text-xs font-normal text-muted">
                      / {(selected.timeLimitMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <Progress
                    value={timeRatioPct}
                    max={100}
                    tone={selected.tlWarning ? "warning" : "success"}
                    className="mt-2"
                  />
                </div>

                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="size-3.5 text-info" />
                      Đỉnh Bộ nhớ RAM
                    </span>
                    <span className="font-mono text-[11px]">{memRatioPct}%</span>
                  </div>
                  <div className="mt-1.5 font-mono text-base font-bold text-fg">
                    {selected.maxModelMemoryMb} MB{" "}
                    <span className="text-xs font-normal text-muted">
                      / {selected.memoryLimitMb} MB
                    </span>
                  </div>
                  <Progress value={memRatioPct} max={100} tone="info" className="mt-2" />
                </div>

                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Database className="size-3.5 text-success" />
                      Quy mô Bộ Test S3
                    </span>
                    <Badge tone="neutral">{selected.scoringType}</Badge>
                  </div>
                  <div className="mt-1.5 font-mono text-base font-bold text-fg">
                    {selected.hiddenTestCount} ẩn{" "}
                    <span className="text-xs font-normal text-muted">
                      + {selected.sampleTestCount} mẫu
                    </span>
                  </div>
                  <div className="mt-1.5 truncate text-[11px] text-muted">
                    {selected.subtasks
                      ? `${selected.subtasks.length} Subtask (Tổng 100 điểm)`
                      : "Chấm All-or-Nothing chuẩn ICPC"}
                  </div>
                </div>
              </div>

              {/* Tóm tắt đề bài, Ràng buộc, Checker & Ghi chú của Giảng viên */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
                  <div className="text-xs font-semibold text-fg">Tóm tắt nội dung & Ràng buộc</div>
                  <p className="text-xs leading-relaxed text-muted">{selected.statementSummary}</p>
                  <div className="rounded-lg border border-line bg-bg px-2.5 py-1.5 font-mono text-[11px] text-info">
                    {selected.constraints}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                    <Code2 className="size-3.5 text-primary" />
                    Trình chấm: {selected.checkerLabel}
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{selected.checkerDetail}</p>
                  <div className="rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] text-muted">
                    <b className="text-fg">Ghi chú tác giả:</b> {selected.setterNote}
                  </div>
                </div>
              </div>

              {/* Nếu là bài IOI thì hiển thị bảng Subtask để đối chiếu */}
              {selected.subtasks && (
                <div className="rounded-xl border border-line bg-surface">
                  <div className="border-b border-line px-4 py-2 text-xs font-semibold">
                    Bảng phân bổ điểm Subtask ({selected.subtasks.reduce((s, x) => s + x.points, 0)} / 100 điểm)
                  </div>
                  <Table>
                    <thead>
                      <tr>
                        <th>Subtask</th>
                        <th>Ràng buộc</th>
                        <th>Dải Test</th>
                        <th className="text-right">Điểm số</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.subtasks.map((st) => (
                        <tr key={st.id}>
                          <td className="font-mono text-xs font-semibold text-info">#{st.id}</td>
                          <td className="font-mono text-xs">{st.constraint}</td>
                          <td className="font-mono text-xs text-muted">{st.tests}</td>
                          <td className="text-right font-mono text-xs font-bold">{st.points}đ</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}

              {/* 4 Checkbox xác minh kỹ thuật bắt buộc */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="size-4 text-primary" />
                    <span className="text-sm font-semibold">
                      Danh mục Kiểm định Bắt buộc của Hội đồng ({checkedCount}/4)
                    </span>
                  </div>
                  {!allChecked && (
                    <button
                      type="button"
                      onClick={checkAllCurrent}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <CheckCheck className="size-3.5" />
                      Đánh dấu đạt cả 4 mục
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {REVIEW_CHECKLIST_LABELS.map((label, idx) => {
                    const checked = currentChecks[idx] ?? false;
                    return (
                      <label
                        key={idx}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-xs transition-colors",
                          checked
                            ? "border-success/30 bg-success/8 text-fg"
                            : "border-line bg-card text-muted hover:border-line-strong",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCheck(idx)}
                          className="mt-0.5 size-4 accent-primary"
                        />
                        <span className="leading-relaxed">{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Gắn nhãn chủ đề chính thức (Official Topic Tags) */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Tags className="size-4 text-info" />
                    Gán nhãn Chủ đề Thuật toán Chính thức ({selected.officialTags.length} nhãn)
                  </div>
                  <span className="text-[11px] text-subtle">
                    Hiển thị trên bộ lọc Ngân hàng bài tập & Radar năng lực
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {OFFICIAL_TOPIC_TAGS.map((tag) => {
                    const active = selected.officialTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleOfficialTag(tag)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-line bg-card text-muted hover:border-line-strong hover:text-fg",
                        )}
                      >
                        {active ? `✓ ${tag}` : `+ ${tag}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nhận xét phản biện & Cụm nút Quyết định */}
              <div className="space-y-3 border-t border-line pt-4">
                <div>
                  <label className="label" htmlFor="reviewer-feedback">
                    Biên bản nhận xét / Yêu cầu chỉnh sửa gửi Giảng viên Ra đề
                  </label>
                  <textarea
                    id="reviewer-feedback"
                    rows={3}
                    className="input text-xs leading-relaxed"
                    placeholder="Nhập ghi chú thẩm định chuyên môn (bắt buộc nếu Từ chối & trả lại)..."
                    value={currentFeedback}
                    onChange={(e) =>
                      setFeedbackByProblem((prev) => ({
                        ...prev,
                        [selected.id]: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-muted">
                    Quyết định sẽ lưu nhật ký Audit Log kèm chữ ký số của thành viên Hội đồng.
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      variant="danger"
                      onClick={() => transitionStatus("REJECTED")}
                    >
                      <X className="size-4" />
                      ✕ Từ chối & trả lại
                    </Button>
                    <Button
                      variant="success"
                      onClick={() => transitionStatus("APPROVED")}
                    >
                      <Check className="size-4" />
                      ✓ Phê duyệt
                    </Button>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
