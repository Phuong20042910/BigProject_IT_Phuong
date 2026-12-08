"use client";

import { use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Flame,
  Gift,
  ShieldCheck,
  TrendingDown,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatVND } from "@/lib/utils";

export default function FlashDealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { deals, remindedIds, toggleReminder, startHuntFlow, telemetry } = useFlash();

  const deal = deals.find((d) => d.id === id) || deals[0];
  const sold = deal.initialStock - deal.redisStock;
  const soldPct = Math.min(100, Math.round((sold / deal.initialStock) * 100));
  const soldOut = deal.redisStock <= 0;
  const isReminded = remindedIds.includes(deal.id);

  const history = deal.priceHistory30d || [
    deal.originalPrice,
    deal.originalPrice,
    Math.round(deal.originalPrice * 0.96),
    Math.round(deal.originalPrice * 0.93),
    deal.flashPrice,
  ];
  const maxPrice = Math.max(...history);

  const relatedDeals = deals.filter((d) => d.id !== deal.id).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/flash-sale"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-bold text-fg hover:border-line-strong"
        >
          <ArrowLeft className="size-3.5" />
          Quay lại Đấu trường Giờ Vàng
        </Link>

        <button
          onClick={() => toggleReminder(deal.id, deal.title)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition",
            isReminded
              ? "bg-amber-400 text-slate-950 shadow-lg"
              : "border border-line-strong bg-elevated text-fg hover:bg-surface"
          )}
        >
          <Bell className="size-3.5" />
          {isReminded ? "🔔 Đã bật nhắc lịch mở bán SMS" : "Đặt lịch nhắc khung giờ kế tiếp"}
        </button>
      </div>

      {/* Main Product Showcase */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 5 Cols: Large Photo & Guarantees */}
        <div className="space-y-4 lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-elevated shadow-2xl">
            <img
              src={deal.image}
              alt={deal.title}
              className="h-96 w-full object-cover"
            />
            <span className="absolute top-4 left-4 rounded-xl bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-3.5 py-1.5 text-xs font-black text-white shadow-lg">
              ⚡ {deal.badgeText}
            </span>
            <span className="absolute top-4 right-4 rounded-xl bg-amber-400 px-3 py-1.5 font-display text-sm font-black text-slate-950 shadow-lg">
              -{deal.discountPercent}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="rounded-2xl border border-line bg-surface/80 p-3">
              <div className="font-mono font-black text-emerald-400">1.9 ms</div>
              <div className="text-[11px] text-muted">Redis Lua Lock</div>
            </div>
            <div className="rounded-2xl border border-line bg-surface/80 p-3">
              <div className="font-mono font-black text-amber-400">10:00 Phút</div>
              <div className="text-[11px] text-muted">Giữ Giá Độc Quyền</div>
            </div>
            <div className="rounded-2xl border border-line bg-surface/80 p-3">
              <div className="font-mono font-black text-cyan-400">UUID Key</div>
              <div className="text-[11px] text-muted">Chống Trừ Tiền Đôi</div>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Pricing, Stock Bar, 30-day Price Chart & Action */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-line-strong bg-surface/95 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-cyan-400">
                {deal.brand}
              </span>
              <span className="rounded-full bg-violet-500/15 px-3 py-1 text-violet-400">
                {deal.category}
              </span>
              <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-400">
                Giới hạn {deal.maxQuotaPerUser} suất / SĐT
              </span>
            </div>

            <h1 className="font-display text-2xl font-black leading-snug text-fg sm:text-4xl">
              {deal.title}
            </h1>

            <p className="text-sm leading-relaxed text-muted">
              {deal.description ||
                "Sản phẩm chính hãng nguyên seal phân phối trực tiếp trong chiến dịch Mega Flash Sale. Toàn bộ tồn kho được đồng bộ nguyên tử trên Redis Cluster đảm bảo không bao giờ xảy ra hủy đơn do bán lố tồn kho."}
            </p>

            {/* Flash Price Strip */}
            <div className="rounded-2xl bg-gradient-to-r from-[#ff2e55]/20 via-[#ff6b2c]/15 to-[#ffb800]/15 p-5 ring-1 ring-[#ff3b5c]/40">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase text-rose-400">
                    GIÁ SẬP SÀN GIỜ VÀNG FLASHSTAGE
                  </div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-display text-3xl font-black text-[#ff3b5c] sm:text-4xl">
                      {formatVND(deal.flashPrice)}
                    </span>
                    <span className="text-sm text-muted line-through">
                      {formatVND(deal.originalPrice)}
                    </span>
                  </div>
                </div>
                <Link
                  href="/vouchers"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow"
                >
                  <Gift className="size-4" />
                  Áp thêm Voucher -500K / -1M
                </Link>
              </div>

              {/* Animated Stock Bar */}
              <div className="mt-4 space-y-1.5">
                <div className="relative h-6 overflow-hidden rounded-full bg-rose-950/60 ring-1 ring-rose-500/40">
                  <div
                    className="stock-bar-hot h-full rounded-full"
                    style={{ width: `${Math.max(16, soldPct)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-3.5 text-xs font-black text-white">
                    <span>
                      <Flame className="mr-1 inline size-3.5" />
                      Đã cướp {sold}/{deal.initialStock} suất ({soldPct}%)
                    </span>
                    <span className="font-mono">Redis còn: {deal.redisStock}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Technical Specs */}
            <div className="flex flex-wrap gap-2">
              {deal.specs.map((sp) => (
                <span
                  key={sp}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated/60 px-3.5 py-2 text-xs font-semibold text-fg"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  {sp}
                </span>
              ))}
            </div>

            {/* 30-Day Real Price History Chart */}
            <div className="rounded-2xl border border-line bg-elevated/40 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
                  <TrendingDown className="size-4" />
                  Biểu Đồ Lịch Sử Giá 30 Ngày (Cam Kết Giảm Giá Thật 100%)
                </span>
                <span className="font-mono text-[11px] text-muted">
                  Tiết kiệm: {formatVND(deal.originalPrice - deal.flashPrice)}
                </span>
              </div>
              <div className="flex h-24 items-end gap-3 pt-2">
                {history.map((price, idx) => {
                  const isLast = idx === history.length - 1;
                  const hPct = Math.max(22, Math.round((price / maxPrice) * 100));
                  return (
                    <div key={idx} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                      <div
                        className={cn(
                          "w-full rounded-t-lg transition-all",
                          isLast
                            ? "bg-gradient-to-t from-[#ff2e55] to-amber-400 shadow-lg"
                            : "bg-violet-500/35"
                        )}
                        style={{ height: `${hPct}%` }}
                      />
                      <span className="font-mono text-[10px] text-muted">
                        {isLast ? "HÔM NAY" : `T-${(history.length - 1 - idx) * 6}d`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              disabled={soldOut}
              onClick={() =>
                startHuntFlow({
                  itemType: "FLASH_PRODUCT",
                  targetId: deal.id,
                  quantity: 1,
                })
              }
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-black transition",
                soldOut
                  ? "cursor-not-allowed bg-elevated text-subtle"
                  : "btn-shimmer bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] text-white shadow-xl shadow-rose-500/30 hover:scale-[1.01]"
              )}
            >
              <Zap className="size-5 fill-current" />
              {soldOut ? "ĐÃ CHÁY HÀNG TRÊN REDIS" : "SĂN NGAY — KHÓA KHO 2ms & GIỮ GIÁ 10 PHÚT"}
            </button>
          </div>
        </div>
      </div>

      {/* Related Recommendations (Respects Section 5.7 Graceful Degradation!) */}
      {!telemetry.featureDegradationActive && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-black text-fg">
            Gợi Ý Các Siêu Deal Khác Đang Nổ Cùng Khung Giờ
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedDeals.map((item) => (
              <Link
                key={item.id}
                href={`/flash-sale/${item.id}`}
                className="festival-card group rounded-2xl p-3.5 space-y-2.5 block"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-36 w-full rounded-xl object-cover transition group-hover:scale-105"
                />
                <div className="line-clamp-2 font-display text-sm font-bold text-fg group-hover:text-[#ff6b2c]">
                  {item.title}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-black text-[#ff3b5c]">
                    {formatVND(item.flashPrice)}
                  </span>
                  <span className="rounded bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    Còn {item.redisStock}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
