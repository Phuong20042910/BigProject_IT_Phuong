"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import type { ConcertEvent, FlashDealItem } from "@/lib/types";
import type { ToastNotice } from "./flash-context-types";

export function useDemoCampaigns({ setEvents, setDeals, pushToast, triggerConfetti }: {
  setEvents: Dispatch<SetStateAction<ConcertEvent[]>>;
  setDeals: Dispatch<SetStateAction<FlashDealItem[]>>;
  pushToast: (toast: Omit<ToastNotice, "id">) => void;
  triggerConfetti: () => void;
}) {
  const createNewConcertCampaign = useCallback(
    (payload: {
      title: string;
      artist: string;
      city: "TP. Hồ Chí Minh" | "Hà Nội" | "Đà Nẵng";
      venue: string;
      eventDate: string;
      vipPrice: number;
      vipStock: number;
      gaPrice: number;
      gaStock: number;
      maxQuota: number;
    }): string => {
      const slug =
        payload.title
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") +
        "-" +
        Math.floor(100 + Math.random() * 899);

      const newEvt: ConcertEvent = {
        id: `evt-${Date.now().toString().slice(-4)}`,
        slug,
        title: payload.title.toUpperCase(),
        subtitle: "Sự kiện vừa được Ban tổ chức khởi tạo & Pre-warm trực tiếp lên Redis Cluster",
        artist: payload.artist,
        category: "VPOP_CONCERT",
        categoryLabel: "New Live Event",
        city: payload.city,
        venue: payload.venue,
        eventDate: payload.eventDate,
        saleStartLabel: "Vừa mở bán Live 🔥",
        saleStatus: "HIGH_DEMAND",
        bannerImage:
          "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80",
        stageImage:
          "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=80",
        accentFrom: "#ff2e55",
        accentTo: "#8b5cf6",
        liveViewers: 4250,
        maxQuotaPerUser: payload.maxQuota,
        antiScalpingLevel: "STRICT_MCAPTCHA",
        highlights: [
          "Đã Pre-warm 100% tồn kho lên RAM Redis 7 Cluster",
          "Bảo vệ chống Bot mCaptcha & Phòng chờ ảo FIFO",
          "Phát hành vé Hologram E-Ticket QR xoay vòng 30s",
        ],
        zones: [
          {
            id: `z-svip-${Date.now()}`,
            name: "SVIP FRONT STAGE",
            code: "SVIP",
            price: payload.vipPrice,
            initialStock: payload.vipStock,
            redisStock: payload.vipStock,
            color: "#ff2e55",
            perks: ["Sát sân khấu", "Lối vào ưu tiên Fast-Track", "Lightstick LED"],
            mapRegion: "SVIP_PIT",
          },
          {
            id: `z-fz-${Date.now()}`,
            name: "FANZONE / GENERAL ADMISSION",
            code: "FANZONE",
            price: payload.gaPrice,
            initialStock: payload.gaStock,
            redisStock: payload.gaStock,
            color: "#8b5cf6",
            perks: ["Khu vực trung tâm", "Vòng tay phát sáng"],
            mapRegion: "FANZONE",
          },
        ],
      };

      setEvents((prev) => [newEvt, ...prev]);
      triggerConfetti();
      pushToast({
        title: "🚀 Đã phát hành Concert & Pre-warm lên Redis!",
        description: `${newEvt.title} đã sẵn sàng đón 15.000 RPS trên Storefront!`,
        tone: "success",
      });
      return slug;
    },
    [pushToast, setEvents, triggerConfetti]
  );

  const createNewFlashDeal = useCallback(
    (payload: {
      title: string;
      brand: string;
      category: FlashDealItem["category"];
      originalPrice: number;
      flashPrice: number;
      initialStock: number;
      maxQuota: number;
    }): string => {
      const id = `fd-${Date.now().toString().slice(-5)}`;
      const discountPercent = Math.max(
        5,
        Math.round(((payload.originalPrice - payload.flashPrice) / payload.originalPrice) * 100)
      );

      const newDeal: FlashDealItem = {
        id,
        title: payload.title,
        brand: payload.brand,
        category: payload.category,
        slotId: "SLOT_00",
        image:
          "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=900&q=80",
        originalPrice: payload.originalPrice,
        flashPrice: payload.flashPrice,
        discountPercent,
        initialStock: payload.initialStock,
        redisStock: payload.initialStock,
        maxQuotaPerUser: payload.maxQuota,
        badgeText: `MỚI LÊN KỆ -${discountPercent}%`,
        specs: ["Pre-warmed Redis RAM", "Giữ giá 10 phút", `Tối đa ${payload.maxQuota} suất/SĐT`],
        description:
          "Chiến dịch Flash Sale vừa được khởi tạo từ Admin Command Center và nạp thẳng lên Redis Cluster.",
        priceHistory30d: [
          payload.originalPrice,
          payload.originalPrice,
          Math.round(payload.originalPrice * 0.95),
          payload.flashPrice,
        ],
      };

      setDeals((prev) => [newDeal, ...prev]);
      triggerConfetti();
      pushToast({
        title: "⚡ Đã mở bán Deal Flash Sale mới!",
        description: `${newDeal.title} (${newDeal.initialStock} suất) đã lên sóng Giờ Vàng!`,
        tone: "success",
      });
      return id;
    },
    [pushToast, setDeals, triggerConfetti]
  );

  return { createNewConcertCampaign, createNewFlashDeal };
}
