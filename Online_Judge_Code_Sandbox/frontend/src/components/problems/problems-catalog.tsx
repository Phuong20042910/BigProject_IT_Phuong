"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Circle,
  CircleDot,
  Flame,
  History,
  Lock,
  Medal,
  RotateCcw,
  Search,
  ShieldAlert,
  Tag,
  Terminal,
  Trophy,
  Users,
} from "lucide-react";
import { PROBLEMS } from "@/lib/mock/problems";
import { SUBMISSIONS } from "@/lib/mock/judge";
import { type Difficulty, DIFFICULTY_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, DifficultyBadge, VerdictBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui/card";
import { Callout, PageHeader, Progress, Table } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";

type DifficultyFilter = "ALL" | Difficulty;
type StatusFilter = "ALL" | "AC" | "TRIED" | "UNSOLVED";

export function ProblemsCatalog() {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedTag, setSelectedTag] = useState<string>("ALL");

  // Thống kê tổng quan từ PROBLEMS & SUBMISSIONS
  const stats = useMemo(() => {
    const total = PROBLEMS.length;
    const solved = PROBLEMS.filter((p) => p.myStatus === "AC").length;
    const tried = PROBLEMS.filter((p) => p.myStatus && p.myStatus !== "AC").length;

    const byDiff = (d: Difficulty) => {
      const all = PROBLEMS.filter((p) => p.difficulty === d);
      const ac = all.filter((p) => p.myStatus === "AC");
      return { ac: ac.length, total: all.length };
    };

    const easy = byDiff("EASY");
    const medium = byDiff("MEDIUM");
    const hard = byDiff("HARD");

    const acSubs = SUBMISSIONS.filter((s) => s.verdict === "AC").length;
    const subRate = SUBMISSIONS.length > 0 ? Math.round((acSubs / SUBMISSIONS.length) * 100) : 0;

    return { total, solved, tried, easy, medium, hard, acSubs, subRate };
  }, []);

  // Đếm chủ đề (Topic tag cloud)
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of PROBLEMS) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);

  // Lọc danh sách bài tập phía client
  const filteredProblems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROBLEMS.filter((p) => {
      if (difficulty !== "ALL" && p.difficulty !== difficulty) return false;
      if (selectedTag !== "ALL" && !p.tags.includes(selectedTag)) return false;

      if (statusFilter === "AC" && p.myStatus !== "AC") return false;
      if (statusFilter === "TRIED" && (!p.myStatus || p.myStatus === "AC")) return false;
      if (statusFilter === "UNSOLVED" && Boolean(p.myStatus)) return false;

      if (q) {
        const hitId = p.id.toLowerCase().includes(q);
        const hitTitle = p.title.toLowerCase().includes(q);
        const hitSlug = p.slug.toLowerCase().includes(q);
        const hitTag = p.tags.some((t) => t.toLowerCase().includes(q));
        if (!hitId && !hitTitle && !hitSlug && !hitTag) return false;
      }

      return true;
    });
  }, [query, difficulty, statusFilter, selectedTag]);

  const hasActiveFilter =
    query.trim() !== "" || difficulty !== "ALL" || statusFilter !== "ALL" || selectedTag !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setDifficulty("ALL");
    setStatusFilter("ALL");
    setSelectedTag("ALL");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Học tập & Thi đấu"
        title="Ngân hàng bài tập"
        description="Rèn luyện tư duy thuật toán trong Docker Sandbox cách ly, chấm tự động theo chuẩn ACM-ICPC và IOI Subtask."
        actions={
          <>
            <Link
              href="/submissions"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:border-line-strong"
            >
              <History className="size-4 text-muted" />
              Lịch sử nộp bài
            </Link>
            <Link
              href="/problems/P001"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-fg shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
            >
              <Terminal className="size-4" />
              Mở IDE giải bài P001
            </Link>
          </>
        }
      />

      {/* Top summary StatCards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tiến độ giải bài (AC)"
          value={`${stats.solved} / ${stats.total} bài`}
          hint={`Đang thử sức thêm ${stats.tried} bài chưa AC`}
          icon={<CheckCircle2 />}
          tone="success"
        />
        <StatCard
          label="Theo độ khó (Dễ / TB / Khó)"
          value={
            <span className="flex items-baseline gap-2 text-lg">
              <span className="text-success">
                Dễ {stats.easy.ac}/{stats.easy.total}
              </span>
              <span className="text-subtle">·</span>
              <span className="text-warning">
                TB {stats.medium.ac}/{stats.medium.total}
              </span>
              <span className="text-subtle">·</span>
              <span className="text-danger">
                Khó {stats.hard.ac}/{stats.hard.total}
              </span>
            </span>
          }
          hint="Phân tầng chuẩn kỳ thi ICPC & Olympic"
          icon={<BookOpen />}
          tone="primary"
        />
        <StatCard
          label="Hiệu suất nộp bài"
          value={`${stats.subRate}% AC`}
          hint={`${stats.acSubs} lần Accepted / ${SUBMISSIONS.length} lượt nộp gần đây`}
          icon={<Trophy />}
          tone="info"
        />
        <StatCard
          label="Chuỗi ngày luyện tập"
          value="6 ngày"
          hint="Duy trì liên tiếp · Hôm nay đã nộp 5 lượt"
          icon={<Flame />}
          tone="warning"
        />
      </div>

      {/* Main content + Right sidebar */}
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_330px]">
        <Card className="overflow-hidden">
          {/* Filter bar */}
          <div className="space-y-3 border-b border-line bg-surface/60 p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo mã bài (P001), tên bài tập hoặc chủ đề..."
                  className="input pl-9"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  aria-label="Lọc theo chủ đề"
                  className="h-9 cursor-pointer rounded-lg border border-line bg-surface px-3 text-xs font-medium text-fg outline-none focus:border-primary"
                >
                  <option value="ALL" className="bg-card">
                    Tất cả chủ đề ({PROBLEMS.length})
                  </option>
                  {tagCounts.map(([tag, count]) => (
                    <option key={tag} value={tag} className="bg-card">
                      {tag} ({count})
                    </option>
                  ))}
                </select>

                {hasActiveFilter && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <RotateCcw className="size-3.5" />
                    Xóa lọc
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">Độ khó:</span>
                <Segmented<DifficultyFilter>
                  size="sm"
                  value={difficulty}
                  onChange={setDifficulty}
                  items={[
                    { value: "ALL", label: "Tất cả" },
                    { value: "EASY", label: DIFFICULTY_LABEL.EASY },
                    { value: "MEDIUM", label: DIFFICULTY_LABEL.MEDIUM },
                    { value: "HARD", label: DIFFICULTY_LABEL.HARD },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">Trạng thái:</span>
                <Segmented<StatusFilter>
                  size="sm"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  items={[
                    { value: "ALL", label: "Tất cả" },
                    { value: "AC", label: "Đã AC" },
                    { value: "TRIED", label: "Đang thử" },
                    { value: "UNSOLVED", label: "Chưa làm" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Problem Table */}
          <Table>
            <thead>
              <tr>
                <th className="w-28">Trạng thái</th>
                <th className="w-20">Mã</th>
                <th>Bài tập &amp; Chủ đề</th>
                <th className="w-32">Độ khó</th>
                <th className="w-40">Tỷ lệ AC</th>
                <th className="w-24 text-right">Thể thức</th>
              </tr>
            </thead>
            <tbody>
              {filteredProblems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="mx-auto max-w-sm space-y-2">
                      <div className="text-sm font-medium text-fg">Không tìm thấy bài tập phù hợp</div>
                      <p className="text-xs text-muted">
                        Hãy thử từ khóa khác hoặc đặt lại bộ lọc độ khó, chủ đề và trạng thái giải bài.
                      </p>
                      <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-2">
                        <RotateCcw className="size-3.5" />
                        Đặt lại bộ lọc
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProblems.map((p) => {
                  const progressTone =
                    p.acceptanceRate >= 55 ? "success" : p.acceptanceRate >= 35 ? "primary" : "warning";

                  return (
                    <tr key={p.id} className="group transition-colors hover:bg-elevated/50">
                      <td>
                        {p.myStatus === "AC" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                            <CheckCircle2 className="size-4 shrink-0" />
                            <span>Đã AC</span>
                          </span>
                        ) : p.myStatus === "TRIED" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                            <CircleDot className="size-4 shrink-0" />
                            <span>Đã thử</span>
                          </span>
                        ) : p.myStatus ? (
                          <VerdictBadge verdict={p.myStatus} />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
                            <Circle className="size-3.5 shrink-0" />
                            <span>Chưa làm</span>
                          </span>
                        )}
                      </td>

                      <td className="font-mono text-xs font-semibold text-muted">
                        <Link href={`/problems/${p.id}`} className="hover:text-primary">
                          {p.id}
                        </Link>
                      </td>

                      <td>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/problems/${p.id}`}
                            className="font-medium text-fg transition-colors group-hover:text-primary"
                          >
                            {p.title}
                          </Link>
                          {p.visibility === "CONTEST_ONLY" && (
                            <Badge tone="warning" className="text-[10px]">
                              <Lock className="size-2.5" />
                              Trong kỳ thi
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {p.tags.map((t) => {
                            const active = selectedTag === t;
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setSelectedTag(active ? "ALL" : t)}
                                className={cn(
                                  "rounded-md border px-1.5 py-0.5 text-[11px] transition-colors",
                                  active
                                    ? "border-primary/40 bg-primary/15 text-primary"
                                    : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                                )}
                              >
                                {t}
                              </button>
                            );
                          })}
                          <span className="ml-1 font-mono text-[11px] text-subtle">
                            {p.timeLimitMs / 1000}s · {p.memoryLimitMb}MB
                          </span>
                        </div>
                      </td>

                      <td>
                        <DifficultyBadge difficulty={p.difficulty} />
                      </td>

                      <td>
                        <div className="flex items-center gap-2.5">
                          <Progress value={p.acceptanceRate} tone={progressTone} className="w-20" />
                          <span className="font-mono text-xs tabular-nums text-muted">{p.acceptanceRate}%</span>
                        </div>
                      </td>

                      <td className="text-right">
                        {p.scoringType === "ACM_ICPC" ? (
                          <Badge tone="info" className="font-mono">
                            ACM
                          </Badge>
                        ) : (
                          <Badge tone="accent" className="font-mono">
                            IOI
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/40 px-4 py-2.5 text-xs text-muted">
            <span>
              Hiển thị <b className="text-fg">{filteredProblems.length}</b> / {PROBLEMS.length} bài tập
            </span>
            <span>Nhấn vào tiêu đề bài để mở IDE soạn thảo &amp; chấm thử ngay</span>
          </div>
        </Card>

        {/* Right Sidebar */}
        <div className="space-y-5">
          {/* Kỳ thi đang diễn ra */}
          <Card className="overflow-hidden border-warning/30 bg-gradient-to-b from-warning/8 via-card to-card">
            <CardHeader
              icon={<Trophy className="text-warning" />}
              title="Kỳ thi đang diễn ra"
              description="Phòng thi trực tuyến có giám sát"
              action={
                <Badge tone="warning" dot className="font-mono">
                  FROZEN
                </Badge>
              }
            />
            <CardBody className="space-y-3.5">
              <div>
                <div className="text-base font-semibold text-fg">ICPC Mock Contest 2026</div>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Kỳ thi thử chuẩn ACM-ICPC toàn trường. Bảng xếp hạng đang đóng băng 60 phút cuối để giữ kịch tính.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-surface/80 p-2.5 text-xs">
                <div>
                  <div className="text-subtle">Thí sinh tham gia</div>
                  <div className="mt-0.5 flex items-center gap-1 font-medium text-fg">
                    <Users className="size-3.5 text-primary" />
                    248 sinh viên
                  </div>
                </div>
                <div>
                  <div className="text-subtle">Giám sát thi</div>
                  <div className="mt-0.5 flex items-center gap-1 font-medium text-warning">
                    <ShieldAlert className="size-3.5" />
                    Proctoring bật
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-muted">Bộ đề:</span>
                {["P001", "P002", "P004"].map((pid, idx) => (
                  <Link
                    key={pid}
                    href={`/problems/${pid}`}
                    className="rounded-md border border-line bg-elevated px-2 py-0.5 font-mono text-xs text-fg hover:border-primary/50 hover:text-primary"
                  >
                    {String.fromCharCode(65 + idx)} · {pid}
                  </Link>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/problems/P001"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-fg transition-colors hover:bg-primary/90"
                >
                  Vào bài P001
                  <ArrowUpRight className="size-3.5" />
                </Link>
                <Link
                  href="/contests/icpc-mock-2026/scoreboard"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-elevated px-3 text-xs font-medium text-fg transition-colors hover:border-line-strong"
                >
                  <Medal className="size-3.5 text-warning" />
                  Bảng xếp hạng
                </Link>
              </div>
            </CardBody>
          </Card>

          {/* Topic Tag Cloud */}
          <Card>
            <CardHeader
              icon={<Tag />}
              title="Chủ đề thuật toán"
              description="Nhấn vào nhãn để lọc nhanh bài tập"
              action={
                selectedTag !== "ALL" ? (
                  <button
                    type="button"
                    onClick={() => setSelectedTag("ALL")}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Bỏ chọn
                  </button>
                ) : null
              }
            />
            <CardBody>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTag("ALL")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                    selectedTag === "ALL"
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                  )}
                >
                  Tất cả
                  <span className="rounded bg-elevated px-1.5 py-0.2 font-mono text-[10px] text-muted">
                    {PROBLEMS.length}
                  </span>
                </button>
                {tagCounts.map(([tag, count]) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(active ? "ALL" : tag)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      <span>{tag}</span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.2 font-mono text-[10px]",
                          active ? "bg-primary/20 text-primary" : "bg-elevated text-subtle",
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Chú thích thể thức chấm */}
          <Callout tone="info" title="Cơ chế chấm ACM vs IOI">
            <b>ACM-ICPC</b> yêu cầu đúng toàn bộ test ẩn và dừng sớm ngay tại test sai đầu tiên.{" "}
            <b>IOI Subtask</b> chấm hết các nhóm ràng buộc để ghi nhận điểm thành phần từng phần.
          </Callout>
        </div>
      </div>
    </div>
  );
}
