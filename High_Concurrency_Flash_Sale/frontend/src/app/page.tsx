"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Flame,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { CUSTOMER_REVIEWS, FLASH_TIME_SLOTS, HERO_SLIDES } from "@/lib/mock-data";
import { FlashSlotId } from "@/lib/types";
import { cn, formatNumber, formatVND } from "@/lib/utils";

export default function HomePage() {
  const { events, deals, telemetry, startHuntFlow, toggleFeatureDegradation } = useFlash();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<FlashSlotId>("SLOT_00");
  const [countdown, setCountdown] = useState({ h: 1, m: 42, s: 18, ms: 84 });

  // Auto-advance Hero Slides
  useEffect(() => {
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  // Millisecond Flash Sale Countdown Timer for genuine urgency!
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev.ms > 9) return { ...prev, ms: prev.ms - 9 };
        if (prev.s > 0) return { ...prev, s: prev.s - 1, ms: 99 };
        if (prev.m > 0) return { ...prev, m: prev.m - 1, s: 59, ms: 99 };
        if (prev.h > 0) return { h: prev.h - 1, m: 59, s: 59, ms: 99 };
        return { h: 2, m: 0, s: 0, ms: 99 };
      });
    }, 90);
    return () => clearInterval(timer);
  }, []);

  const activeSlide = HERO_SLIDES[slideIdx];
  const slotDeals = deals.filter((d) =>
    selectedSlot === "SLOT_00" ? d.slotId === "SLOT_00" : d.slotId === selectedSlot || d.slotId === "SLOT_00"
  );

  return (
    <div className="space-y-16 pb-10">
      {/* =====================================================================
          1. HERO FESTIVAL & SUPER FLASH SALE SPOTLIGHT
         ===================================================================== */}
      <section className="relative overflow-hidden pt-6">
        <div className="mx-auto max-w-7xl px-4">
          <div className="relative grid items-center gap-8 overflow-hidden rounded-3xl border border-line-strong bg-[#120828] p-6 sm:p-10 lg:grid-cols-12 shadow-2xl shadow-rose-950/30">
            {/* Dynamic Slide Backdrop Photo */}
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-all duration-700 scale-105"
            />
            <div
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-r",
                activeSlide.gradient
              )}
            />

            {/* Left Column: Event / Campaign Copy & CTAs */}
            <div className="relative z-10 space-y-5 lg:col-span-7 text-white">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-extrabold tracking-wide backdrop-blur-md ring-1 ring-white/30">
                <span>{activeSlide.badge}</span>
              </div>

              <h1 className="font-display text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                {activeSlide.title}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                {activeSlide.subtitle}
              </p>

              {/* Live Metrics Strip */}
              <div className="grid max-w-xl grid-cols-3 gap-3 pt-1">
                {activeSlide.stats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-2xl border border-white/20 bg-black/35 px-3.5 py-2.5 backdrop-blur-md"
                  >
                    <div className="font-display text-base font-black text-amber-300 sm:text-lg">
                      {st.value}
                    </div>
                    <div className="text-[11px] text-white/75">{st.label}</div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={activeSlide.ctaHref}
                  className="btn-shimmer inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] px-7 py-4 font-display text-sm font-black text-white shadow-xl shadow-rose-500/40 transition hover:scale-[1.02]"
                >
                  <Zap className="size-5 fill-white" />
                  {activeSlide.ctaText}
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  href="/admin/stress-test"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <TrendingUp className="size-4 text-cyan-300" />
                  Test Chịu Tải k6 (20.000 VU)
                </Link>
              </div>

              {/* Slide Selector Dots */}
              <div className="flex items-center gap-2 pt-2">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setSlideIdx(idx)}
                    className={cn(
                      "h-2.5 rounded-full transition-all",
                      idx === slideIdx ? "w-9 bg-amber-400" : "w-2.5 bg-white/35 hover:bg-white/60"
                    )}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Right Column: Floating 3D VIP Ticket Illustration & Millisecond Countdown */}
            <div className="relative z-10 lg:col-span-5">
              <div className="relative mx-auto max-w-md">
                {/* Floating Discount Pill */}
                <div className="animate-float-reverse absolute -top-4 -left-3 z-20 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-black text-slate-950 shadow-xl">
                  🔥 GIỮ CHỖ AN TOÀN 10 PHÚT!
                </div>

                {/* Custom 3D Commercial Illustration */}
                <div className="overflow-hidden rounded-3xl border-2 border-white/25 bg-black/30 p-2 shadow-2xl backdrop-blur-xl">
                  <img
                    src="/images/hero-ticket-illustration.jpg"
                    alt="3D VIP Tickets & Flash Sale"
                    className="animate-float h-64 w-full rounded-2xl object-cover sm:h-72"
                  />

                  {/* Live Millisecond Countdown Card */}
                  <div className="mt-2 rounded-2xl bg-gradient-to-r from-[#1a0d38]/95 via-[#2a114b]/95 to-[#1a0d38]/95 p-4 text-white ring-1 ring-white/15">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                        <Clock className="size-3.5" />
                        KHUNG GIỜ VÀNG KẾT THÚC SAU
                      </span>
                      <span className="font-mono text-[11px] text-emerald-300">
                        Redis Sync: LIVE
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
                      {[
                        { val: String(countdown.h).padStart(2, "0"), lbl: "GIỜ" },
                        { val: String(countdown.m).padStart(2, "0"), lbl: "PHÚT" },
                        { val: String(countdown.s).padStart(2, "0"), lbl: "GIÂY" },
                        { val: String(countdown.ms).padStart(2, "0"), lbl: "MILI-GIÂY", accent: true },
                      ].map((box) => (
                        <div
                          key={box.lbl}
                          className={cn(
                            "rounded-xl py-2 font-mono",
                            box.accent
                              ? "bg-gradient-to-br from-[#ff2e55] to-[#ff7a00] text-white shadow-lg"
                              : "bg-white/10 text-white ring-1 ring-white/15"
                          )}
                        >
                          <div className="text-xl font-black sm:text-2xl">{box.val}</div>
                          <div className="text-[9px] font-bold tracking-wider opacity-80">
                            {box.lbl}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. GOLDEN HOUR SUPER FLASH SALE ARENA (Shopee / Lazada High-Energy Style)
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="overflow-hidden rounded-3xl border border-[#ff3b5c]/35 bg-gradient-to-b from-[#ff2e55]/12 via-surface to-surface p-5 sm:p-8 shadow-xl">
          {/* Colorful Flame Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff2e55] to-[#ffb800] text-white shadow-lg shadow-rose-500/30">
                <Flame className="size-7 fill-white animate-flame" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] bg-clip-text font-display text-2xl font-black tracking-tight text-transparent sm:text-3xl">
                    SIÊU FLASH SALE GIỜ VÀNG
                  </h2>
                  <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-400 ring-1 ring-rose-500/30">
                    LUA ATOMIC · 0 OVERSELL
                  </span>
                </div>
                <p className="text-xs text-muted sm:text-sm">
                  Tồn kho trừ trực tiếp trên RAM Redis trong 2ms · Bấm Săn Ngay để khóa suất giữ giá 10 phút!
                </p>
              </div>
            </div>

            <Link
              href="/flash-sale"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff3b5c] to-[#ff7a00] px-4 py-2.5 text-xs font-black text-white shadow-md hover:brightness-110"
            >
              Xem tất cả Deal Giờ Vàng
              <ArrowRight className="size-4" />
            </Link>
          </div>

          {/* Golden Time-Slot Tabs */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {FLASH_TIME_SLOTS.map((slot) => {
              const active = selectedSlot === slot.id;
              return (
                <button
                  key={slot.id}
                  onClick={() => setSelectedSlot(slot.id)}
                  className={cn(
                    "rounded-2xl border p-3 text-left transition-all",
                    active
                      ? "border-[#ff3b5c] bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] text-white shadow-lg shadow-rose-500/25"
                      : "border-line bg-elevated/50 text-fg hover:border-line-strong"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-black">{slot.time}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                        active ? "bg-white/25 text-white" : "bg-amber-500/15 text-amber-400"
                      )}
                    >
                      {slot.label}
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-0.5 text-[11px]",
                      active ? "text-white/90" : "text-muted"
                    )}
                  >
                    {slot.sub}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Flash Sale Product Grid */}
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {slotDeals.slice(0, 6).map((deal) => {
              const soldCount = deal.initialStock - deal.redisStock;
              const soldPercent = Math.min(
                100,
                Math.round((soldCount / deal.initialStock) * 100)
              );
              const almostGone = deal.redisStock > 0 && deal.redisStock <= 50;
              const soldOut = deal.redisStock <= 0;

              return (
                <div
                  key={deal.id}
                  className="festival-card group relative flex flex-col overflow-hidden rounded-2xl"
                >
                  {/* Image & Discount Lightning Badge */}
                  <div className="relative h-52 overflow-hidden bg-elevated">
                    <img
                      src={deal.image}
                      alt={deal.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                    {/* Top-left Promo Ribbon */}
                    <span className="absolute top-3 left-3 rounded-xl bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] px-2.5 py-1 text-[11px] font-black text-white shadow-lg">
                      ⚡ {deal.badgeText}
                    </span>

                    {/* Top-right Discount Percent Shield */}
                    <span className="absolute top-3 right-3 rounded-xl bg-amber-400 px-2.5 py-1 font-display text-xs font-black text-slate-950 shadow-lg">
                      -{deal.discountPercent}%
                    </span>

                    {/* Bottom Spec Chips */}
                    <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap gap-1.5">
                      {deal.specs.slice(0, 2).map((sp) => (
                        <span
                          key={sp}
                          className="rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md"
                        >
                          {sp}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                        {deal.brand} · Tối đa {deal.maxQuotaPerUser} suất/user
                      </div>
                      <Link
                        href={`/flash-sale/${deal.id}`}
                        className="mt-1 line-clamp-2 block font-display text-base font-bold text-fg group-hover:text-[#ff6b2c]"
                      >
                        {deal.title}
                      </Link>

                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-black text-[#ff3b5c]">
                          {formatVND(deal.flashPrice)}
                        </span>
                        <span className="text-xs text-muted line-through">
                          {formatVND(deal.originalPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Animated Fire Stock Progress Bar */}
                    <div className="space-y-2.5">
                      <div className="relative h-6 w-full overflow-hidden rounded-full bg-rose-950/50 ring-1 ring-rose-500/30">
                        <div
                          className="stock-bar-hot h-full rounded-full transition-all duration-500"
                          style={{ width: `${soldOut ? 100 : Math.max(18, soldPercent)}%` }}
                        />
                        <div className="absolute inset-0 flex items-center justify-between px-3 text-[11px] font-extrabold text-white drop-shadow">
                          <span>
                            {soldOut
                              ? "ĐÃ CHÁY HÀNG 100%"
                              : almostGone
                              ? `🔥 SẮP CHÁY HÀNG! Đã bán ${soldCount}/${deal.initialStock}`
                              : `🔥 Đã săn ${soldCount}/${deal.initialStock}`}
                          </span>
                          <span className="font-mono">Còn {deal.redisStock}</span>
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
                          "flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black transition",
                          soldOut
                            ? "cursor-not-allowed bg-elevated text-subtle"
                            : "btn-shimmer bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] text-white shadow-lg shadow-rose-500/25 hover:scale-[1.01]"
                        )}
                      >
                        <Zap className="size-4 fill-current" />
                        {soldOut ? "ĐÃ HẾT HÀNG (CHỜ HOÀN KHO)" : "SĂN DEAL NGAY ⚡"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. BLOCKBUSTER CONCERT & LIVE TICKETING SHOWCASE
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-extrabold text-fuchsia-400 ring-1 ring-fuchsia-500/30">
              <Ticket className="size-3.5" />
              SĂN VÉ SỰ KIỆN & CONCERT CHỊU TẢI CAO
            </span>
            <h2 className="mt-2 font-display text-2xl font-black tracking-tight text-fg sm:text-3xl">
              Đại Nhạc Hội Tâm Điểm Đang Mở Bán
            </h2>
            <p className="text-sm text-muted">
              Chọn ghế trực tiếp trên sơ đồ sân vận động 3D · Chống đầu cơ vé bằng mCaptcha & QR xoay vòng 30s
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-elevated/70 px-4 py-2.5 text-xs font-bold text-fg hover:bg-elevated"
          >
            Khám phá toàn bộ Sự kiện
            <ArrowRight className="size-4 text-fuchsia-400" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {events.map((evt) => {
            const totalRemaining = evt.zones.reduce((s, z) => s + z.redisStock, 0);
            const minPrice = Math.min(...evt.zones.map((z) => z.price));

            return (
              <div
                key={evt.id}
                className="festival-card group overflow-hidden rounded-3xl flex flex-col"
              >
                {/* Event Banner with Neon Overlay */}
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={evt.bannerImage}
                    alt={evt.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b061a] via-[#0b061a]/35 to-transparent" />

                  <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-black text-white shadow-lg"
                      style={{
                        background: `linear-gradient(90deg, ${evt.accentFrom}, ${evt.accentTo})`,
                      }}
                    >
                      {evt.saleStartLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
                      <Eye className="size-3.5" />
                      {formatNumber(evt.liveViewers)} đang săn
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      {evt.categoryLabel} · {evt.city}
                    </div>
                    <h3 className="mt-0.5 font-display text-xl font-black leading-snug sm:text-2xl">
                      {evt.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-white/85">{evt.artist}</p>
                  </div>
                </div>

                {/* Event Details & Zone Pills */}
                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-4 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-4 text-amber-400" />
                        {evt.eventDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4 text-rose-400" />
                        {evt.venue}
                      </span>
                    </div>

                    {/* Zone Availability Mini Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {evt.zones.slice(0, 4).map((z) => (
                        <span
                          key={z.id}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold",
                            z.redisStock > 0
                              ? "border-line bg-elevated/60 text-fg"
                              : "border-rose-500/25 bg-rose-500/10 text-rose-400 line-through"
                          )}
                        >
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: z.color }}
                          />
                          {z.code}: {z.redisStock > 0 ? `Còn ${z.redisStock}` : "Hết vé"}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <div>
                      <div className="text-[11px] text-muted">
                        Giá vé từ · Còn tổng <strong>{totalRemaining}</strong> vé
                      </div>
                      <div className="font-display text-xl font-black text-[#ff6b2c]">
                        {formatVND(minPrice)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const availableZone =
                            evt.zones.find((z) => z.redisStock > 0) || evt.zones[0];
                          startHuntFlow({
                            itemType: "CONCERT_TICKET",
                            targetId: evt.id,
                            zoneId: availableZone.id,
                            quantity: 1,
                          });
                        }}
                        className="rounded-xl border border-[#ff3b5c]/40 bg-[#ff3b5c]/15 px-3.5 py-2.5 text-xs font-bold text-[#ff3b5c] hover:bg-[#ff3b5c]/25"
                      >
                        Săn Nhanh 1 Vé
                      </button>
                      <Link
                        href={`/events/${evt.slug}`}
                        className="btn-shimmer inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#ff3b5c] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-fuchsia-500/25 hover:scale-[1.02]"
                      >
                        Chọn Ghế 3D
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          4. FAIRNESS & HIGH-CONCURRENCY ARCHITECTURE SHOWCASE FOR BUYERS
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid gap-4 rounded-3xl border border-line bg-gradient-to-r from-violet-500/10 via-rose-500/10 to-amber-500/10 p-6 sm:p-8 md:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              color: "from-cyan-400 to-blue-500",
              title: "1. Chặn Bot Chợ Đen 99.8%",
              desc: "Nhận diện vân tay trình duyệt WebGL, tốc độ click < 50ms & dải IP Datacenter.",
            },
            {
              icon: Users,
              color: "from-violet-500 to-fuchsia-500",
              title: "2. Phòng Chờ FIFO Công Bằng",
              desc: "Xếp hàng chuẩn mili-giây trên Redis ZSET, mở van Leaky Bucket 500 khách/giây.",
            },
            {
              icon: Zap,
              color: "from-rose-500 to-orange-500",
              title: "3. Khóa Kho Nguyên Tử 2ms",
              desc: "Redis Lua Script thực thi đơn luồng: Tuyệt đối không bán âm dù 100.000 người bấm.",
            },
            {
              icon: Lock,
              color: "from-emerald-400 to-teal-500",
              title: "4. Giữ Chỗ 10p & Idempotent",
              desc: "Thong thả quét QR VNPay/MoMo trong 10 phút, bấm trùng không bao giờ trừ tiền 2 lần.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-line bg-surface/80 p-5 backdrop-blur-md"
              >
                <div
                  className={cn(
                    "mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
                    step.color
                  )}
                >
                  <Icon className="size-5" />
                </div>
                <h3 className="font-display text-base font-bold text-fg">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          5. CUSTOMER REVIEWS & RECOMMENDATIONS (Section 5.7 Graceful Degradation Aware!)
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4">
        {telemetry.featureDegradationActive ? (
          <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-rose-500/15 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg">
                  <Cpu className="size-6" />
                </div>
                <div>
                  <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                    GRACEFUL FEATURE DEGRADATION ACTIVE · CPU {telemetry.cpuPercent}% &ge; 90%
                  </span>
                  <h3 className="mt-1.5 font-display text-xl font-black text-fg">
                    Đang Ưu Tiên 100% Tài Nguyên Máy Chủ Cho Phiên Săn Vé & Thanh Toán
                  </h3>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted sm:text-sm">
                    Theo chính sách hạ tải chủ động (Mục 5.7), hệ thống đã tự động tạm ngắt các dịch
                    vụ không thiết yếu (<strong>Đánh giá/Bình luận</strong>,{" "}
                    <strong>Gợi ý sản phẩm AI</strong>, <strong>Push Notifications</strong>) để đảm
                    bảo tiến trình Checkout đạt độ trễ &lt; 15ms.
                  </p>
                </div>
              </div>
              <button
                onClick={() => toggleFeatureDegradation(false)}
                className="rounded-xl border border-amber-400/50 bg-amber-400/20 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-400/30"
              >
                Khôi phục hiển thị Bình luận
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-black text-fg">
                  Cộng Đồng Thợ Săn Vé Nói Gì Về FlashStage?
                </h2>
                <p className="text-xs text-muted">
                  Khối tính năng phụ này sẽ tự động ẩn đi khi CPU máy chủ vượt ngưỡng 90% (Bạn có thể test thử ở nút Hạ tải góc dưới!)
                </p>
              </div>
              <button
                onClick={() => toggleFeatureDegradation(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated/60 px-3.5 py-2 text-xs font-semibold text-muted hover:text-fg"
              >
                <Sparkles className="size-3.5 text-amber-400" />
                Thử bật Chế độ Hạ tải CPU &ge; 90%
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {CUSTOMER_REVIEWS.map((r) => (
                <div key={r.id} className="festival-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="size-4 fill-amber-400" />
                      ))}
                    </div>
                    <span className="text-[11px] text-subtle">{r.time}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-fg/90">&ldquo;{r.comment}&rdquo;</p>
                  <div className="border-t border-line pt-3">
                    <div className="font-bold text-sm text-fg">{r.user}</div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="size-3.5" />
                      {r.badge}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
