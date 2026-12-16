"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Cpu,
  Eye,
  Flame,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { CUSTOMER_REVIEWS, FLASH_TIME_SLOTS, HERO_SLIDES } from "@/data/mock-data";
import { FlashSlotId } from "@/lib/types";
import { cn, formatNumber, formatVND } from "@/lib/utils";

import { LivePromotions } from "@/features/vouchers/live-promotions";
import { VoucherStrip } from "@/features/vouchers/voucher-strip";
import { demoOnly } from "@/lib/backend-api";
import { FeaturedEvents } from "@/features/events/featured-events";

const storefrontSlides = [
  {
    id: "events",
    badge: "Lịch sự kiện Việt Nam",
    title: "Tìm sự kiện sắp diễn ra",
    subtitle: "Xem lịch, địa điểm và thông tin tham dự từ nguồn công bố chính thức.",
    ctaText: "Xem lịch sự kiện",
    ctaHref: "/events",
    image: "/images/hero-ticket-illustration.jpg",
  },
];

function SaleCountdown() {
  const [secondsLeft, setSecondsLeft] = useState(6138);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((seconds) => seconds > 0 ? seconds - 1 : 7200);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const saleCountdown = [Math.floor(secondsLeft / 3600), Math.floor(secondsLeft / 60) % 60, secondsLeft % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  return <span className="ml-1 font-mono font-bold tabular-nums">{saleCountdown}</span>;
}

export default function HomePage() {
  const { events, deals, telemetry, simulationMode, startHuntFlow, toggleFeatureDegradation } = useFlash();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<FlashSlotId>("SLOT_00");
  const slides = demoOnly ? HERO_SLIDES : storefrontSlides;
  const activeSlide = slides[slideIdx];
  const slotDeals = deals.filter((d) =>
    selectedSlot === "SLOT_00" ? d.slotId === "SLOT_00" : d.slotId === selectedSlot || d.slotId === "SLOT_00"
  );

  return (
    <div className="space-y-12 pb-14 sm:space-y-16">
      <section aria-label="Sự kiện và ưu đãi nổi bật" className="mx-auto max-w-7xl px-4 pt-6 sm:pt-9">
        <div className="on-dark grid overflow-hidden rounded-3xl bg-slate-900 text-white shadow-lg lg:grid-cols-[1fr_1.05fr]">
          <div className="flex flex-col justify-center px-4 py-6 min-[375px]:px-6 sm:px-10 sm:py-12 lg:px-12 lg:py-14">
            <div key={activeSlide.id} className="hero-copy-enter">
              <p className="mb-4 text-sm font-semibold text-accent">{activeSlide.badge}</p>
              <h1 className="max-w-xl break-words text-[clamp(1.5rem,6vw,3rem)] font-bold leading-tight tracking-tight">
                {activeSlide.title}
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
                {activeSlide.subtitle}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={activeSlide.ctaHref} className="inline-flex items-center gap-2 motion-press rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">
                  {activeSlide.ctaText}
                  <ArrowRight className="size-4" />
                </Link>
                <Link href={activeSlide.ctaHref === "/flash-sale" ? "/events" : "/flash-sale"} className="motion-press rounded-xl border border-white/35 px-5 py-3 text-sm font-semibold hover:bg-white/10">
                  {activeSlide.ctaHref === "/flash-sale" ? "Xem sự kiện" : "Xem ưu đãi"}
                </Link>
              </div>
            </div>
            {slides.length > 1 && <div role="group" aria-label="Chọn nội dung nổi bật" className="mt-6 flex items-center gap-1">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setSlideIdx(index)}
                  aria-label={slide.title}
                  aria-pressed={index === slideIdx}
                  className="grid h-9 min-w-9 place-items-center rounded-lg hover:bg-white/10"
                >
                  <span className={cn("hero-slide-marker h-1.5 w-6 rounded-full", index === slideIdx ? "bg-blue-300" : "scale-x-50 bg-white/40")} />
                </button>
              ))}
            </div>}
          </div>
          <div className="relative aspect-[16/9] min-h-0 bg-slate-800 lg:aspect-auto">
            <img
              key={activeSlide.id}
              src={activeSlide.image}
              alt=""
              fetchPriority={slideIdx === 0 ? "high" : undefined}
              decoding="async"
              onError={(event) => {
                if (!event.currentTarget.src.endsWith("/images/hero-ticket-illustration.jpg")) {
                  event.currentTarget.src = "/images/hero-ticket-illustration.jpg";
                }
              }}
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
          </div>
        </div>
      </section>

      {demoOnly ? <VoucherStrip /> : <LivePromotions title="Voucher đang áp dụng" compact />}

      {/* =====================================================================
          2. GOLDEN HOUR SUPER FLASH SALE ARENA (Shopee / Lazada High-Energy Style)
         ===================================================================== */}
      {demoOnly && <section className="mx-auto max-w-7xl px-4">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-8">
          {/* Colorful Flame Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-sale text-white shadow-sm">
                <Flame className="size-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-fg font-display text-2xl font-black tracking-tight sm:text-3xl">
                    Ưu đãi giờ vàng
                  </h2>
                </div>
                <p className="text-xs text-muted sm:text-sm">
                  Chọn khung giờ để xem ưu đãi. Suất đã chọn được giữ trong 10 phút.
                </p>
              </div>
            </div>

            <span className="rounded-lg bg-sale/8 px-3 py-2 text-xs font-medium text-offer">
              Kết thúc sau <SaleCountdown />
            </span>
            <Link
              href="/flash-sale"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sale px-4 py-2.5 text-xs font-black text-white shadow-md hover:brightness-110"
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
                      ? "border-[#ff3b5c] bg-sale text-white shadow-sm"
                      : "border-line bg-elevated/50 text-fg hover:border-line-strong"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-black">{slot.time}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                        active ? "bg-white/25 text-white" : "bg-amber-500/15 text-warning"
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
                  className="festival-card storefront-motion-card group relative flex flex-col overflow-hidden rounded-2xl"
                >
                  {/* Image & Discount Lightning Badge */}
                  <div className="relative h-52 overflow-hidden bg-elevated">
                    <img
                      src={deal.image}
                      alt={deal.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full storefront-motion-image object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                    {/* Top-left Promo Ribbon */}
                    <span className="absolute top-3 left-3 rounded-xl bg-sale px-2.5 py-1 text-[11px] font-black text-white shadow-sm">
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
                      <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                        {deal.brand} · Tối đa {deal.maxQuotaPerUser} suất/user
                      </div>
                      <Link
                        href={`/flash-sale/${deal.id}`}
                        className="mt-1 line-clamp-2 block font-display text-base font-bold text-fg group-hover:text-[#ff6b2c]"
                      >
                        {deal.title}
                      </Link>

                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="font-display text-2xl font-black text-offer">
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
                          className="stock-bar-hot h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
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
                          "flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black motion-press",
                          soldOut
                            ? "cursor-not-allowed bg-elevated text-subtle"
                            : "bg-sale text-white shadow-sm"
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
      </section>}

      {demoOnly ? <section className="mx-auto max-w-7xl px-4 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-extrabold text-accent ring-1 ring-accent/20">
              <Ticket className="size-3.5" />
              Sự kiện âm nhạc
            </span>
            <h2 className="mt-2 font-display text-2xl font-black tracking-tight text-fg sm:text-3xl">
              Sự kiện đang mở bán
            </h2>
            <p className="text-sm text-muted">
              Xem địa điểm, lịch diễn và chọn chỗ phù hợp.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-elevated/70 px-4 py-2.5 text-xs font-bold text-fg hover:bg-elevated"
          >
            Khám phá toàn bộ Sự kiện
            <ArrowRight className="size-4 text-accent" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {events.map((evt) => {
            const totalRemaining = evt.zones.reduce((s, z) => s + z.redisStock, 0);
            const minPrice = Math.min(...evt.zones.map((z) => z.price));

            return (
              <div
                key={evt.id}
                className="festival-card storefront-motion-card group overflow-hidden rounded-3xl flex flex-col"
              >
                {/* Event Banner with Neon Overlay */}
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={evt.bannerImage}
                    alt={evt.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full storefront-motion-image object-cover"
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
                    <span className="inline-flex items-center gap-1 rounded-full on-dark bg-black/60 px-3 py-1 text-xs font-semibold text-warning backdrop-blur-md">
                      <Eye className="size-3.5" />
                      {formatNumber(evt.liveViewers)} đang săn
                    </span>
                  </div>

                  <div className="on-dark absolute bottom-4 left-4 right-4 text-white">
                    <div className="text-xs font-bold uppercase tracking-wider text-accent">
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
                        <Calendar className="size-4 text-warning" />
                        {evt.eventDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4 text-danger" />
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
                              : "border-rose-500/25 bg-rose-500/10 text-danger line-through"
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
                      <div className="font-display text-xl font-black text-offer">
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
                        className="rounded-xl border border-[#ff3b5c]/40 bg-[#ff3b5c]/15 px-3.5 py-2.5 text-xs font-bold text-offer hover:bg-[#ff3b5c]/25"
                      >
                        Săn Nhanh 1 Vé
                      </button>
                      <Link
                        href={`/events/${evt.slug}`}
                        className="motion-press inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-black text-white shadow-sm hover:bg-blue-800"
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
      </section> : <FeaturedEvents />}

      {/* =====================================================================
          4. FAIRNESS & HIGH-CONCURRENCY ARCHITECTURE SHOWCASE FOR BUYERS
         ===================================================================== */}
      {demoOnly && <section className="mx-auto max-w-7xl px-4">
        <div className="grid gap-4 rounded-3xl border border-line bg-bg-secondary p-6 sm:p-8 md:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: "Chọn chỗ",
              desc: "Xem các hạng vé và sơ đồ chỗ ngồi của sự kiện.",
            },
            {
              icon: Users,
              title: "Vào phòng chờ",
              desc: "Theo dõi lượt của bạn trong đợt mở bán đông khách.",
            },
            {
              icon: Zap,
              title: "Giữ chỗ trong 10 phút",
              desc: "Hoàn tất thông tin và thanh toán trước khi hết thời gian.",
            },
            {
              icon: Lock,
              title: "Nhận vé điện tử",
              desc: "Mở ví vé để xuất trình mã khi đến sự kiện.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-line bg-surface/80 p-5 backdrop-blur-md"
              >
                <div
                  className="mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-accent/10 text-accent"
                >
                  <Icon className="size-5" />
                </div>
                <h3 className="font-display text-base font-bold text-fg">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>}

      {/* =====================================================================
          5. CUSTOMER REVIEWS & RECOMMENDATIONS (Section 5.7 Graceful Degradation Aware!)
         ===================================================================== */}
      {demoOnly && <section className="mx-auto max-w-7xl px-4">
        {telemetry.featureDegradationActive ? (
          <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-rose-500/15 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg">
                  <Cpu className="size-6" />
                </div>
                <div>
                  <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 font-mono text-[11px] font-bold text-warning">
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
                className="rounded-xl border border-amber-400/50 bg-amber-400/20 px-4 py-2.5 text-xs font-bold text-warning hover:bg-amber-400/30"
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
                  Đánh giá từ người mua vé
                </h2>
                <p className="text-xs text-muted">
                  Trải nghiệm xem sự kiện và đặt vé trên FlashStage.
                </p>
              </div>
              {simulationMode && (
              <button
                onClick={() => toggleFeatureDegradation(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated/60 px-3.5 py-2 text-xs font-semibold text-muted hover:text-fg"
              >
                <Sparkles className="size-3.5 text-warning" />
                Thử bật Chế độ Hạ tải CPU &ge; 90%
              </button>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {CUSTOMER_REVIEWS.map((r) => (
                <div key={r.id} className="festival-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-warning">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="size-4 fill-amber-400" />
                      ))}
                    </div>
                    <span className="text-[11px] text-subtle">{r.time}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-fg/90">&ldquo;{r.comment}&rdquo;</p>
                  <div className="border-t border-line pt-3">
                    <div className="font-bold text-sm text-fg">{r.user}</div>
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                      <CheckCircle2 className="size-3.5" />
                      {r.badge}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>}
    </div>
  );
}
