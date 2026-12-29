"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Eye,
  Filter,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { EventCategory } from "@/lib/types";
import { cn, formatNumber, formatVND } from "@/lib/utils";
import { demoOnly } from "@/lib/backend-api";
import { LiveEventsCatalog } from "@/features/events/live-events-catalog";

const CATEGORIES: { id: "ALL" | EventCategory; label: string }[] = [
  { id: "ALL", label: "Tất cả sự kiện" },
  { id: "VPOP_CONCERT", label: "V-Pop Mega Concert" },
  { id: "KPOP_TOUR", label: "K-Pop World Tour" },
  { id: "EDM_FESTIVAL", label: "EDM & Laser Festival" },
  { id: "LIVE_SYMPHONY", label: "Acoustic & Symphony" },
];

export default function EventsCatalogPage() {
  return demoOnly ? <DemoEventsCatalogPage /> : <LiveEventsCatalog />;
}

function DemoEventsCatalogPage() {
  const { events, startHuntFlow } = useFlash();
  const [cat, setCat] = useState<"ALL" | EventCategory>("ALL");
  const [city, setCity] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const filtered = events.filter((e) => {
    if (cat !== "ALL" && e.category !== cat) return false;
    if (city !== "ALL" && e.city !== city) return false;
    if (
      query.trim() &&
      !`${e.title} ${e.artist} ${e.venue}`.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Vibrant Concert Discovery Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-line-strong on-dark bg-slate-900 p-6 sm:p-10 text-white shadow-2xl">
        <div className="pointer-events-none absolute -right-10 -bottom-16 size-72 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
            <Sparkles className="size-3.5 text-warning" />
            SÀN SĂN VÉ CONCERT CHỊU TẢI CAO · CHỐNG ĐẦU CƠ VÉ 100%
          </span>
          <h1 className="font-display text-3xl font-black sm:text-4xl">
            Săn Vé Sự Kiện Âm Nhạc & Sơ Đồ Ghế Sân Vận Động 360°
          </h1>
          <p className="text-sm text-white/85 sm:text-base">
            Mỗi tài khoản + SĐT được bảo vệ quyền lợi mua công bằng (Quota tối đa 2 vé/sự kiện).
            Trừ kho trực tiếp trên Redis Lua trong 2ms, giữ chỗ thanh toán an toàn suốt 10 phút.
          </p>
        </div>
      </div>

      {/* Search & Multi-Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface/80 p-4 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-bold transition",
                cat === c.id
                  ? "bg-primary text-white shadow-md"
                  : "bg-elevated/70 text-muted hover:text-fg"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nghệ sĩ, concert, địa điểm..."
              className="w-full rounded-xl border border-line bg-elevated/60 py-2 pr-3 pl-9 text-xs text-fg outline-none focus:border-[#ff3b5c]"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-elevated/60 px-3 py-2 text-xs">
            <Filter className="size-3.5 text-accent" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-transparent font-semibold text-fg outline-none"
            >
              <option value="ALL" className="bg-surface text-fg">
                Toàn quốc
              </option>
              <option value="Hà Nội" className="bg-surface text-fg">
                Hà Nội
              </option>
              <option value="TP. Hồ Chí Minh" className="bg-surface text-fg">
                TP. Hồ Chí Minh
              </option>
              <option value="Đà Nẵng" className="bg-surface text-fg">
                Đà Nẵng
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Event Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((evt) => {
          const minPrice = Math.min(...evt.zones.map((z) => z.price));
          const remaining = evt.zones.reduce((sum, z) => sum + z.redisStock, 0);

          return (
            <div
              key={evt.id}
              className="festival-card group flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="relative h-64 overflow-hidden">
                <img
                  src={evt.bannerImage}
                  alt={evt.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b061a] via-[#0b061a]/30 to-transparent" />

                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-black text-white shadow-lg"
                    style={{
                      background: `linear-gradient(90deg, ${evt.accentFrom}, ${evt.accentTo})`,
                    }}
                  >
                    {evt.saleStartLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full on-dark bg-black/65 px-3 py-1 text-xs font-bold text-success backdrop-blur-md">
                    <ShieldCheck className="size-3.5" />
                    Quota {evt.maxQuotaPerUser} vé/SĐT
                  </span>
                </div>

                <div className="on-dark absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex items-center gap-2 text-xs font-bold text-warning">
                    <Eye className="size-3.5" />
                    <span>{formatNumber(evt.liveViewers)} người đang trực tuyến</span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-black">{evt.title}</h2>
                  <p className="text-xs text-white/80">{evt.artist}</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                <div className="space-y-2.5 text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <Calendar className="size-4 text-warning" />
                    <span className="font-medium text-fg">{evt.eventDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4 text-danger" />
                    <span>{evt.venue}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div>
                    <div className="text-xs text-muted">
                      Còn <strong>{remaining}</strong> vé trên Redis · Giá từ
                    </div>
                    <div className="font-display text-2xl font-black text-offer">
                      {formatVND(minPrice)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const firstAvail =
                          evt.zones.find((z) => z.redisStock > 0) || evt.zones[0];
                        startHuntFlow({
                          itemType: "CONCERT_TICKET",
                          targetId: evt.id,
                          zoneId: firstAvail.id,
                          quantity: 1,
                        });
                      }}
                      className="rounded-xl border border-line-strong bg-elevated px-3.5 py-2.5 text-xs font-bold text-fg hover:bg-elevated/80"
                    >
                      Mua Nhanh
                    </button>
                    <Link
                      href={`/events/${evt.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sale px-4 py-2.5 text-xs font-black text-white shadow-sm"
                    >
                      <Ticket className="size-4" />
                      Mở Sơ Đồ Chọn Khu
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
