"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Code2, Menu } from "lucide-react";
import { useApp } from "@/context/app-context";
import { ROLE_META } from "@/lib/nav";

const links = [
  { href: "/explore", label: "Bài tập" },
  { href: "/features", label: "Tính năng" },
  { href: "/how-it-works", label: "Cách hoạt động" },
];

function AccountEntry({ compact = false }: { compact?: boolean }) {
  const { isLoading, isAuthenticated, userName, role } = useApp();

  if (isLoading) {
    return <span className="inline-flex h-10 items-center rounded-xl border border-white/10 px-4 text-xs text-white/45" aria-label="Đang kiểm tra phiên đăng nhập">Đang kiểm tra phiên…</span>;
  }

  if (!isAuthenticated) {
    return <Link href="/login" className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-sm font-semibold text-white transition hover:border-teal-300/40 hover:bg-white/[0.08]">Đăng nhập <ArrowRight className="size-4 text-teal-300" /></Link>;
  }

  return (
    <Link href="/overview" className={`inline-flex min-h-10 items-center gap-2.5 rounded-xl border border-teal-200/15 bg-teal-200/[0.06] px-2.5 py-1.5 transition hover:border-teal-200/30 hover:bg-teal-200/[0.1] ${compact ? "" : "sm:px-3"}`}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-300 to-emerald-500 text-xs font-bold text-[#062119]">{userName.trim().charAt(0).toLocaleUpperCase() || "U"}</span>
      <span className="min-w-0 text-left"><span className="block max-w-36 truncate text-xs font-semibold text-white">{userName || "Tài khoản"}</span><span className="block text-[10px] text-teal-100/60">{ROLE_META[role].short} · Vào portal</span></span>
      {!compact && <ArrowUpRight className="size-3.5 shrink-0 text-teal-200" />}
    </Link>
  );
}

export function PublicSiteNav() {
  return (
    <header className="relative z-20 border-b border-white/[0.08] bg-[#091310]/85 backdrop-blur-xl">
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8" aria-label="Điều hướng chính">
        <Link href="/" className="flex items-center gap-2.5" aria-label="codespace - Trang chủ">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-300 to-emerald-500 text-[#062119] shadow-lg shadow-teal-500/20"><Code2 className="size-5 stroke-[2.4]" /></span>
          <span className="text-lg font-bold tracking-tight text-white">codespace</span>
          <span className="hidden rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white/45 sm:inline">ONLINE JUDGE</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm text-white/60 md:flex">
          {links.map(({ href, label }) => <Link key={href} href={href} className="transition hover:text-white">{label}</Link>)}
        </div>
        <div className="flex items-center gap-2">
          <details className="relative md:hidden">
            <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl border border-white/10 text-white/70 hover:bg-white/[0.06]" aria-label="Mở menu"><Menu className="size-4" /></summary>
            <div className="absolute top-12 right-0 z-30 w-52 rounded-2xl border border-white/10 bg-[#11201b] p-2 shadow-2xl">
              {links.map(({ href, label }) => <Link key={href} href={href} className="block rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/[0.06] hover:text-white">{label}</Link>)}
            </div>
          </details>
          <AccountEntry />
        </div>
      </nav>
    </header>
  );
}

export function PublicSiteFooter() {
  return (
    <footer className="border-t border-white/[0.08]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold text-white/75"><Code2 className="size-4 text-teal-300" /> codespace</Link>
        <span>Nền tảng luyện lập trình & chấm code trực tuyến</span>
        <AccountEntry compact />
      </div>
    </footer>
  );
}
