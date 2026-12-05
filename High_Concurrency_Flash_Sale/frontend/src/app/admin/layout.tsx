"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Flame,
  Scale,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  {
    href: "/admin",
    label: "War Room & Kiến Trúc Live",
    icon: Activity,
  },
  {
    href: "/admin/stress-test",
    label: "Benchmark k6 (20.000 VU)",
    icon: Flame,
  },
  {
    href: "/admin/campaigns",
    label: "Mở Bán · Anti-Bot · Cầu Chì DB",
    icon: ShieldAlert,
  },
  {
    href: "/admin/reconciliation",
    label: "Đối Soát 3 Bên & Auto-Refund",
    icon: Scale,
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Sub-navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-400/30 bg-gradient-to-r from-[#101935] via-[#1a113d] to-[#260e38] p-4 sm:px-6 text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600 text-slate-950 shadow-lg">
            <Terminal className="size-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              SRE & EVENT ADMIN MISSION CONTROL
            </div>
            <h1 className="font-display text-lg font-black sm:text-xl">
              Trung Tâm Điều Hành Hệ Thống Chịu Tải Cao (Đề Tài 05)
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {ADMIN_TABS.map((t) => {
            const Icon = t.icon;
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                  active
                    ? "bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] text-white shadow-lg"
                    : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
                )}
              >
                <Icon className="size-4" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </div>

      {children}
    </div>
  );
}
