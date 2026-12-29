"use client";

import { useState } from "react";
import { redirect, useRouter } from "next/navigation";
import {
  Database,
  Flame,
  PlusCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { FlashDealItem } from "@/lib/types";
import { cn, formatVND } from "@/lib/utils";
import { demoOnly } from "@/lib/backend-api";

export default function NewCampaignWizardPage() {
  if (!demoOnly) redirect("/admin/events");
  return <DemoCampaignWizardPage />;
}

function DemoCampaignWizardPage() {
  const router = useRouter();
  const { createNewConcertCampaign, createNewFlashDeal } = useFlash();

  const [mode, setMode] = useState<"CONCERT" | "FLASH_DEAL">("CONCERT");

  // Concert Form State
  const [title, setTitle] = useState("SKY TOUR ENCORE — ĐÊM NHẠC ÁNH SÁNG 2027");
  const [artist, setArtist] = useState("Sơn Tùng M-TP & Guest Stars");
  const [city, setCity] = useState<"TP. Hồ Chí Minh" | "Hà Nội" | "Đà Nẵng">("TP. Hồ Chí Minh");
  const [venue, setVenue] = useState("SVĐ Quân Khu 7, Phú Nhuận, TP.HCM");
  const [eventDate, setEventDate] = useState("25/01/2027 · 19:30 - 23:00");
  const [vipPrice, setVipPrice] = useState(5500000);
  const [vipStock, setVipStock] = useState(250);
  const [gaPrice, setGaPrice] = useState(1950000);
  const [gaStock, setGaStock] = useState(1200);
  const [maxQuota, setMaxQuota] = useState(2);

  // Flash Deal Form State
  const [dealTitle, setDealTitle] = useState(
    "Máy Chơi Game Cầm Tay ROG Ally X 24GB RAM / 1TB SSD"
  );
  const [brand, setBrand] = useState("ASUS ROG");
  const [category, setCategory] = useState<FlashDealItem["category"]>("Gaming & Console");
  const [originalPrice, setOriginalPrice] = useState(24990000);
  const [flashPrice, setFlashPrice] = useState(14990000);
  const [dealStock, setDealStock] = useState(500);
  const [dealQuota, setDealQuota] = useState(1);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "CONCERT") {
      const slug = createNewConcertCampaign({
        title,
        artist,
        city,
        venue,
        eventDate,
        vipPrice,
        vipStock,
        gaPrice,
        gaStock,
        maxQuota,
      });
      router.push(`/events/${slug}`);
    } else {
      const id = createNewFlashDeal({
        title: dealTitle,
        brand,
        category,
        originalPrice,
        flashPrice,
        initialStock: dealStock,
        maxQuota: dealQuota,
      });
      router.push(`/flash-sale/${id}`);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left 7 Columns: Campaign Configuration Form */}
      <form
        onSubmit={handlePublish}
        className="rounded-3xl border border-line-strong bg-surface/95 p-6 sm:p-8 shadow-2xl space-y-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
              <PlusCircle className="size-4" />
              EVENT & CAMPAIGN PROVISIONING WIZARD
            </span>
            <h2 className="font-display text-2xl font-black text-fg">
              Khởi Tạo Chiến Dịch Mới & Pre-warm Lên Redis
            </h2>
          </div>

          <div className="flex rounded-xl border border-line bg-elevated p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode("CONCERT")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition",
                mode === "CONCERT"
                  ? "bg-gradient-to-r from-[#ff2e55] to-[#8b5cf6] text-white"
                  : "text-muted hover:text-fg"
              )}
            >
              <Ticket className="size-3.5" />
              Sự Kiện Concert
            </button>
            <button
              type="button"
              onClick={() => setMode("FLASH_DEAL")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition",
                mode === "FLASH_DEAL"
                  ? "bg-gradient-to-r from-[#ff2e55] to-[#ff7a00] text-white"
                  : "text-muted hover:text-fg"
              )}
            >
              <Flame className="size-3.5" />
              Deal Flash Sale
            </button>
          </div>
        </div>

        {mode === "CONCERT" ? (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-fg">Tên Sự kiện / Concert</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-sm font-semibold text-fg outline-none focus:border-[#ff3b5c]"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Nghệ sĩ biểu diễn</label>
              <input
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none focus:border-[#ff3b5c]"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Thành phố tổ chức</label>
              <select
                value={city}
                onChange={(e) =>
                  setCity(e.target.value as "TP. Hồ Chí Minh" | "Hà Nội" | "Đà Nẵng")
                }
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none"
              >
                <option value="TP. Hồ Chí Minh" className="bg-slate-900 text-white">
                  TP. Hồ Chí Minh
                </option>
                <option value="Hà Nội" className="bg-slate-900 text-white">
                  Hà Nội
                </option>
                <option value="Đà Nẵng" className="bg-slate-900 text-white">
                  Đà Nẵng
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Địa điểm Sân vận động / Nhà thi đấu</label>
              <input
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Ngày & Giờ biểu diễn</label>
              <input
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-amber-400">Giá vé hạng SVIP (VNĐ)</label>
              <input
                type="number"
                value={vipPrice}
                onChange={(e) => setVipPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-amber-400">Tồn kho SVIP nạp Redis</label>
              <input
                type="number"
                value={vipStock}
                onChange={(e) => setVipStock(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-cyan-400">Giá vé hạng Fanzone (VNĐ)</label>
              <input
                type="number"
                value={gaPrice}
                onChange={(e) => setGaPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-cyan-400">Tồn kho Fanzone nạp Redis</label>
              <input
                type="number"
                value={gaStock}
                onChange={(e) => setGaStock(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-fg">
                Giới hạn Purchase Quota (Số vé tối đa / SĐT + CCCD)
              </label>
              <input
                type="number"
                min={1}
                max={4}
                value={maxQuota}
                onChange={(e) => setMaxQuota(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-fg">Tên Sản phẩm Siêu Flash Sale</label>
              <input
                required
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-sm font-semibold text-fg outline-none focus:border-[#ff3b5c]"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Thương hiệu</label>
              <input
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Ngành hàng</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FlashDealItem["category"])}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 text-fg outline-none"
              >
                <option value="Gaming & Console" className="bg-slate-900 text-white">
                  Gaming & Console
                </option>
                <option value="Điện thoại & Tablet" className="bg-slate-900 text-white">
                  Điện thoại & Tablet
                </option>
                <option value="Laptop & Gear" className="bg-slate-900 text-white">
                  Laptop & Gear
                </option>
                <option value="Âm thanh Hi-Res" className="bg-slate-900 text-white">
                  Âm thanh Hi-Res
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-muted">Giá niêm yết gốc (VNĐ)</label>
              <input
                type="number"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-[#ff3b5c]">Giá nổ Flash Sale (VNĐ)</label>
              <input
                type="number"
                value={flashPrice}
                onChange={(e) => setFlashPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-emerald-400">
                Tổng suất mở bán nạp lên Redis
              </label>
              <input
                type="number"
                value={dealStock}
                onChange={(e) => setDealStock(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-fg">Quota tối đa / khách hàng</label>
              <input
                type="number"
                min={1}
                max={5}
                value={dealQuota}
                onChange={(e) => setDealQuota(Number(e.target.value))}
                className="w-full rounded-xl border border-line bg-elevated/60 px-3.5 py-2.5 font-mono text-fg outline-none"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] py-4 font-display text-base font-black text-white shadow-xl shadow-rose-500/30"
        >
          <Rocket className="size-5" />
          XUẤT BẢN LÊN STOREFRONT & PRE-WARM REDIS CLUSTER NGAY!
        </button>
      </form>

      {/* Right 5 Columns: Live Redis Keyspace & Storefront Preview */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-3xl border border-line bg-[#110929] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
            <Database className="size-4" />
            LỆNH PRE-WARM TỰ ĐỘNG TRÊN REDIS CLUSTER
          </div>

          <pre className="overflow-x-auto rounded-2xl bg-black/55 p-4 font-mono text-[11px] leading-relaxed text-emerald-300 ring-1 ring-white/10">
{mode === "CONCERT"
  ? `MULTI
SET stock:concert:svip ${vipStock}
SET stock:concert:fanzone ${gaStock}
HSET config:concert max_quota ${maxQuota} hold_ttl 600
ZADD waiting_room:concert 0 "init_sentinel"
EXEC
-- Ready for 15,000 RPS Atomic Lua Execution`
  : `MULTI
SET stock:flashdeal:item ${dealStock}
DEL buyers_set:flashdeal:item
HSET config:flashdeal price ${flashPrice} max_quota ${dealQuota}
EXEC
-- Zero Overselling Guard Enabled`}
          </pre>

          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-300">Xem trước thông số mở bán</span>
              <Sparkles className="size-4 text-fuchsia-400" />
            </div>
            {mode === "CONCERT" ? (
              <>
                <div className="font-display text-lg font-black">{title}</div>
                <div className="text-xs text-purple-200">{artist} · {city}</div>
                <div className="pt-1 font-mono text-xs text-emerald-300">
                  Tổng cung: {vipStock + gaStock} vé · Doanh thu dự kiến:{" "}
                  {formatVND(vipPrice * vipStock + gaPrice * gaStock)}
                </div>
              </>
            ) : (
              <>
                <div className="font-display text-lg font-black">{dealTitle}</div>
                <div className="text-xs text-purple-200">{brand} · {category}</div>
                <div className="pt-1 font-mono text-xs text-emerald-300">
                  Giá Flash: {formatVND(flashPrice)} · Tổng giá trị lô hàng:{" "}
                  {formatVND(flashPrice * dealStock)}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-purple-200/85">
            <ShieldCheck className="size-4 shrink-0 text-emerald-400" />
            Ngay sau khi bấm Xuất Bản, bạn sẽ được chuyển thẳng tới trang Săn Vé / Săn Deal vừa tạo!
          </div>
        </div>
      </div>
    </div>
  );
}
