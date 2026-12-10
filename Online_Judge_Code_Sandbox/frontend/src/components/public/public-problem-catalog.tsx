"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { Difficulty, ProblemListItem } from "@/lib/types";

const difficultyOptions: { value: "ALL" | Difficulty; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "EASY", label: "Dễ" },
  { value: "MEDIUM", label: "Trung bình" },
  { value: "HARD", label: "Khó" },
];

const difficultyClass: Record<Difficulty, string> = {
  EASY: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
  MEDIUM: "border-amber-300/20 bg-amber-300/10 text-amber-100",
  HARD: "border-rose-300/20 bg-rose-300/10 text-rose-200",
};

export function PublicProblemCatalog() {
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<"ALL" | Difficulty>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    problemsApi.list().then((items) => {
      if (active) setProblems(items);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return problems.filter((problem) => {
      if (difficulty !== "ALL" && problem.difficulty !== difficulty) return false;
      return !term || problem.title.toLocaleLowerCase().includes(term) || problem.tags.some((tag) => tag.toLocaleLowerCase().includes(term));
    });
  }, [problems, query, difficulty]);

  return (
    <main className="min-h-[65vh] bg-[#091310] text-[#eef7f3]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <div className="text-xs font-semibold tracking-[0.16em] text-teal-300 uppercase">Ngân hàng bài tập công khai</div>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Chọn thử thách tiếp theo</h1>
          <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">Danh sách chỉ gồm bài đã xuất bản công khai. Bạn có thể xem đề và ví dụ trước khi đăng nhập để gửi lời giải.</p>
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.025] p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block sm:w-[min(100%,420px)]">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-white/35" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên bài hoặc chủ đề" className="h-11 w-full rounded-xl border border-white/10 bg-[#0b1512] pr-3 pl-10 text-sm text-white outline-none placeholder:text-white/30 focus:border-teal-300/40" />
          </label>
          <div className="flex flex-wrap gap-2" aria-label="Lọc theo độ khó">
            {difficultyOptions.map((option) => <button key={option.value} type="button" onClick={() => setDifficulty(option.value)} aria-pressed={difficulty === option.value} className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${difficulty === option.value ? "border-teal-300/30 bg-teal-300/10 text-teal-100" : "border-white/10 text-white/50 hover:bg-white/[0.05] hover:text-white/80"}`}>{option.label}</button>)}
          </div>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-44 animate-pulse rounded-2xl border border-white/[0.07] bg-white/[0.025]" />)}</div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-rose-300/15 bg-rose-300/[0.04] px-6 py-12 text-center"><p className="text-sm font-semibold text-rose-100">Không thể tải bài tập lúc này</p><p className="mt-2 text-xs text-white/50">Vui lòng thử tải lại trang sau.</p></div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-14 text-center">
            <BookOpen className="mx-auto size-7 text-white/35" />
            <p className="mt-3 text-sm font-semibold text-white/75">{problems.length ? "Không tìm thấy bài phù hợp" : "Chưa có đề công khai"}</p>
            <p className="mt-1 text-xs text-white/45">{problems.length ? "Hãy đổi từ khóa hoặc độ khó." : "Các đề sẽ xuất hiện tại đây sau khi được duyệt và xuất bản."}</p>
          </div>
        ) : (
          <>
            <p className="mt-5 text-xs text-white/40">Đang hiển thị {filtered.length} / {problems.length} bài</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((problem) => (
                <article key={problem.id} className="group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#14231e] to-[#101a18] p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-200/25 hover:shadow-[0_18px_50px_rgba(13,148,120,0.08)]">
                  <div className="flex items-start justify-between gap-3"><span className="font-mono text-[10px] text-white/35">{problem.scoringType === "IOI" ? "IOI · SUBTASK" : "ACM · ICPC"}</span><span className={`rounded-full border px-2.5 py-1 text-[11px] ${difficultyClass[problem.difficulty]}`}>{difficultyOptions.find(({ value }) => value === problem.difficulty)?.label}</span></div>
                  <h2 className="mt-5 min-h-12 text-base font-semibold leading-6">{problem.title}</h2>
                  <div className="mt-4 flex min-h-6 flex-wrap gap-1.5">{problem.tags.slice(0, 4).map((tag) => <span key={tag} className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-white/55">{tag}</span>)}</div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs"><span className="truncate pr-3 text-white/40">{problem.author?.fullName ?? "codespace"}</span><Link href={`/explore/${problem.id}`} className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-teal-200 transition hover:text-teal-100">Xem đề <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></Link></div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
