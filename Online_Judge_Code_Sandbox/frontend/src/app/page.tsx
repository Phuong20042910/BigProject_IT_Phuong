import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  Layers3,
  LockKeyhole,
  Sparkles,
  Trophy,
} from "lucide-react";
import { PublicProblemShowcase } from "@/components/public/public-problem-showcase";
import { PublicSiteFooter, PublicSiteNav } from "@/components/public/public-site-nav";

const features = [
  {
    icon: BookOpen,
    title: "Không gian luyện tập",
    text: "Khám phá bài tập theo chủ đề, độ khó và tổ chức của bạn.",
    tint: "from-cyan-400/20 to-teal-400/5 text-cyan-300",
  },
  {
    icon: Cpu,
    title: "Chấm bài trong sandbox",
    text: "Biên dịch và chạy lời giải trong môi trường Docker cách ly.",
    tint: "from-emerald-400/20 to-teal-400/5 text-emerald-300",
  },
  {
    icon: Trophy,
    title: "Kỳ thi & bảng xếp hạng",
    text: "Theo dõi bài nộp, kết quả và tiến độ trong các kỳ thi.",
    tint: "from-violet-400/20 to-indigo-400/5 text-violet-300",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#091310] text-[#eef7f3] selection:bg-teal-300/25">
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-56 left-[8%] size-[34rem] rounded-full bg-teal-500/10 blur-[120px]" />
        <div className="absolute top-56 -right-48 size-[36rem] rounded-full bg-blue-500/10 blur-[140px]" />
      </div>

      <PublicSiteNav />

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-32 lg:pt-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/[0.07] px-3.5 py-1.5 text-xs font-medium text-teal-200">
            <Sparkles className="size-3.5" /> Nền tảng lập trình cho học tập và thi đấu
          </div>
          <h1 className="max-w-3xl text-4xl leading-[1.1] font-bold tracking-[-0.045em] sm:text-5xl lg:text-[64px]">
            Viết code.
            <br />
            <span className="bg-gradient-to-r from-teal-200 via-emerald-300 to-sky-300 bg-clip-text text-transparent">Vượt thử thách.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#a4b9b1] sm:text-lg sm:leading-8">
            Luyện tập thuật toán, tham gia kỳ thi và nhận kết quả chấm tự động trong một không gian được thiết kế cho lập trình viên.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/login" className="group inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 px-5 text-sm font-bold text-[#062119] shadow-lg shadow-teal-500/20 transition hover:-translate-y-0.5 hover:shadow-teal-400/30">
              Bắt đầu ngay <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href="/features" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/12 px-5 text-sm font-semibold text-white/75 transition hover:bg-white/[0.05]">
              Khám phá nền tảng <ArrowRight className="size-4" />
            </a>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/50">
            {["Bài tập & kỳ thi", "Chấm tự động", "Phân quyền theo tổ chức"].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-teal-300" />{item}</span>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[560px] lg:ml-auto">
          <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-teal-400/15 via-cyan-500/10 to-violet-500/15 blur-2xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101d19]/95 shadow-[0_28px_100px_rgba(0,0,0,0.4)] backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-rose-400/80" /><span className="size-2.5 rounded-full bg-amber-300/80" /><span className="size-2.5 rounded-full bg-emerald-300/80" /></div>
              <span className="font-mono text-[11px] text-white/40">solution.cpp</span>
              <span className="rounded-md border border-white/10 px-2 py-1 font-mono text-[10px] text-white/55">C++20</span>
            </div>
            <div className="grid min-h-[246px] grid-cols-[42px_1fr] py-5 font-mono text-[12px] leading-[1.9] sm:text-[13px]">
              <div className="select-none border-r border-white/[0.06] pr-3 text-right text-white/20">{[1,2,3,4,5,6,7,8,9].map((n) => <div key={n}>{n}</div>)}</div>
              <div className="pl-5 text-[#d2e4dc]">
                <div><span className="text-violet-300">#include</span> <span className="text-amber-200">&lt;iostream&gt;</span></div>
                <div><span className="text-violet-300">using namespace</span> std;</div>
                <div>&nbsp;</div>
                <div><span className="text-sky-300">int</span> <span className="text-amber-200">main</span>() {'{'}</div>
                <div className="pl-5">long long a, b;</div>
                <div className="pl-5">cin <span className="text-teal-300">&gt;&gt;</span> a <span className="text-teal-300">&gt;&gt;</span> b;</div>
                <div className="pl-5">cout <span className="text-teal-300">&lt;&lt;</span> a + b <span className="text-teal-300">&lt;&lt;</span> <span className="text-amber-200">'\n'</span>;</div>
                <div className="pl-5"><span className="text-violet-300">return</span> <span className="text-orange-300">0</span>;</div>
                <div>{'}'}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-white/[0.025] px-5 py-4">
              <div className="flex items-center gap-2 text-xs text-white/55"><LockKeyhole className="size-3.5 text-teal-300" /> Chạy trong Docker Sandbox</div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-xs font-semibold text-emerald-200"><Check className="size-3.5" /> Accepted</span>
            </div>
          </div>
          <div className="absolute -right-3 -bottom-5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#15251f] px-4 py-3 shadow-xl sm:-right-6">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-400/25 to-sky-400/15 text-violet-200"><Layers3 className="size-4" /></span>
            <div><div className="text-xs font-semibold">Tập trung vào lời giải</div><div className="mt-0.5 text-[11px] text-white/45">Nền tảng lo phần chấm bài</div></div>
          </div>
        </div>
      </section>

      <PublicProblemShowcase />

      <section id="features" className="relative z-10 border-y border-white/[0.07] bg-white/[0.018]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold tracking-[0.16em] text-teal-300 uppercase">Một không gian, nhiều hoạt động</div>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Mọi thứ cần cho hành trình lập trình</h2>
            <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">Từ luyện tập cá nhân đến vận hành kỳ thi, codespace kết nối các công cụ trong cùng một nền tảng.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, text, tint }) => (
              <article key={title} className="group rounded-2xl border border-white/[0.09] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-200/25 hover:shadow-[0_18px_50px_rgba(13,148,120,0.08)]">
                <div className={`flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tint}`}><Icon className="size-5" /></div>
                <h3 className="mt-5 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-teal-200/80">Tìm hiểu thêm <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" /></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:py-24">
        <div>
          <div className="text-xs font-semibold tracking-[0.16em] text-sky-300 uppercase">Bắt đầu thật đơn giản</div>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Từ đăng nhập đến lời giải đầu tiên</h2>
          <p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">Đăng nhập bằng tài khoản của bạn để vào đúng không gian tổ chức và vai trò được cấp.</p>
          <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-teal-200 hover:text-teal-100">Vào codespace <ArrowRight className="size-4" /></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Chọn bài", "Tìm bài tập hoặc kỳ thi phù hợp."],
            ["02", "Viết lời giải", "Sử dụng trình soạn thảo và ngôn ngữ được hỗ trợ."],
            ["03", "Nhận kết quả", "Xem trạng thái chấm và cải thiện lời giải."],
          ].map(([number, title, text]) => (
            <div key={number} className="rounded-2xl border border-white/[0.09] bg-[#101b18] p-5">
              <div className="font-mono text-xs text-teal-300">/{number}</div>
              <div className="mt-7 text-sm font-semibold">{title}</div>
              <p className="mt-2 text-xs leading-5 text-white/50">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 border-y border-white/[0.07] bg-gradient-to-br from-[#0d1915] via-[#0b1714] to-[#111b25]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl"><div className="text-xs font-semibold tracking-[0.16em] text-violet-200 uppercase">Dành cho cộng đồng lập trình</div><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Mỗi vai trò, một hành trình riêng</h2><p className="mt-4 text-sm leading-6 text-white/55 sm:text-base">Khách có thể tìm hiểu và xem đề công khai. Khi đăng nhập, portal mở các công cụ tương ứng với quyền tài khoản.</p></div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              ["01", "Người học", "Luyện tập theo chủ đề, gửi lời giải và theo dõi kết quả chấm."],
              ["02", "Người ra đề", "Soạn nội dung, quản lý test case, kiểm tra lời giải chuẩn và gửi đề qua Hội đồng."],
              ["03", "Hội đồng", "Rà soát chất lượng đề, kiểm tra benchmark và quyết định duyệt hoặc yêu cầu chỉnh sửa."],
            ].map(([number, title, text]) => <article key={number} className="rounded-2xl border border-white/[0.09] bg-white/[0.025] p-6"><div className="font-mono text-xs text-teal-300">/ {number}</div><h3 className="mt-5 text-base font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-white/55">{text}</p></article>)}
          </div>
          <div className="mt-12 flex flex-col gap-5 border-t border-white/[0.08] pt-8 md:flex-row md:items-center md:justify-between">
            <div><h3 className="text-sm font-semibold">Ngôn ngữ lập trình</h3><p className="mt-1 text-xs text-white/45">Tùy từng bài, hệ thống có thể hỗ trợ các ngôn ngữ sau.</p></div>
            <div className="flex flex-wrap gap-2">{["C++20", "Python 3.11", "Java 17", "Go 1.22", "Node.js 20"].map((language) => <span key={language} className="rounded-lg border border-white/10 bg-white/[0.035] px-3 py-2 font-mono text-[11px] text-white/65">{language}</span>)}</div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-teal-200/15 bg-gradient-to-r from-teal-300/[0.1] via-emerald-300/[0.06] to-sky-300/[0.08] p-7 sm:p-10 md:flex-row md:items-center">
          <div><div className="text-xs font-semibold tracking-[0.14em] text-teal-200 uppercase">Bắt đầu tại codespace</div><h2 className="mt-2 text-2xl font-bold sm:text-3xl">Sẵn sàng giải bài đầu tiên?</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/55">Duyệt đề công khai ngay hoặc đăng nhập để tham gia luyện tập và kỳ thi.</p></div>
          <div className="flex shrink-0 flex-wrap gap-3"><Link href="/explore" className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/[0.05]">Xem bài tập</Link><Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 px-4 py-3 text-sm font-bold text-[#062119] transition hover:brightness-110">Đăng nhập <ArrowRight className="size-4" /></Link></div>
        </div>
      </section>

      <PublicSiteFooter />
    </main>
  );
}
