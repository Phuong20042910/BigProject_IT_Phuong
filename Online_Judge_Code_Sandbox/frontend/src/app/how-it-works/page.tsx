import Link from "next/link";
import { ArrowRight, CircleUserRound, Code2, FileCheck2, Search, Send, ShieldCheck } from "lucide-react";
import { PublicSiteFooter, PublicSiteNav } from "@/components/public/public-site-nav";

const steps = [
  { icon: Search, label: "01 · KHÁM PHÁ", title: "Tìm bài phù hợp", text: "Khách vãng lai có thể xem danh sách đề công khai, độ khó, chủ đề và nội dung mẫu." },
  { icon: CircleUserRound, label: "02 · ĐĂNG NHẬP", title: "Vào đúng không gian", text: "Đăng nhập bằng tài khoản của bạn. Hệ thống xác định tổ chức và vai trò đã được cấp." },
  { icon: Code2, label: "03 · GIẢI BÀI", title: "Viết và gửi lời giải", text: "Chọn ngôn ngữ, soạn mã nguồn và gửi lời giải để hệ thống biên dịch, chạy kiểm tra." },
  { icon: FileCheck2, label: "04 · NHẬN KẾT QUẢ", title: "Xem kết quả chấm", text: "Theo dõi verdict và thời gian chạy, sau đó điều chỉnh thuật toán để cải thiện lời giải." },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#091310] text-[#eef7f3]"><PublicSiteNav />
      <main>
        <section className="relative isolate overflow-hidden border-b border-white/[0.07] bg-gradient-to-br from-[#123d32] via-[#102a24] to-[#17233a]"><div className="pointer-events-none absolute -top-40 right-10 -z-10 size-96 rounded-full bg-sky-400/15 blur-[100px]" /><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24"><div className="text-xs font-semibold tracking-[0.16em] text-teal-200 uppercase">CÁCH HOẠT ĐỘNG</div><h1 className="mt-4 max-w-3xl text-4xl leading-tight font-bold tracking-tight sm:text-6xl">Từ bài toán đến kết quả chấm</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">Bắt đầu với phần nội dung công khai, sau đó đăng nhập khi bạn muốn gửi lời giải hoặc tham gia hoạt động cần tài khoản.</p></div></section>
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="grid gap-4 md:grid-cols-2">{steps.map(({ icon: Icon, label, title, text }, index) => <article key={label} className="relative rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#14231e] to-[#101a18] p-6 sm:p-7"><div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-300/20 to-sky-300/10 text-teal-200"><Icon className="size-5" /></span><span className="text-[10px] font-semibold tracking-[0.15em] text-teal-200">{label}</span></div><h2 className="mt-5 text-xl font-semibold">{title}</h2><p className="mt-2 max-w-lg text-sm leading-6 text-white/55">{text}</p>{index < steps.length - 1 && <div aria-hidden="true" className="absolute -bottom-3 left-11 z-10 hidden h-6 w-px bg-gradient-to-b from-teal-300/40 to-transparent md:block" />}</article>)}</div>
          <div className="mt-10 grid gap-4 lg:grid-cols-2"><div className="rounded-2xl border border-white/[0.09] bg-[#101b18] p-6"><div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-teal-300" /> An toàn khi chấm bài</div><p className="mt-3 text-sm leading-6 text-white/55">Mã nguồn được thực thi trong Docker Sandbox cách ly, không truy cập mạng. Bộ test ẩn chỉ được dùng để chấm, không hiển thị cho khách.</p></div><div className="rounded-2xl border border-white/[0.09] bg-[#101b18] p-6"><div className="flex items-center gap-2 text-sm font-semibold"><Send className="size-4 text-sky-300" /> Không cần tài khoản để xem</div><p className="mt-3 text-sm leading-6 text-white/55">Khách vãng lai xem được nội dung bài đã xuất bản công khai. Đăng nhập để truy cập trình soạn thảo, gửi bài và các khu vực theo vai trò.</p></div></div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200/15 bg-gradient-to-r from-teal-300/[0.08] to-sky-300/[0.04] p-6"><div><h2 className="text-lg font-semibold">Sẵn sàng bắt đầu?</h2><p className="mt-1 text-sm text-white/55">Bạn có thể xem đề công khai ngay hoặc đăng nhập vào codespace.</p></div><div className="flex gap-3"><Link href="/explore" className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/[0.05]">Duyệt bài tập</Link><Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 px-4 py-2.5 text-xs font-bold text-[#062119]">Đăng nhập <ArrowRight className="size-3.5" /></Link></div></div>
        </section>
      </main>
      <PublicSiteFooter />
    </div>
  );
}
