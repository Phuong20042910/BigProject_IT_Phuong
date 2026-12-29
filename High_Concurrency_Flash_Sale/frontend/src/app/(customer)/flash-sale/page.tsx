"use client";

import { demoOnly } from "@/lib/backend-api";
import { LivePromotions } from "@/features/vouchers/live-promotions";

import { qaAvailable } from "@/lib/environment";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  Flame,
  RefreshCw,
  ShieldCheck,
  Timer,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { FLASH_TIME_SLOTS } from "@/data/mock-data";
import { FlashSlotId } from "@/lib/types";
import { cn, formatVND } from "@/lib/utils";

export default function FlashSaleArenaPage() {
  return demoOnly ? <DemoPage /> : <LivePromotions title="Ưu đãi" />;
}

function DemoPage() {
  const { deals, startHuntFlow, prewarmRedisStock } = useFlash();
  const [slot, setSlot] = useState<FlashSlotId | "ALL">("ALL");
  const [cat, setCat] = useState<string>("ALL");

  const categories = [
    "ALL",
    "Điện thoại & Tablet",
    "Gaming & Console",
    "Âm thanh Hi-Res",
    "Laptop & Gear",
    "Sneaker Limited",
  ];

  const visibleDeals = deals.filter((d) => {
    if (slot !== "ALL" && d.slotId !== slot) return false;
    if (cat !== "ALL" && d.category !== cat) return false;
    return true;
  });

  const fastestSoldRecords = deals
    .filter((d) => d.soldOutRecordSec)
    .sort((a, b) => (a.soldOutRecordSec || 99) - (b.soldOutRecordSec || 99))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Explosive Coral-Orange-Violet Super Sale Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-[#ff3b5c]/50 on-dark bg-slate-900 p-6 sm:p-10 text-white shadow-2xl">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-black/30 px-3.5 py-1 text-xs font-black backdrop-blur-md">
              <Flame className="size-4 text-warning animate-flame" />
              MEGA FLASH SALE 12.12 · ZERO OVERSELLING ENGINE
            </div>
            <h1 className="font-display text-3xl font-black leading-tight sm:text-5xl">
              Đấu Trường Săn Deal Tốc Độ Mili-Giây — Giảm Sốc Tới 70%
            </h1>
            <p className="max-w-2xl text-sm text-white/90 sm:text-base">
              Mỗi lần bấm <strong>&ldquo;Săn Ngay&rdquo;</strong> kích hoạt trực tiếp{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">
                stock_decrement.lua
              </code>{" "}
              trên Redis và trả về <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">HTTP 202 Accepted</code> chỉ sau 2ms!
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {qaAvailable && <button
                onClick={prewarmRedisStock}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-rose-600 shadow-lg hover:bg-amber-50"
              >
                <RefreshCw className="size-4" />
                Nạp Lại Tồn Kho Redis (Pre-warm Stock)
              </button>}
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 px-3.5 py-2.5 text-xs font-bold backdrop-blur-md">
                <ShieldCheck className="size-4 text-success" />
                Bảo vệ chống lặp đơn bằng Idempotency-Key
              </span>
            </div>
          </div>

          {/* Kỷ lục Bốc Hơi Nhanh Nhất */}
          <div className="rounded-2xl bg-black/35 p-4 backdrop-blur-xl ring-1 ring-white/25 lg:col-span-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-warning">
              <Award className="size-4" />
              Kỷ Lục Cháy Hàng Đợt Trước
            </div>
            {fastestSoldRecords.map((rec, idx) => (
              <div
                key={rec.id}
                className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs"
              >
                <span className="truncate pr-2 font-semibold">
                  #{idx + 1} {rec.title}
                </span>
                <span className="shrink-0 rounded-md bg-amber-400 px-2 py-0.5 font-mono font-black text-slate-950">
                  {rec.soldOutRecordSec}s
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Time Slot Selector + Category Filter */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <button
            onClick={() => setSlot("ALL")}
            className={cn(
              "rounded-2xl border p-3 text-left transition",
              slot === "ALL"
                ? "border-[#ff3b5c] bg-sale text-white shadow-sm"
                : "border-line bg-surface text-fg"
            )}
          >
            <div className="font-display text-base font-black">TẤT CẢ KHUNG GIỜ</div>
            <div className="text-[11px] opacity-85">{deals.length} siêu phẩm</div>
          </button>
          {FLASH_TIME_SLOTS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSlot(s.id)}
              className={cn(
                "rounded-2xl border p-3 text-left transition",
                slot === s.id
                  ? "border-[#ff3b5c] bg-sale text-white shadow-sm"
                  : "border-line bg-surface text-fg hover:border-line-strong"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-black">{s.time}</span>
                <Timer className="size-3.5 opacity-80" />
              </div>
              <div className="text-[11px] opacity-85">{s.label}</div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                cat === c
                  ? "bg-violet-600 text-white shadow"
                  : "border border-line bg-surface text-muted hover:text-fg"
              )}
            >
              {c === "ALL" ? "Tất cả ngành hàng" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Deals Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visibleDeals.map((deal) => {
          const sold = deal.initialStock - deal.redisStock;
          const pct = Math.min(100, Math.round((sold / deal.initialStock) * 100));
          const soldOut = deal.redisStock <= 0;
          const upcoming = deal.slotId !== "SLOT_00";

          return (
            <div
              key={deal.id}
              className="festival-card group flex flex-col overflow-hidden rounded-2xl"
            >
              <div className="relative h-48 overflow-hidden bg-elevated">
                <img
                  src={deal.image}
                  alt={deal.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <span className="absolute top-2.5 left-2.5 rounded-lg bg-sale px-2 py-0.5 text-[10px] font-black text-white">
                  {deal.badgeText}
                </span>
                <span className="absolute top-2.5 right-2.5 rounded-lg bg-amber-400 px-2 py-0.5 font-display text-xs font-black text-slate-950">
                  -{deal.discountPercent}%
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                <div>
                  <div className="text-[10px] font-bold uppercase text-accent">
                    {deal.category}
                  </div>
                  <Link
                    href={`/flash-sale/${deal.id}`}
                    className="mt-1 line-clamp-2 block font-display text-sm font-bold text-fg hover:text-[#ff6b2c]"
                  >
                    {deal.title}
                  </Link>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-display text-xl font-black text-offer">
                      {formatVND(deal.flashPrice)}
                    </span>
                    <span className="text-xs text-muted line-through">
                      {formatVND(deal.originalPrice)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="relative h-5 overflow-hidden rounded-full bg-rose-950/50 ring-1 ring-rose-500/30">
                    <div
                      className="stock-bar-hot h-full rounded-full"
                      style={{ width: `${upcoming ? 12 : Math.max(20, pct)}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white">
                      {upcoming
                        ? `Sẵn sàng ${deal.redisStock} suất`
                        : soldOut
                        ? "HẾT HÀNG (0)"
                        : `Đã săn ${sold}/${deal.initialStock} · Còn ${deal.redisStock}`}
                    </span>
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
                      "flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition",
                      soldOut
                        ? "cursor-not-allowed bg-elevated text-subtle"
                        : "bg-sale text-white shadow-md hover:brightness-110"
                    )}
                  >
                    <Zap className="size-3.5 fill-current" />
                    {soldOut ? "ĐÃ HẾT SUẤT" : "SĂN NGAY (2ms LOCK)"}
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
