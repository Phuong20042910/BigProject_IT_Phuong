"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
} from "lucide-react";
import { PROBLEMS } from "@/lib/mock/problems";
import { SUBMISSIONS } from "@/lib/mock/judge";
import { useLiveSession } from "@/components/live/live-session";
import type { LiveProblem } from "@/lib/api/live-api";
import { type Difficulty, DIFFICULTY_LABEL, type Problem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, StatCard } from "@/components/ui/card";
import { PageHeader, Progress, Table } from "@/components/ui/misc";

type DifficultyFilter = "ALL" | Difficulty;
type CatalogTab = "ALL" | "UNSOLVED" | "SOLVED" | "SAVED";

export function ProblemsCatalog() {
  const { session, api } = useLiveSession();
  const [liveProblems, setLiveProblems] = useState<Problem[] | null>(null);
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("ALL");
  const [activeTab, setActiveTab] = useState<CatalogTab>("ALL");
  const [selectedTag, setSelectedTag] = useState<string>("ALL");
  const [savedIds, setSavedIds] = useState<string[]>(["P001", "P003"]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!session) return;
    let active = true;
    api<LiveProblem[]>("/problems")
      .then((items) => {
        if (!active || !Array.isArray(items) || items.length === 0) return;
        const mapped: Problem[] = items.map((p, idx) => ({
          id: p.id,
          slug: p.slug || `problem-${idx + 1}`,
          title: p.title,
          difficulty: (p.difficulty === "EASY" || p.difficulty === "MEDIUM" || p.difficulty === "HARD"
            ? p.difficulty
            : "MEDIUM") as Difficulty,
          tags: ["Backend Live"],
          acceptanceRate: 65,
          timeLimitMs: p.timeLimitMs ?? 1000,
          memoryLimitMb: p.memoryLimitMb ?? 256,
          scoringType: p.scoringType || "ACM",
          visibility: (p.visibility === "PUBLIC" ? "PUBLIC" : "TENANT_ONLY") as Problem["visibility"],
          status: (p.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT") as Problem["status"],
          author: session.user.fullName,
          statement: p.statement ?? "",
          inputSpec: p.inputDescription ?? "",
          outputSpec: p.outputDescription ?? "",
          constraints: p.constraints ?? "",
          samples: (p.testCases ?? [])
            .filter((t) => t.visibility === "SAMPLE")
            .map((t) => ({ input: t.input, output: t.output })),
          hiddenTestCount: (p.testCases ?? []).filter((t) => t.visibility === "HIDDEN").length,
        }));
        setLiveProblems(mapped);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [session, api]);

  const problemList = liveProblems ?? PROBLEMS;

  const stats = useMemo(() => {
    const total = problemList.length;
    const solved = problemList.filter((p) => p.myStatus === "AC").length;
    const acSubs = SUBMISSIONS.filter((s) => s.verdict === "AC").length;
    const subRate = SUBMISSIONS.length > 0 ? ((acSubs / SUBMISSIONS.length) * 100).toFixed(1).replace(".", ",") : "76,4";
    return { total, solved, acSubs, subRate };
  }, [problemList]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of problemList) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [problemList]);

  const filteredProblems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problemList.filter((p) => {
      if (difficulty !== "ALL" && p.difficulty !== difficulty) return false;
      if (selectedTag !== "ALL" && !p.tags.includes(selectedTag)) return false;

      if (activeTab === "SOLVED" && p.myStatus !== "AC") return false;
      if (activeTab === "UNSOLVED" && p.myStatus === "AC") return false;
      if (activeTab === "SAVED" && !savedIds.includes(p.id)) return false;

      if (q) {
        const hitId = p.id.toLowerCase().includes(q);
        const hitTitle = p.title.toLowerCase().includes(q);
        const hitSlug = p.slug.toLowerCase().includes(q);
        const hitTag = p.tags.some((t) => t.toLowerCase().includes(q));
        if (!hitId && !hitTitle && !hitSlug && !hitTag) return false;
      }

      return true;
    });
  }, [query, difficulty, activeTab, selectedTag, savedIds]);

  const dailyChallenge = useMemo(
    () => PROBLEMS.find((p) => p.myStatus !== "AC") ?? PROBLEMS[0],
    [],
  );

  const hasActiveFilter =
    query.trim() !== "" || difficulty !== "ALL" || activeTab !== "ALL" || selectedTag !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setDifficulty("ALL");
    setActiveTab("ALL");
    setSelectedTag("ALL");
    setPage(1);
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const roadmapItems = [
    { index: "01", title: "Mảng & chuỗi", done: 8, total: 8 },
    { index: "02", title: "Hash table", done: 4, total: 6 },
    { index: "03", title: "Stack & Queue", done: 0, total: 6 },
  ];

  return (
    <div className="space-y-6">
      {/* Editorial Hero Header — matches Figma Screen 1 */}
      <PageHeader
        eyebrow="LUYỆN TẬP MỖI NGÀY"
        title="Mỗi bài giải, một bước tiến."
        description="Rèn tư duy thuật toán. Chạy code an toàn. Tiến bộ cùng AI."
        actions={
          <Link
            href={`/problems/${dailyChallenge?.id ?? "P001"}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-fg shadow-xs transition-colors hover:bg-[#0a7459]"
          >
            Tiếp tục luyện tập
            <ArrowRight className="size-4" />
          </Link>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Bài đã giải"
          value={`${stats.solved} / ${stats.total}`}
          hint="+6 bài trong tuần này"
          tone="success"
        />
        <StatCard
          label="Tỷ lệ chấp nhận"
          value={`${stats.subRate}%`}
          hint="Tăng 4,2% so với tuần trước"
          tone="success"
        />
        <StatCard
          label="Chuỗi luyện tập"
          value="07 ngày"
          hint="Giữ nhịp, bạn đang làm rất tốt!"
          tone="success"
        />
        <StatCard
          label="Điểm tích lũy"
          value="1.280"
          hint="Top 12% học viên"
          tone="default"
        />
      </div>

      {/* Main 2-column Grid: Problems Table (Left) + Daily Challenge & Roadmap (Right) */}
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
        {/* Left Problems Card */}
        <Card className="overflow-hidden">
          {/* Underline Tabs */}
          <div className="flex items-center gap-5 border-b border-line px-5">
            {(
              [
                { id: "ALL", label: "Tất cả bài tập" },
                { id: "UNSOLVED", label: "Chưa giải" },
                { id: "SOLVED", label: "Đã giải" },
                { id: "SAVED", label: `Đã lưu (${savedIds.length})` },
              ] as { id: CatalogTab; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  className={cn(
                    "relative cursor-pointer py-3.5 text-sm transition-colors",
                    active ? "font-semibold text-primary" : "font-medium text-muted hover:text-fg",
                  )}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search & Dropdown Filters */}
          <div className="space-y-2.5 px-5 pt-4 pb-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tên hoặc mã bài tập..."
                  className="input pl-10"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyFilter)}
                    aria-label="Lọc độ khó"
                    className="h-10 cursor-pointer appearance-none rounded-xl border border-line bg-card pr-8 pl-3.5 text-xs font-medium text-fg outline-none transition-colors hover:border-line-strong focus:border-primary"
                  >
                    <option value="ALL">Độ khó</option>
                    <option value="EASY">{DIFFICULTY_LABEL.EASY}</option>
                    <option value="MEDIUM">{DIFFICULTY_LABEL.MEDIUM}</option>
                    <option value="HARD">{DIFFICULTY_LABEL.HARD}</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
                </div>

                <div className="relative">
                  <select
                    value={selectedTag}
                    onChange={(e) => setSelectedTag(e.target.value)}
                    aria-label="Lọc chủ đề"
                    className="h-10 cursor-pointer appearance-none rounded-xl border border-line bg-card pr-8 pl-3.5 text-xs font-medium text-fg outline-none transition-colors hover:border-line-strong focus:border-primary"
                  >
                    <option value="ALL">Chủ đề</option>
                    {tagCounts.map(([tag, count]) => (
                      <option key={tag} value={tag}>
                        {tag} ({count})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
                </div>

                {hasActiveFilter && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    <RotateCcw className="size-3.5" />
                    Xóa
                  </Button>
                )}
              </div>
            </div>

            <div className="text-xs text-muted">
              <strong className="font-semibold text-fg">{filteredProblems.length} bài tập</strong> · Phù hợp với mọi trình độ
            </div>
          </div>

          {/* Clean Problem Table */}
          <Table>
            <thead>
              <tr>
                <th className="w-10" />
                <th>Tên bài tập</th>
                <th className="w-28">Độ khó</th>
                <th>Chủ đề</th>
                <th className="w-24 text-right">Tỷ lệ AC</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {filteredProblems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="mx-auto max-w-sm space-y-2">
                      <div className="text-sm font-medium text-fg">Không tìm thấy bài tập phù hợp</div>
                      <p className="text-xs text-muted">
                        Hãy thử từ khóa khác hoặc đặt lại bộ lọc độ khó và chủ đề.
                      </p>
                      <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-2">
                        <RotateCcw className="size-3.5" />
                        Đặt lại bộ lọc
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProblems.map((p, idx) => {
                  const isSolved = p.myStatus === "AC";
                  const isSaved = savedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      className={cn(
                        "group transition-colors hover:bg-primary/5",
                        idx === 0 && "bg-primary/[0.04]",
                      )}
                    >
                      <td className="pr-0">
                        {isSolved ? (
                          <Check className="size-4 stroke-[2.5] text-primary" />
                        ) : (
                          <span className="block size-4" />
                        )}
                      </td>
                      <td>
                        <Link
                          href={`/problems/${p.id}`}
                          className="font-medium text-fg transition-colors group-hover:text-primary"
                        >
                          <span className="mr-1.5 font-mono text-xs text-subtle">{p.id}.</span>
                          {p.title}
                        </Link>
                      </td>
                      <td>
                        <DifficultyBadge difficulty={p.difficulty} />
                      </td>
                      <td className="text-xs text-muted">
                        {p.tags.slice(0, 2).join(" · ")}
                      </td>
                      <td className="text-right font-mono text-xs tabular-nums text-muted">
                        {p.acceptanceRate.toFixed(1).replace(".", ",")}%
                      </td>
                      <td className="pl-0 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSave(p.id)}
                          aria-label="Lưu bài tập"
                          className={cn(
                            "cursor-pointer rounded-md p-1 transition-colors",
                            isSaved ? "text-primary" : "text-subtle opacity-0 group-hover:opacity-100 hover:text-fg",
                          )}
                        >
                          <Bookmark className={cn("size-3.5", isSaved && "fill-current")} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-xs text-muted">
            <span>
              Hiển thị 1–{filteredProblems.length} trong {PROBLEMS.length} bài tập
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-line text-muted hover:bg-surface disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={cn(
                    "flex size-7 cursor-pointer items-center justify-center rounded-lg text-xs font-medium transition-colors",
                    page === n
                      ? "bg-primary text-primary-fg"
                      : "border border-line bg-card text-muted hover:bg-surface",
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(3, p + 1))}
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-line text-muted hover:bg-surface"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </Card>

        {/* Right Column: Daily Challenge (Deep Forest) + Roadmap Card */}
        <div className="space-y-5">
          {/* Deep Forest Daily Challenge Card */}
          <div className="rounded-2xl bg-[#103b30] p-6 text-white shadow-sm">
            <div className="text-[11px] font-semibold tracking-wider text-[#95e2c6] uppercase">
              THỬ THÁCH HÔM NAY
            </div>
            <h2 className="mt-2.5 text-xl leading-snug font-bold tracking-tight">
              Một bài toán nhỏ.
              <br />
              Một ý tưởng lớn.
            </h2>

            <div className="mt-4 text-sm font-medium text-white/90">
              {dailyChallenge?.title ?? "Valid Palindrome"}
            </div>

            <div className="mt-2.5 flex items-center gap-2.5 text-xs">
              <span className="rounded-md bg-white/15 px-2 py-0.5 font-medium text-[#b9f3dd]">
                {dailyChallenge ? DIFFICULTY_LABEL[dailyChallenge.difficulty] : "Dễ"}
              </span>
              <span className="text-white/70">+30 điểm</span>
            </div>

            <Link
              href={`/problems/${dailyChallenge?.id ?? "P001"}`}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#d6f3e8] px-4 text-sm font-semibold text-[#103b30] transition-colors hover:bg-[#c5ecdd]"
            >
              Bắt đầu thử thách
              <ArrowRight className="size-4" />
            </Link>
          </div>

          {/* Learning Roadmap Card */}
          <Card className="p-5">
            <div className="text-base font-bold text-fg">Lộ trình của bạn</div>
            <div className="mt-1 text-xs text-muted">Nền tảng thuật toán</div>

            <div className="mt-3.5">
              <Progress value={12} max={20} tone="primary" className="h-1.5" />
              <div className="mt-2 text-xs font-medium text-primary">12 / 20 bài đã hoàn thành</div>
            </div>

            <div className="mt-4 space-y-3 border-t border-line pt-4">
              {roadmapItems.map((item) => {
                const completed = item.done >= item.total;
                return (
                  <div key={item.index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-subtle">{item.index}</span>
                      <span className="font-medium text-fg">{item.title}</span>
                    </div>
                    <span className={cn("font-mono", completed ? "font-semibold text-primary" : "text-muted")}>
                      {item.done} / {item.total} {completed ? "✓" : ""}
                    </span>
                  </div>
                );
              })}
            </div>

            <Link
              href="/contests"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              Xem lộ trình &amp; kỳ thi
              <ArrowRight className="size-3.5" />
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
