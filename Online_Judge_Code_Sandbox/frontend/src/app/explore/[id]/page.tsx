"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, LockKeyhole } from "lucide-react";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { Difficulty, ProblemDetailData } from "@/lib/types";
import { ProblemMarkdown } from "@/components/problems/problem-markdown";
import { PublicSiteFooter, PublicSiteNav } from "@/components/public/public-site-nav";

const DIFFICULTY: Record<Difficulty, string> = { EASY: "Dễ", MEDIUM: "Trung bình", HARD: "Khó" };

export default function PublicProblemPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [problem, setProblem] = useState<ProblemDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    problemsApi.getById(id).then((item) => {
      if (active) setProblem(item);
    }).catch(() => {
      if (active) setUnavailable(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  return (
    <div className="min-h-screen bg-[#091310] text-[#eef7f3]"><PublicSiteNav />
      <main>
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <Link href="/#practice" className="inline-flex items-center gap-2 text-xs font-medium text-white/55 transition hover:text-teal-200"><ArrowLeft className="size-3.5" /> Trở về danh sách bài</Link>

        {loading ? (
          <div className="mt-7 h-[420px] animate-pulse rounded-3xl border border-white/[0.08] bg-white/[0.025]" />
        ) : unavailable || !problem ? (
          <section className="mt-7 rounded-3xl border border-white/10 bg-[#101d19] px-6 py-16 text-center">
            <BookOpen className="mx-auto size-8 text-white/35" />
            <h1 className="mt-4 text-xl font-bold">Không tìm thấy đề công khai</h1>
            <p className="mt-2 text-sm text-white/50">Đề có thể chưa được xuất bản hoặc không còn khả dụng.</p>
            <Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-teal-200">Về trang chủ <ArrowRight className="size-4" /></Link>
          </section>
        ) : (
          <>
            <section className="relative mt-7 overflow-hidden rounded-3xl border border-teal-200/15 bg-gradient-to-br from-[#123d32] via-[#102a24] to-[#17233a] p-6 sm:p-9">
              <div className="pointer-events-none absolute -top-28 right-0 size-72 rounded-full bg-teal-400/15 blur-[90px]" />
              <div className="relative flex flex-wrap items-start justify-between gap-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.13em] text-teal-200 uppercase"><span>ĐỀ CÔNG KHAI</span><span className="text-white/25">/</span><span>{DIFFICULTY[problem.difficulty]}</span></div>
                  <h1 className="mt-4 max-w-3xl text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{problem.title}</h1>
                  <div className="mt-4 flex flex-wrap gap-2">{problem.tags.map((tag) => <span key={tag} className="rounded-lg border border-white/10 bg-black/10 px-2.5 py-1 text-xs text-white/65">{tag}</span>)}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/10 px-3.5 py-2.5 text-right">
                  <div className="text-[10px] tracking-wider text-white/40 uppercase">Giới hạn</div>
                  <div className="mt-1 font-mono text-xs text-white/80">{problem.timeLimitMs} ms · {problem.memoryLimitMb} MB</div>
                </div>
              </div>
            </section>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_280px]">
              <article className="space-y-5 rounded-3xl border border-white/[0.09] bg-[#101b18] p-5 sm:p-8">
                <section>
                  <h2 className="mb-4 text-xs font-semibold tracking-[0.12em] text-teal-200 uppercase">Đề bài</h2>
                  <ProblemMarkdown text={problem.statement} className="space-y-4 text-sm leading-7 text-white/75" />
                </section>
                <div className="grid gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
                  <section><h2 className="mb-2 text-xs font-semibold text-white/80">Dữ liệu vào</h2><ProblemMarkdown text={problem.inputSpec} className="text-sm leading-6 text-white/55" /></section>
                  <section><h2 className="mb-2 text-xs font-semibold text-white/80">Dữ liệu ra</h2><ProblemMarkdown text={problem.outputSpec} className="text-sm leading-6 text-white/55" /></section>
                </div>
                <section className="border-t border-white/[0.08] pt-5">
                  <h2 className="mb-2 text-xs font-semibold text-white/80">Ràng buộc</h2>
                  <ProblemMarkdown text={problem.constraints} className="text-sm leading-6 text-white/55" />
                </section>
                {problem.samples.map((sample, index) => (
                  <section key={`${index}-${sample.input}`} className="border-t border-white/[0.08] pt-5">
                    <h2 className="mb-3 text-xs font-semibold text-white/80">Ví dụ {index + 1}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><div className="mb-1.5 text-[10px] font-semibold tracking-wider text-white/40 uppercase">Input</div><pre className="min-h-12 overflow-x-auto rounded-xl border border-white/[0.07] bg-black/20 p-3 font-mono text-xs leading-5 text-white/75">{sample.input}</pre></div>
                      <div><div className="mb-1.5 text-[10px] font-semibold tracking-wider text-white/40 uppercase">Output</div><pre className="min-h-12 overflow-x-auto rounded-xl border border-white/[0.07] bg-black/20 p-3 font-mono text-xs leading-5 text-white/75">{sample.output}</pre></div>
                    </div>
                    {sample.explanation && <p className="mt-2 text-xs leading-5 text-white/50">Giải thích: {sample.explanation}</p>}
                  </section>
                ))}
              </article>

              <aside className="h-fit rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#13241f] to-[#111b20] p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-teal-300/10 text-teal-200"><LockKeyhole className="size-5" /></div>
                <h2 className="mt-4 text-base font-semibold">Sẵn sàng thử sức?</h2>
                <p className="mt-2 text-xs leading-5 text-white/55">Đăng nhập để mở trình soạn thảo, gửi lời giải và xem kết quả chấm.</p>
                <ul className="mt-4 space-y-2 text-xs text-white/55">
                  <li className="flex items-center gap-2"><Check className="size-3.5 text-teal-300" /> Chọn ngôn ngữ lập trình</li>
                  <li className="flex items-center gap-2"><Check className="size-3.5 text-teal-300" /> Chấm trên test công khai và test ẩn</li>
                </ul>
                <Link href="/login" className="mt-5 flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 text-xs font-bold text-[#062119] transition hover:brightness-110">Đăng nhập để luyện tập <ArrowRight className="size-3.5" /></Link>
                <Link href="/" className="mt-3 block text-center text-xs text-white/45 transition hover:text-white/70">Khám phá codespace</Link>
              </aside>
            </div>
          </>
        )}
      </div>
      </main><PublicSiteFooter />
    </div>
  );
}
