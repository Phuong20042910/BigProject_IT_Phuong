"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, RefreshCw } from "lucide-react";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { Difficulty, ProblemListItem } from "@/lib/types";

const DIFFICULTY: Record<Difficulty, { label: string; className: string }> = {
  EASY: { label: "Dễ", className: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200" },
  MEDIUM: { label: "Trung bình", className: "border-amber-300/20 bg-amber-300/10 text-amber-100" },
  HARD: { label: "Khó", className: "border-rose-300/20 bg-rose-300/10 text-rose-200" },
};

export function PublicProblemShowcase() {
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    problemsApi.list().then((items) => {
      if (active) setProblems(items.slice(0, 6));
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <section id="practice" className="relative z-10 border-y border-white/[0.07] bg-[#0d1915]/80">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold tracking-[0.16em] text-teal-300 uppercase">Ngân hàng bài tập</div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Xem thử những bài đang mở</h2>
            <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">Các đề công khai đã xuất bản được lấy trực tiếp từ hệ thống. Đăng nhập để mở bài và gửi lời giải.</p>
          </div>
          <Link href="/explore" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-200 transition hover:text-teal-100">Xem toàn bộ bài tập <ArrowRight className="size-4" /></Link>
        </div>

        {error ? (
          <div className="mt-9 rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-10 text-center">
            <BookOpen className="mx-auto size-6 text-white/35" />
            <p className="mt-3 text-sm font-medium text-white/75">Chưa thể tải danh sách bài tập</p>
            <p className="mt-1 text-xs text-white/45">Bạn vẫn có thể tìm hiểu nền tảng hoặc đăng nhập để tiếp tục.</p>
          </div>
        ) : loading ? (
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải bài tập">
            {[0, 1, 2].map((item) => <div key={item} className="h-40 animate-pulse rounded-2xl border border-white/[0.07] bg-white/[0.025]" />)}
          </div>
        ) : problems.length === 0 ? (
          <div className="mt-9 rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-10 text-center">
            <BookOpen className="mx-auto size-6 text-white/35" />
            <p className="mt-3 text-sm font-medium text-white/75">Chưa có bài tập công khai</p>
            <p className="mt-1 text-xs text-white/45">Các bài được Hội đồng duyệt và xuất bản sẽ xuất hiện tại đây.</p>
          </div>
        ) : (
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map((problem, index) => {
              const difficulty = DIFFICULTY[problem.difficulty];
              return (
                <article key={problem.id} className="group relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-200/25 hover:shadow-[0_18px_50px_rgba(13,148,120,0.08)]">
                  <div className="absolute top-0 right-0 size-28 rounded-full bg-gradient-to-bl from-teal-300/[0.07] to-transparent blur-2xl" aria-hidden="true" />
                  <div className="relative flex items-start justify-between gap-3">
                    <span className="font-mono text-[11px] text-white/35">BÀI {String(index + 1).padStart(2, "0")}</span>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${difficulty.className}`}>{difficulty.label}</span>
                  </div>
                  <h3 className="relative mt-5 line-clamp-2 min-h-12 text-base font-semibold leading-6 text-white/90">{problem.title}</h3>
                  <div className="relative mt-4 flex min-h-6 flex-wrap gap-1.5">
                    {problem.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-white/55">{tag}</span>)}
                    {problem.tags.length === 0 && <span className="text-[11px] text-white/35">{problem.scoringType === "IOI" ? "Chấm điểm theo Subtask" : "Chấm kiểu ACM-ICPC"}</span>}
                  </div>
                  <div className="relative mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs">
                    <span className="truncate pr-3 text-white/40">{problem.author?.fullName ?? "codespace"}</span>
                    <Link href={`/explore/${problem.id}`} className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-teal-200/80 transition group-hover:text-teal-100">Xem đề <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && problems.length > 0 && (
          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-white/35"><RefreshCw className="size-3" /> Nội dung được cập nhật từ ngân hàng bài tập công khai</div>
        )}
      </div>
    </section>
  );
}
