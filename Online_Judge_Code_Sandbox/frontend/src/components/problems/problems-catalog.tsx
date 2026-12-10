"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, RotateCcw, Search } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { Difficulty, ProblemListItem } from "@/lib/types";
import { DIFFICULTY_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DifficultyBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader, Table } from "@/components/ui/misc";

type DifficultyFilter = "ALL" | Difficulty;

export function ProblemsCatalog() {
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("ALL");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const loadProblems = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12000);
    setLoading(true);
    setError(null);
    try {
      setProblems(await problemsApi.list(undefined, undefined, controller.signal));
    } catch (cause) {
      if (controller.signal.aborted) {
        if (timedOut && requestRef.current === controller) {
          setError("Máy chủ phản hồi chậm. Bạn có thể thử tải lại sau ít phút.");
        }
      } else if (requestRef.current === controller) {
        setError(cause instanceof ApiError ? cause.message : "Không thể kết nối tới máy chủ bài tập.");
      }
    } finally {
      window.clearTimeout(timeout);
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadProblems();
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [loadProblems]);

  const tags = useMemo(
    () => Array.from(new Set(problems.flatMap((problem) => problem.tags))).sort((a, b) => a.localeCompare(b)),
    [problems],
  );

  const filteredProblems = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return problems.filter((problem) => {
      if (difficulty !== "ALL" && problem.difficulty !== difficulty) return false;
      if (selectedTag !== "ALL" && !problem.tags.includes(selectedTag)) return false;
      if (!term) return true;
      return (
        problem.slug.toLocaleLowerCase().includes(term) ||
        problem.title.toLocaleLowerCase().includes(term) ||
        problem.tags.some((tag) => tag.toLocaleLowerCase().includes(term))
      );
    });
  }, [problems, query, difficulty, selectedTag]);

  const resetFilters = () => {
    setQuery("");
    setDifficulty("ALL");
    setSelectedTag("ALL");
  };

  const hasActiveFilter = Boolean(query.trim()) || difficulty !== "ALL" || selectedTag !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="LUYỆN TẬP MỖI NGÀY"
        title="Mỗi bài giải, một bước tiến."
        description="Khám phá các bài tập hiện có và chọn một bài để bắt đầu luyện tập."
      />

      <Card className="overflow-hidden">
        <div className="space-y-3 border-b border-line px-5 py-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm tên, slug hoặc chủ đề..."
                className="input input-search"
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <select
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value as DifficultyFilter)}
                  aria-label="Lọc độ khó"
                  className="h-10 cursor-pointer appearance-none rounded-xl border border-line bg-card pr-8 pl-3.5 text-xs font-medium text-fg outline-none hover:border-line-strong focus:border-primary"
                >
                  <option value="ALL">Tất cả độ khó</option>
                  <option value="EASY">{DIFFICULTY_LABEL.EASY}</option>
                  <option value="MEDIUM">{DIFFICULTY_LABEL.MEDIUM}</option>
                  <option value="HARD">{DIFFICULTY_LABEL.HARD}</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
              </div>
              <div className="relative">
                <select
                  value={selectedTag}
                  onChange={(event) => setSelectedTag(event.target.value)}
                  aria-label="Lọc chủ đề"
                  className="h-10 max-w-44 cursor-pointer appearance-none rounded-xl border border-line bg-card pr-8 pl-3.5 text-xs font-medium text-fg outline-none hover:border-line-strong focus:border-primary"
                >
                  <option value="ALL">Tất cả chủ đề</option>
                  {tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
              </div>
              {hasActiveFilter && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw className="size-3.5" /> Xóa lọc
                </Button>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>
              <strong className="font-semibold text-fg">{loading ? "…" : filteredProblems.length} bài tập</strong>
              {problems.length > 0 && !loading ? ` / ${problems.length} bài khả dụng` : ""}
            </span>
            <Button variant="ghost" size="sm" onClick={() => void loadProblems()} disabled={loading}>
              Tải lại
            </Button>
          </div>
        </div>

        {error ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-danger">Không tải được danh sách bài tập</p>
            <p className="mt-2 text-xs text-muted">{error}. Hãy kiểm tra backend và cấu hình API URL.</p>
            <Button className="mt-4" variant="secondary" size="sm" onClick={() => void loadProblems()}>
              Thử lại
            </Button>
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Tên bài tập</th>
                <th className="w-28">Độ khó</th>
                <th>Chủ đề</th>
                <th className="w-32">Cách tính điểm</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {!loading && filteredProblems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <BookOpen className="mx-auto size-6 text-subtle" />
                    <p className="mt-3 text-sm font-medium text-fg">
                      {problems.length === 0 ? "Database chưa có bài tập đã xuất bản" : "Không tìm thấy bài tập phù hợp"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {problems.length === 0
                        ? "Hãy tạo và xuất bản bài tập trong hệ thống, sau đó tải lại trang."
                        : "Thử từ khóa hoặc bộ lọc khác."}
                    </p>
                    {hasActiveFilter && <Button className="mt-3" variant="secondary" size="sm" onClick={resetFilters}>Xóa bộ lọc</Button>}
                  </td>
                </tr>
              ) : loading ? (
                <tr><td colSpan={5} className="py-12 text-center text-sm text-muted">Đang tải danh sách bài tập…</td></tr>
              ) : (
                filteredProblems.map((problem) => (
                  <tr key={problem.id} className="group">
                    <td>
                      <Link href={`/problems/${problem.id}`} className="font-medium text-fg hover:text-primary">
                        <span className="mr-2 font-mono text-xs text-subtle">{problem.slug}</span>
                        {problem.title}
                      </Link>
                      <div className="mt-1 text-[11px] text-subtle">Tác giả: {problem.author?.fullName ?? "Chưa cập nhật"}</div>
                    </td>
                    <td><DifficultyBadge difficulty={problem.difficulty} /></td>
                    <td className="text-xs text-muted">{problem.tags.length ? problem.tags.join(" · ") : "—"}</td>
                    <td className="text-xs text-muted">{problem.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI"}</td>
                    <td className="text-right">
                      <Link href={`/problems/${problem.id}`} aria-label={`Mở bài ${problem.title}`} className={cn("inline-flex items-center text-muted hover:text-primary")}>
                        <ArrowRight className="size-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
