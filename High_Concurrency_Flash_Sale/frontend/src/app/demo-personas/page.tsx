"use client";

import { demoOnly } from "@/lib/backend-api";
import { notFound } from "next/navigation";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Phone,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { DEMO_USERS } from "@/data/mock-data";
import { cn } from "@/lib/utils";

export default function LoginAndEkycPage() {
  if (!demoOnly) notFound();
  return <DemoPage />;
}

function DemoPage() {
  const router = useRouter();
  const { currentUser, switchUserPersona, verifyPhoneAndEkyc } = useFlash();

  const [phoneInput, setPhoneInput] = useState("0988686888");
  const [otpInput, setOtpInput] = useState("686868");
  const [otpSent, setOtpSent] = useState(false);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-gradient-to-r from-[#1f0a3d] via-[#3c0e45] to-[#121f42] p-6 sm:p-10 text-white shadow-2xl">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur-md">
              <Fingerprint className="size-4" />
              ĐỊNH DANH NGƯỜI MUA CHỐNG PHE VÉ · MỤC 5.2 PURCHASE QUOTA
            </span>
            <h1 className="font-display text-3xl font-black sm:text-4xl">
              Trung Tâm Tài Khoản, Xác Thực SĐT OTP & Đổi Vai Trò Demo
            </h1>
            <p className="text-sm text-white/85 leading-relaxed">
              Để ngăn chặn một cá nhân tạo hàng nghìn tài khoản ảo gom vé Concert, hệ thống bắt buộc
              liên kết <strong>Số điện thoại chính chủ + eKYC</strong> trước khi cấp quyền gọi{" "}
              <code>stock_decrement.lua</code> trên Redis.
            </p>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <img
              src="/images/hero-ticket-illustration.jpg"
              alt="VIP Identity"
              className="animate-float h-44 w-full max-w-xs rounded-2xl object-cover shadow-2xl ring-2 ring-white/30"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 7 Columns: Quick Role / Persona Switcher */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-xl font-black text-fg">
            1. Chọn Nhanh Tài Khoản / Vai Trò Để Trải Nghiệm Toàn Hệ Thống
          </h2>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {DEMO_USERS.map((u) => {
              const active = currentUser.id === u.id;
              return (
                <button
                  key={u.id}
                  onClick={() => switchUserPersona(u.id)}
                  className={cn(
                    "festival-card flex flex-col justify-between rounded-2xl p-5 text-left transition-all",
                    active &&
                      "border-[#ff3b5c] bg-gradient-to-br from-[#ff3b5c]/15 via-violet-500/10 to-transparent ring-2 ring-[#ff3b5c]/60"
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-black",
                          u.phoneVerified
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-amber-500/20 text-amber-400"
                        )}
                      >
                        {u.memberTier}
                      </span>
                      {active && (
                        <span className="rounded-full bg-[#ff3b5c] px-2 py-0.5 text-[10px] font-black text-white">
                          ĐANG DÙNG
                        </span>
                      )}
                    </div>

                    <div className="font-display text-base font-black text-fg">
                      {u.fullName}
                    </div>
                    <div className="font-mono text-xs text-muted">{u.email}</div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                    <span className="text-muted">SĐT: {u.phone}</span>
                    <span className="font-mono font-bold text-cyan-400">
                      Trust: {u.trustScore}/100
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Role Navigation Shortcuts */}
          <div className="flex flex-wrap gap-3 rounded-2xl border border-line bg-surface/80 p-4">
            <button
              onClick={() => router.push("/events/anh-trai-say-hi-encore")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-4 py-2.5 text-xs font-black text-white"
            >
              <Zap className="size-4" />
              Đi Săn Vé Concert Ngay
            </button>
            <button
              onClick={() => router.push("/gate-scanner")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-300"
            >
              <ScanLine className="size-4" />
              Mở Máy Quét Vé Cổng Sân Vận Động
            </button>
            <button
              onClick={() => router.push("/admin/campaigns/new")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-4 py-2.5 text-xs font-bold text-violet-300"
            >
              <Sparkles className="size-4" />
              Mở Trình Tạo Chiến Dịch (Admin)
            </button>
          </div>
        </div>

        {/* Right 5 Columns: Live OTP & eKYC Verification Box */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-line-strong bg-surface/95 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
                  <UserCheck className="size-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-black text-fg">
                    2. Hồ Sơ Định Danh eKYC Hiện Tại
                  </h3>
                  <p className="text-xs text-muted">{currentUser.fullName}</p>
                </div>
              </div>
              <span className="font-mono text-sm font-black text-emerald-400">
                {currentUser.trustScore}/100
              </span>
            </div>

            {currentUser.phoneVerified ? (
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4 space-y-2.5">
                <div className="flex items-center gap-2 font-display text-sm font-black text-emerald-300">
                  <BadgeCheck className="size-5 text-emerald-400" />
                  Đã Xác Thực SĐT Chính Chủ & CCCD Gắn Chip
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Định danh Redis Key:{" "}
                  <code className="text-amber-300">
                    quota:{currentUser.id}:{currentUser.phone}
                  </code>
                  . Tài khoản đủ điều kiện tham gia mọi phiên mở bán tải cao!
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                  <div className="rounded-lg bg-black/25 p-2 text-emerald-300">
                    ✓ Phone OTP: VERIFIED
                  </div>
                  <div className="rounded-lg bg-black/25 p-2 text-cyan-300">
                    ✓ Anti-Bot Score: SAFE
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-400/45 bg-amber-500/15 p-4 space-y-2">
                <div className="flex items-center gap-2 font-display text-sm font-black text-amber-300">
                  <AlertTriangle className="size-5 text-amber-400" />
                  Tài Khoản Chưa Xác Thực Số Điện Thoại!
                </div>
                <p className="text-xs text-muted">
                  Nếu bạn bấm mua vé ngay lúc này, cổng Anti-Scalping sẽ chặn với mã{" "}
                  <code>HTTP 401 PHONE_EKYC_REQUIRED</code>. Hãy xác thực OTP ngay bên dưới!
                </p>
              </div>
            )}

            {/* OTP Verification Interactive Form */}
            <div className="space-y-3 border-t border-line pt-4">
              <label className="block text-xs font-bold text-fg">
                Số điện thoại liên kết hạn mức mua (Quota)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                  <input
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Nhập SĐT 10 số..."
                    className="w-full rounded-xl border border-line bg-elevated/70 py-2.5 pr-3 pl-9 font-mono text-xs text-fg outline-none focus:border-[#ff3b5c]"
                  />
                </div>
                <button
                  onClick={() => setOtpSent(true)}
                  className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25"
                >
                  {otpSent ? "Đã gửi SMS" : "Gửi mã OTP"}
                </button>
              </div>

              <label className="block text-xs font-bold text-fg">
                Mã xác thực OTP 6 chữ số (Mặc định demo: 686868)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="w-full rounded-xl border border-line bg-elevated/70 py-2.5 pr-3 pl-9 font-mono text-sm tracking-[0.35em] font-bold text-amber-300 outline-none focus:border-[#ff3b5c]"
                />
              </div>

              <button
                onClick={() => verifyPhoneAndEkyc(phoneInput)}
                className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 py-3.5 font-display text-sm font-black text-slate-950 shadow-xl"
              >
                <ShieldCheck className="size-5" />
                Xác Thực OTP & Kích Hoạt Quyền Săn Vé VIP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
