"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  Eye,
  Info,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { InteractiveStadiumMap } from "@/components/storefront/interactive-stadium-map";
import { cn, formatNumber, formatVND } from "@/lib/utils";

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { events, startHuntFlow, getUserPurchasedCount, pushToast } = useFlash();

  const event = events.find((e) => e.slug === slug);
  const [presaleCode, setPresaleCode] = useState("");
  const [presaleUnlocked, setPresaleUnlocked] = useState(false);

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-black text-fg">
          Không tìm thấy sự kiện
        </h1>
        <p className="text-sm text-muted">
          Sự kiện bạn đang tìm kiếm không tồn tại hoặc đã kết thúc mở bán.
        </p>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
        >
          <ArrowLeft className="size-4" />
          Quay lại danh sách sự kiện
        </Link>
      </div>
    );
  }

  const defaultZone = event.zones.find((z) => z.redisStock > 0) || event.zones[0];

  const [selectedZoneId, setSelectedZoneId] = useState<string>(defaultZone.id);
  const [quantity, setQuantity] = useState<number>(1);

  const selectedZone =
    event.zones.find((z) => z.id === selectedZoneId) || event.zones[0];
  const userAlreadyBought = getUserPurchasedCount(event.id);
  const remainingQuota = Math.max(0, event.maxQuotaPerUser - userAlreadyBought);

  return (
    <div className="pb-12">
      {/* Immersive Concert Stage Header */}
      <div className="relative overflow-hidden border-b border-line on-dark bg-slate-900 py-10 text-white">
        <img
          src={event.stageImage}
          alt={event.title}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 blur-[2px]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b061a] via-[#110726]/80 to-[#110726]/65" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 space-y-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-md hover:bg-white/20"
          >
            <ArrowLeft className="size-3.5" />
            Quay lại danh sách Concert
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="rounded-full px-3 py-1 text-xs font-black text-white"
              style={{
                background: `linear-gradient(90deg, ${event.accentFrom}, ${event.accentTo})`,
              }}
            >
              {event.saleStartLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-warning backdrop-blur-md">
              <Eye className="size-3.5" />
              {formatNumber(event.liveViewers)} người đang chọn ghế cùng lúc
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-success ring-1 ring-emerald-400/40">
              <ShieldCheck className="size-3.5" />
              Anti-Scalping: {event.antiScalpingLevel}
            </span>
          </div>

          <h1 className="font-display text-3xl font-black tracking-tight sm:text-5xl">
            {event.title}
          </h1>
          <p className="max-w-3xl text-sm text-white/85 sm:text-base">{event.subtitle}</p>

          <div className="flex flex-wrap gap-6 pt-2 text-xs sm:text-sm text-white/90">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="size-4 text-accent" />
              <strong>Nghệ sĩ:</strong> {event.artist}
            </span>
            <span className="inline-flex items-center gap-2">
              <Calendar className="size-4 text-warning" />
              <strong>Thời gian:</strong> {event.eventDate}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-4 text-danger" />
              <strong>Địa điểm:</strong> {event.venue}
            </span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Interactive Seat Map & Ticket Checkout Selector */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-4 lg:grid-cols-12">
        {/* Left 7 Columns: Interactive SVG Stadium Seat Map + Perks */}
        <div className="space-y-6 lg:col-span-7">
          <InteractiveStadiumMap
            zones={event.zones}
            selectedZoneId={selectedZone.id}
            onSelectZone={(id) => setSelectedZoneId(id)}
          />

          {/* Event Highlights & Business Rules */}
          <div className="rounded-3xl border border-line bg-surface/80 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-fg">
              Quyền Lợi Đặc Biệt & Quy Tắc Chống Đầu Cơ Vé
            </h3>
            <ul className="space-y-2.5 text-sm text-muted">
              {event.highlights.map((hl) => (
                <li key={hl} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-success">
                    <Check className="size-3.5" />
                  </span>
                  <span>{hl}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right 5 Columns: Zone Picker & Instant Redis Lua Booking Box */}
        <div className="space-y-5 lg:col-span-5">
          {/* Purchase Quota Banner (Section 5.2 Rule #2) */}
          <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-cyan-500/15 via-violet-500/15 to-fuchsia-500/15 p-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-accent">
                <Info className="size-4" />
                QUY TẮC GIỚI HẠN MUA (PURCHASE QUOTA)
              </span>
              <span className="font-mono text-warning">
                Đã dùng: {userAlreadyBought} / {event.maxQuotaPerUser} vé
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Mỗi định danh (`user_id` + Số điện thoại) chỉ được mua tối đa{" "}
              <strong>{event.maxQuotaPerUser} vé</strong> trong sự kiện này (Kiểm tra bằng{" "}
              <code className="text-fg">SISMEMBER</code> trên Redis Lua).
            </p>
          </div>

          {/* Ticket Zone List */}
          <div className="rounded-3xl border border-line-strong bg-surface/90 p-5 shadow-xl space-y-4">
            <h2 className="font-display text-lg font-black text-fg">
              1. Chọn Khu Vực Khán Đài / Hạng Vé
            </h2>

            <div className="space-y-2.5">
              {event.zones.map((z) => {
                const active = selectedZone.id === z.id;
                const soldOut = z.redisStock <= 0;
                const pctLeft = Math.round((z.redisStock / z.initialStock) * 100);

                return (
                  <button
                    key={z.id}
                    onClick={() => setSelectedZoneId(z.id)}
                    className={cn(
                      "w-full rounded-2xl border p-3.5 text-left transition-all",
                      active
                        ? "border-[#ff3b5c] bg-gradient-to-r from-[#ff3b5c]/15 via-[#8b5cf6]/10 to-transparent ring-1 ring-[#ff3b5c]/50"
                        : "border-line bg-elevated/40 hover:border-line-strong",
                      soldOut && "opacity-65"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="size-3.5 shrink-0 rounded-full shadow"
                          style={{ backgroundColor: z.color }}
                        />
                        <div>
                          <div className="font-display text-sm font-black text-fg">
                            {z.name}
                          </div>
                          <div className="text-[11px] text-muted">
                            {z.perks.join(" · ")}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-base font-black text-offer">
                          {formatVND(z.price)}
                        </div>
                        <div
                          className={cn(
                            "font-mono text-[11px] font-bold",
                            soldOut
                              ? "text-danger"
                              : z.redisStock < 30
                              ? "text-warning"
                              : "text-success"
                          )}
                        >
                          {soldOut
                            ? "SOLD OUT (0)"
                            : `Redis: còn ${z.redisStock} (${pctLeft}%)`}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quantity Picker */}
            <div className="border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-sm font-bold text-fg">
                    2. Số lượng vé cần săn
                  </div>
                  <div className="text-xs text-muted">
                    Tối đa {event.maxQuotaPerUser} vé/tài khoản · Còn quyền mua {remainingQuota} vé
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    aria-label="Giảm số lượng vé"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex size-11 items-center justify-center rounded-xl border border-line bg-elevated text-fg hover:border-line-strong"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="w-8 text-center font-display text-lg font-black text-fg">
                    {quantity}
                  </span>
                  <button
                    aria-label="Tăng số lượng vé"
                    onClick={() =>
                      setQuantity((q) => Math.min(event.maxQuotaPerUser, q + 1))
                    }
                    className="flex size-11 items-center justify-center rounded-xl border border-line bg-elevated text-fg hover:border-line-strong"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Summary & CTA */}
            <div className="rounded-2xl bg-elevated/70 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Hạng ghế đã chọn:</span>
                <strong className="text-fg">{selectedZone.name}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-fg">Tạm tính ({quantity} vé):</span>
                <span className="text-right font-display text-xl font-black text-offer sm:text-2xl">
                  {formatVND(selectedZone.price * quantity)}
                </span>
              </div>

              <button
                onClick={() =>
                  startHuntFlow({
                    itemType: "CONCERT_TICKET",
                    targetId: event.id,
                    zoneId: selectedZone.id,
                    quantity,
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sale py-4 px-2 text-center font-display text-sm font-black text-white shadow-sm motion-press sm:text-base"
              >
                <Ticket className="size-5 shrink-0" />
                Săn vé và giữ chỗ 10 phút
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
