"use client";

import { demoOnly } from "@/lib/backend-api";
import { LivePromotions } from "@/features/vouchers/live-promotions";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Gift,
  Sparkles,
  Ticket,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatVND } from "@/lib/utils";

export default function GoldenVouchersPage() {
  return demoOnly ? <DemoPage /> : <LivePromotions title="Voucher" />;
}

function DemoPage() {
  const { goldenVouchers: vouchers, claimedVouchers, claimVoucher, orders, user } = useFlash();
  const pendingOrder = orders.find((o) => o.status === "PENDING_PAYMENT" && o.customerId === user?.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      {/* Festive Multi-Tone Coupon Drop Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-r from-[#ff2e55] via-[#ec4899] to-[#ffb800] p-6 sm:p-10 text-white shadow-2xl">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3.5 py-1 text-xs font-black backdrop-blur-md">
              <Gift className="size-4 text-amber-200" />
              ĐẤU TRƯỜNG CƯỚP MÃ GIẢM GIÁ · REDIS ATOMIC COUPON POOL
            </span>
            <h1 className="font-display text-3xl font-black sm:text-5xl">
              Kho Săn Voucher & Coupon Giờ Vàng — Trợ Giá Tới 1.000.000đ
            </h1>
            <p className="max-w-2xl text-sm text-white/95 sm:text-base">
              Mỗi mã giảm giá giới hạn số lượng trên RAM Redis. Bấm <strong>&ldquo;Cướp Mã Ngay&rdquo;</strong>{" "}
              để lưu vào Ví và áp dụng trực tiếp khi thanh toán vé Concert hoặc siêu phẩm Flash Sale!
            </p>
          </div>

          <div className="rounded-2xl bg-black/30 p-5 backdrop-blur-xl ring-1 ring-white/25 lg:col-span-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Ví Voucher Đã Săn Của Bạn ({claimedVouchers.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {claimedVouchers.map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 font-mono text-xs font-black text-rose-600 shadow"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  {code}
                </span>
              ))}
            </div>
            {pendingOrder ? (
              <Link
                href={`/checkout/${pendingOrder.id}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-300 py-2.5 text-xs font-black text-slate-950 shadow-md"
              >
                Áp vào đơn đang giữ chỗ ({pendingOrder.id})
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <Link
                href="/flash-sale"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/20 py-2.5 text-xs font-bold text-white hover:bg-white/30"
              >
                Đi săn Deal để dùng mã ngay →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Perforated Coupon Cards Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {vouchers.map((vc) => {
          const isClaimed = claimedVouchers.includes(vc.code);
          const usedCount = vc.initialStock - vc.redisStock;
          const pct = Math.min(100, Math.round((usedCount / vc.initialStock) * 100));
          const soldOut = vc.redisStock <= 0;

          return (
            <div
              key={vc.code}
              className="festival-card relative flex overflow-hidden rounded-3xl"
            >
              {/* Left Colorful Stub */}
              <div
                className={cn(
                  "relative flex w-36 shrink-0 flex-col items-center justify-center bg-gradient-to-br p-4 text-center text-white sm:w-44",
                  vc.gradient
                )}
              >
                <Ticket className="size-8 opacity-90" />
                <div className="mt-2 font-mono text-sm font-black tracking-wider bg-black/30 px-2.5 py-1 rounded-lg">
                  {vc.code}
                </div>
                <span className="mt-1.5 text-[10px] font-bold uppercase opacity-90">
                  {vc.appliesTo === "ALL"
                    ? "Toàn Sàn"
                    : vc.appliesTo === "CONCERT_TICKET"
                    ? "Vé Concert"
                    : "Đồ Công Nghệ"}
                </span>

                {/* Perforated Divider Dots */}
                <div className="ticket-notch-right -top-3" />
                <div className="ticket-notch-right -bottom-3" />
              </div>

              {/* Right Details & Stock Bar */}
              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400">
                      <Flame className="size-3.5" />
                      {vc.expiresInLabel}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      Đơn từ {formatVND(vc.minOrderValue)}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-black text-fg">
                    {vc.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">{vc.subtitle}</p>
                </div>

                <div className="space-y-2.5">
                  <div className="relative h-5 overflow-hidden rounded-full bg-rose-950/50 ring-1 ring-rose-500/30">
                    <div
                      className="stock-bar-hot h-full rounded-full"
                      style={{ width: `${Math.max(18, pct)}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white">
                      Đã lưu {usedCount}/{vc.initialStock} · Còn {vc.redisStock} mã trên Redis
                    </span>
                  </div>

                  <button
                    disabled={soldOut && !isClaimed}
                    onClick={() => claimVoucher(vc.code)}
                    className={cn(
                      "flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition",
                      isClaimed
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                        : soldOut
                        ? "cursor-not-allowed bg-elevated text-subtle"
                        : "btn-shimmer bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] text-white shadow-lg"
                    )}
                  >
                    {isClaimed ? (
                      <>
                        <CheckCircle2 className="size-4" />
                        ĐÃ LƯU TRONG VÍ — SẴN SÀNG ÁP DỤNG
                      </>
                    ) : (
                      <>
                        <Zap className="size-4 fill-current" />
                        CƯỚP MÃ NGAY (ATOMIC 1.4ms)
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
