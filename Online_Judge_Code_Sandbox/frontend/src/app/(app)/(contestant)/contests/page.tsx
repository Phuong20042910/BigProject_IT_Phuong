"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarClock,
  Clock,
  Eye,
  Film,
  Medal,
  Plus,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { ContestLifecycleStepper } from "@/components/contest/lifecycle-stepper";
import { Badge, ContestStatusBadge, DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, StatCard } from "@/components/ui/card";
import { Callout, PageHeader } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/context/app-context";
import { phaseAt, useMockContests, useMockNow } from "@/lib/mock/contest-session";
import { PROBLEMS } from "@/lib/mock/problems";
import { formatDurationVi, formatIsoDateTime } from "@/lib/scoring";
import { type Contest, type ScoringType } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

type ContestFilter = "all" | "active" | "upcoming" | "past";

function matchesFilter(contest: Contest, filter: ContestFilter): boolean {
  if (filter === "all") return true;
  if (filter === "active") return contest.status === "RUNNING" || contest.status === "FROZEN";
  if (filter === "upcoming") return contest.status === "SCHEDULED" || contest.status === "DRAFT";
  return (
    contest.status === "ENDED" ||
    contest.status === "SYSTEM_REJUDGE" ||
    contest.status === "FINALIZED"
  );
}

export default function ContestsPage() {
  return <DemoPage />;
}

function DemoPage() {
  return (
    <RoleGuard roles={["CT", "PS", "PR", "TA"]}>
      <ContestsContent />
    </RoleGuard>
  );
}

function ContestsContent() {
  const { role, tenant } = useApp();
  const router = useRouter();
  const now = useMockNow();
  const { contests, update } = useMockContests(tenant.slug);
  const { toast } = useToast();

  const [filter, setFilter] = useState<ContestFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);

  // State biểu mẫu tạo kỳ thi mới
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState(
    "Kỳ thi kiểm tra năng lực thuật toán trên môi trường Docker Sandbox cô lập.",
  );
  const [scoringType, setScoringType] = useState<ScoringType>("ACM_ICPC");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("08:30");
  const [durationMinutes, setDurationMinutes] = useState(150);
  const [freezeMinutes, setFreezeMinutes] = useState(45);
  const [selectedProblemIds, setSelectedProblemIds] = useState<string[]>(["P001", "P004", "P006"]);
  const [proctoring, setProctoring] = useState(true);
  const [codePlayback, setCodePlayback] = useState(false);

  const canCreate = role === "PS" || role === "TA" || role === "ALL";
  const allContests = contests.map((contest) => phaseAt(contest, now))
    .filter((contest) => role !== "CT" || contest.status !== "DRAFT");
  const filtered = allContests.filter((c) => matchesFilter(c, filter));

  const activeCount = allContests.filter((c) => matchesFilter(c, "active")).length;
  const upcomingCount = allContests.filter((c) => matchesFilter(c, "upcoming")).length;
  const pastCount = allContests.filter((c) => matchesFilter(c, "past")).length;

  function toggleProblem(id: string) {
    setSelectedProblemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function reorderProblem(id: string, direction: number) {
    setSelectedProblemIds((current) => {
      const index = current.indexOf(id);
      const other = index + direction;
      if (index < 0 || other < 0 || other >= current.length) return current;
      const next = [...current];
      [next[index], next[other]] = [next[other], next[index]];
      return next;
    });
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      toast({
        title: "Thiếu tên kỳ thi",
        description: "Vui lòng nhập tiêu đề cho kỳ thi trước khi tạo bản nháp.",
        tone: "warning",
      });
      return;
    }
    if (selectedProblemIds.length === 0) {
      toast({
        title: "Chưa chọn bài thi",
        description: "Hãy chọn ít nhất 1 bài tập từ ngân hàng đề cho kỳ thi.",
        tone: "warning",
      });
      return;
    }

    if (!startDate || !startTime || !Number.isFinite(durationMinutes) || durationMinutes < 1 ||
        !Number.isFinite(freezeMinutes) || freezeMinutes < 0 || freezeMinutes >= durationMinutes) {
      toast({ title: "Kiểm tra lịch và thời lượng đóng băng", tone: "warning" });
      return;
    }
    if (scoringType === "IOI" && selectedProblemIds.some((id) => !PROBLEMS.find((problem) => problem.id === id)?.subtasks?.length)) {
      toast({ title: "Chọn các bài có subtask cho kỳ thi IOI", tone: "warning" });
      return;
    }
    const newContest: Contest = {
      id: crypto.randomUUID(),
      title: cleanTitle,
      scoringType,
      status: "DRAFT",
      startsAt: `${startDate}T${startTime}:00+07:00`,
      durationMinutes: durationMinutes,
      freezeMinutes: Math.max(0, Math.min(durationMinutes, freezeMinutes)),
      participants: 0,
      problemIds: selectedProblemIds,
      proctoring,
      codePlayback,
      description:
        description.trim() || "Kỳ thi nháp vừa tạo trong phiên làm việc hiện tại.",
    };

    update(newContest, () => newContest);
    router.push(`/contests/${newContest.id}`);
    setFilter("all");
    setModalOpen(false);
    setTitle("");
    toast({
      title: "Đã khởi tạo kỳ thi nháp (DRAFT)",
      description: `"${newContest.title}" gồm ${newContest.problemIds.length} bài tập theo chuẩn ${
        newContest.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI Subtask"
      }.`,
      tone: "success",
    });
  }


  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản lý & Tổ chức Thi lập trình"
        title="Kỳ thi & Đánh giá Năng lực"
        description="Hỗ trợ đồng thời hai thể thức chuẩn quốc tế ACM-ICPC (tính phạt thời gian + đóng băng bảng xếp hạng) và IOI (chấm điểm từng phần theo Subtask), tích hợp giám sát chống gian lận."
        actions={
          canCreate ? (
            <Button variant="primary" onClick={() => {
              if (!startDate) setStartDate(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(Date.now() + 86_400_000));
              setModalOpen(true);
            }}>
              <Plus className="size-4" />
              ＋ Tạo kỳ thi
            </Button>
          ) : undefined
        }
      />

      {/* Thống kê tổng quan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tổng số kỳ thi"
          value={allContests.length}
          hint="Bao gồm kỳ thi học phần, tuyển dụng & Olympic"
          icon={<Trophy />}
          tone="primary"
        />
        <StatCard
          label="Đang diễn ra / Đóng băng"
          value={activeCount}
          hint="Hàng đợi ưu tiên CAO (Contest Queue)"
          icon={<Snowflake />}
          tone="warning"
        />
        <StatCard
          label="Sắp diễn ra & Bản nháp"
          value={upcomingCount}
          hint="Đề bài được khóa kín cho tới giờ G"
          icon={<CalendarClock />}
          tone="info"
        />
        <StatCard
          label="Tổng lượt thí sinh tham gia"
          value={formatNumber(allContests.reduce((acc, c) => acc + c.participants, 0))}
          hint="Đã chốt điểm & lưu biên bản đối soát"
          icon={<Users />}
          tone="success"
        />
      </div>

      {/* Bộ lọc phân đoạn */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<ContestFilter>
          value={filter}
          onChange={setFilter}
          items={[
            { value: "all", label: `Tất cả (${allContests.length})` },
            { value: "active", label: `Đang diễn ra (${activeCount})` },
            { value: "upcoming", label: `Sắp tới / Nháp (${upcomingCount})` },
            { value: "past", label: `Đã kết thúc (${pastCount})` },
          ]}
        />
        <div className="text-xs text-muted">
          Vòng đời chuẩn 7 bước:{" "}
          <span className="font-mono text-fg">
            DRAFT → SCHEDULED → RUNNING → FROZEN → ENDED → SYSTEM_REJUDGE → FINALIZED
          </span>
        </div>
      </div>

      {/* Lưới thẻ kỳ thi */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="text-sm font-medium">Không có kỳ thi nào khớp bộ lọc hiện tại</div>
          <p className="mt-1 text-xs text-muted">
            Hãy chuyển sang tab &ldquo;Tất cả&rdquo; hoặc tạo một kỳ thi nháp mới.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filtered.map((c) => {
            const detailHref = `/contests/${c.id}`;
            const scoreboardHref = `${detailHref}/scoreboard`;

            return (
              <Card
                key={c.id}
                className={cn(
                  "flex flex-col justify-between transition-colors hover:border-line-strong",
                  c.status === "FROZEN" && "border-warning/35",
                )}
              >
                <CardBody className="flex flex-1 flex-col gap-4 p-5">
                  {/* Dòng badge trạng thái + luật tính điểm */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ContestStatusBadge status={c.status} />
                      <Badge tone={c.scoringType === "ACM_ICPC" ? "primary" : "info"}>
                        {c.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI · Subtask"}
                      </Badge>
                    </div>
                    <span className="font-mono text-xs text-subtle">#{c.id}</span>
                  </div>

                  {/* Tiêu đề & mô tả */}
                  <div>
                    <Link
                      href={detailHref}
                      className="text-lg font-semibold tracking-tight transition-colors hover:text-primary"
                    >
                      {c.title}
                    </Link>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{c.description}</p>
                  </div>

                  {/* Thông số thời gian, thời lượng, số thí sinh */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-line bg-surface p-3 text-xs">
                    <div>
                      <div className="flex items-center gap-1 text-subtle">
                        <CalendarClock className="size-3.5" />
                        Bắt đầu
                      </div>
                      <div className="mt-1 font-mono font-medium text-fg">
                        {formatIsoDateTime(c.startsAt)}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-subtle">
                        <Clock className="size-3.5" />
                        Thời lượng
                      </div>
                      <div className="mt-1 font-medium text-fg">
                        {formatDurationVi(c.durationMinutes)}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-subtle">
                        <Users className="size-3.5" />
                        Thí sinh
                      </div>
                      <div className="mt-1 font-mono font-medium text-fg">
                        {formatNumber(c.participants)} người
                      </div>
                    </div>
                  </div>

                  {/* Các tính năng bật kèm & danh sách mã bài */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral">{c.problemIds.length} bài thi</Badge>
                    {c.proctoring && (
                      <Badge tone="success">
                        <ShieldCheck className="size-3" />
                        Proctoring
                      </Badge>
                    )}
                    {c.codePlayback && (
                      <Badge tone="accent">
                        <Film className="size-3" />
                        Code Playback
                      </Badge>
                    )}
                    {c.freezeMinutes > 0 && (
                      <Badge tone="warning">
                        <Snowflake className="size-3" />
                        Freeze {c.freezeMinutes}p
                      </Badge>
                    )}
                    <span className="ml-auto font-mono text-[11px] text-subtle">
                      Đề: {c.problemIds.join(", ")}
                    </span>
                  </div>

                  {/* Thanh trạng thái vòng đời 7 bước */}
                  <div className="rounded-lg border border-line bg-surface/60 px-3 py-2">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-muted">
                      <span>Tiến trình vòng đời (State Machine)</span>

                    </div>
                    <ContestLifecycleStepper status={c.status} compact />
                  </div>

                  {/* Cụm nút hành động */}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={detailHref}>
                        <Button size="sm" variant="secondary">
                          <Eye className="size-3.5" />
                          Chi tiết kỳ thi
                        </Button>
                      </Link>
                      {c.status !== "DRAFT" && c.status !== "SCHEDULED" && role !== "PS" && <Link href={scoreboardHref}>
                        <Button size="sm" variant="outline">
                          <Medal className="size-3.5" />
                          Bảng xếp hạng
                        </Button>
                      </Link>}
                    </div>

                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal tạo kỳ thi nháp mới */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl animate-fade-in overflow-y-auto rounded-2xl border border-line-strong bg-card shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-card/95 px-5 py-4 backdrop-blur">
              <div>
                <div className="flex items-center gap-2 text-base font-semibold">
                  <Sparkles className="size-4 text-primary" />
                  Khởi tạo kỳ thi mới (Trạng thái DRAFT)
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  Kỳ thi mới luôn bắt đầu ở trạng thái nháp để hội đồng rà soát bộ đề trước khi lên lịch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-fg"
                aria-label="Đóng hộp thoại"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 p-5">
              <div>
                <label className="label" htmlFor="contest-title">
                  Tên kỳ thi *
                </label>
                <input
                  id="contest-title"
                  className="input"
                  placeholder="VD: Thi giữa kỳ Thiết kế Thuật toán — K68"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="label" htmlFor="contest-desc">
                  Mô tả ngắn
                </label>
                <textarea
                  id="contest-desc"
                  rows={2}
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Chọn thể thức chấm điểm */}
              <div>
                <span className="label">Thể thức chấm điểm & xếp hạng</span>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setScoringType("ACM_ICPC")}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      scoringType === "ACM_ICPC"
                        ? "border-primary bg-primary/10"
                        : "border-line bg-surface hover:border-line-strong",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Chuẩn ACM-ICPC</span>
                      <Badge tone="primary">All-or-Nothing</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Đúng 100% test mới được AC. Phạt +20 phút cho mỗi lần nộp sai trước khi AC (trừ CE).
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScoringType("IOI");
                      setSelectedProblemIds((current) => current.filter((id) =>
                        PROBLEMS.some((problem) => problem.id === id && problem.subtasks?.length)));
                    }}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      scoringType === "IOI"
                        ? "border-info bg-info/10"
                        : "border-line bg-surface hover:border-line-strong",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Chuẩn IOI · Subtask</span>
                      <Badge tone="info">Điểm từng phần</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Mỗi bài 100 điểm chia theo Subtask. Điểm chính thức lấy max từng Subtask qua các lần nộp.
                    </p>
                  </button>
                </div>
              </div>

              {/* Thời gian & Freeze */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="contest-date">
                    Ngày & giờ mở đề (UTC+7)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="contest-date"
                      type="date"
                      className="input"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                    <input
                      type="time"
                      aria-label="Giờ mở đề"
                      className="input w-32"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="contest-duration">
                    Thời lượng (phút)
                  </label>
                  <input
                    id="contest-duration"
                    type="number"
                    min={30}
                    max={600}
                    step={15}
                    className="input"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 120)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="contest-freeze">
                    Đóng băng cuối (phút)
                  </label>
                  <input
                    id="contest-freeze"
                    type="number"
                    min={0}
                    max={durationMinutes}
                    step={15}
                    className="input"
                    value={freezeMinutes}
                    onChange={(e) => setFreezeMinutes(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              {/* Chọn bài tập từ ngân hàng PROBLEMS */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="label mb-0">
                    Chọn bộ đề từ ngân hàng ({selectedProblemIds.length} bài đã chọn)
                  </span>
                  <span className="text-[11px] text-subtle">Tự động gán nhãn A, B, C...</span>
                </div>
                <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-line bg-surface p-2.5">
                  {PROBLEMS.filter((p) => p.status === "APPROVED" && (scoringType !== "IOI" || p.subtasks?.length)).map((p) => {
                    const checked = selectedProblemIds.includes(p.id);
                    const letterIndex = selectedProblemIds.indexOf(p.id);
                    return (
                      <label
                        key={p.id}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
                          checked
                            ? "border-primary/40 bg-primary/10"
                            : "border-transparent hover:bg-elevated",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProblem(p.id)}
                            className="size-4 accent-primary"
                          />
                          {checked && (
                            <span className="flex size-5 items-center justify-center rounded bg-primary font-mono text-[11px] font-bold text-white">
                              {String.fromCharCode(65 + letterIndex)}
                            </span>
                          )}
                          <span className="font-mono text-muted">{p.id}</span>
                          <span className="truncate font-medium text-fg">{p.title}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <DifficultyBadge difficulty={p.difficulty} />
                          <Badge tone="neutral">{p.scoringType === "ACM_ICPC" ? "ACM" : "IOI"}</Badge>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {selectedProblemIds.length > 1 && <div aria-label="Thứ tự bài thi" className="flex flex-wrap gap-2">
                {selectedProblemIds.map((id, index) => <div key={id} className="flex items-center gap-1 rounded border border-line px-2">
                  <span>{String.fromCharCode(65 + index)} · {id}</span>
                  <Button size="sm" variant="ghost" disabled={index === 0} aria-label={`Đưa ${id} lên`} onClick={() => reorderProblem(id, -1)}>↑</Button>
                  <Button size="sm" variant="ghost" disabled={index === selectedProblemIds.length - 1} aria-label={`Đưa ${id} xuống`} onClick={() => reorderProblem(id, 1)}>↓</Button>
                </div>)}
              </div>}

              {/* Tùy chọn Giám sát & Code Playback */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-3 hover:border-line-strong">
                  <input
                    type="checkbox"
                    checked={proctoring}
                    onChange={(e) => setProctoring(e.target.checked)}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <div>
                    <div className="text-xs font-semibold">Giám sát chống gian lận (Proctoring)</div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Ghi nhận rời tab, mất tiêu điểm, thoát toàn màn hình và dán nhiều dòng.
                    </p>
                  </div>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-3 hover:border-line-strong">
                  <input
                    type="checkbox"
                    checked={codePlayback}
                    onChange={(e) => setCodePlayback(e.target.checked)}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <div>
                    <div className="text-xs font-semibold">Ghi hình gõ phím (Code Playback)</div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Lưu chuỗi diff mã nguồn theo thời gian giúp nhà tuyển dụng tua lại quá trình tư duy.
                    </p>
                  </div>
                </label>
              </div>

              <Callout tone="info" title="Quy trình xuất bản an toàn">
                Sau khi tạo bản nháp <b>DRAFT</b>, giảng viên/admin kiểm tra trọn vẹn bộ test rồi mới chuyển sang{" "}
                <b>SCHEDULED</b> để mở đăng ký cho thí sinh.
              </Callout>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Hủy bỏ
                </Button>
                <Button type="submit" variant="primary">
                  <Plus className="size-4" />
                  Lưu kỳ thi nháp
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
