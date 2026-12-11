import Link from "next/link";
import { ArrowRight, BookOpen, Braces, ClipboardCheck, Container, Languages, ShieldCheck, Trophy } from "lucide-react";
import { PublicSiteFooter, PublicSiteNav } from "@/components/public/public-site-nav";

const items = [
  { icon: BookOpen, title: "Bài tập theo chủ đề", text: "Xem các đề công khai đã xuất bản, đọc ràng buộc và thử các ví dụ trước khi đăng nhập." },
  { icon: Braces, title: "Môi trường viết lời giải", text: "Soạn mã nguồn trong trình biên tập và chọn ngôn ngữ phù hợp cho bài toán." },
  { icon: Container, title: "Chấm bài cách ly", text: "Lời giải được biên dịch và thực thi trong Docker Sandbox; kết quả so sánh với bộ test của bài." },
  { icon: Trophy, title: "Kỳ thi và kết quả", text: "Tham gia kỳ thi theo quyền tài khoản, theo dõi bài nộp và bảng xếp hạng." },
  { icon: ClipboardCheck, title: "Quy trình kiểm duyệt đề", text: "Đề được kiểm tra, benchmark và đưa qua bước Hội đồng duyệt trước khi xuất bản." },
  { icon: ShieldCheck, title: "Không gian theo tổ chức", text: "Tài khoản vào đúng tổ chức và các công cụ tương ứng với vai trò được cấp." },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#091310] text-[#eef7f3]"><PublicSiteNav />
      <main>
        <section className="relative isolate overflow-hidden border-b border-white/[0.07] bg-gradient-to-br from-[#123d32] via-[#102a24] to-[#17233a]">
          <div className="pointer-events-none absolute -top-40 right-10 -z-10 size-96 rounded-full bg-teal-400/15 blur-[100px]" />
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24"><div className="text-xs font-semibold tracking-[0.16em] text-teal-200 uppercase">TÍNH NĂNG CODESPACE</div><h1 className="mt-4 max-w-3xl text-4xl leading-tight font-bold tracking-tight sm:text-6xl">Một nền tảng cho cả luyện tập và thi đấu</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">Tìm hiểu các công cụ chính của hệ thống, từ khám phá đề đến chấm tự động và vận hành kỳ thi.</p></div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(({ icon: Icon, title, text }, index) => <article key={title} className="rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#14231e] to-[#101a18] p-6"><div className="flex items-center justify-between"><span className="flex size-11 items-center justify-center rounded-xl bg-teal-300/10 text-teal-200"><Icon className="size-5" /></span><span className="font-mono text-xs text-white/30">0{index + 1}</span></div><h2 className="mt-5 text-base font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-white/55">{text}</p></article>)}</div>
          <div className="mt-12 rounded-3xl border border-white/[0.09] bg-[#101b18] p-6 sm:p-8"><div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-sky-200 uppercase"><Languages className="size-4" /> Ngôn ngữ lập trình</div><h2 className="mt-3 text-2xl font-bold">Chọn công cụ quen thuộc</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">Các ngôn ngữ khả dụng được cấu hình trong hệ thống và có thể khác nhau tùy bài.</p><div className="mt-5 flex flex-wrap gap-2">{["C++", "Python", "Java", "Go", "Node.js"].map((language) => <span key={language} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white/70">{language}</span>)}</div></div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200/15 bg-gradient-to-r from-teal-300/[0.08] to-sky-300/[0.04] p-6"><div><h2 className="text-lg font-semibold">Muốn xem các đề đang mở?</h2><p className="mt-1 text-sm text-white/55">Duyệt danh sách công khai hoặc đăng nhập để bắt đầu luyện tập.</p></div><div className="flex gap-3"><Link href="/explore" className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/[0.05]">Xem bài tập</Link><Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 px-4 py-2.5 text-xs font-bold text-[#062119]">Đăng nhập <ArrowRight className="size-3.5" /></Link></div></div>
        </section>
      </main>
      <PublicSiteFooter />
    </div>
  );
}
