"use client";

import { useCallback, useEffect, type Dispatch, type SetStateAction } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ConcertEvent, FlashDealItem, LiveFeedNotification, OrderRecord, SystemTelemetry, UserSession } from "@/lib/types";
import { generateUUID } from "@/lib/utils";
import type { HuntingSession } from "./flash-context-types";

type Setter<T> = Dispatch<SetStateAction<T>>;

export function useDemoHunting({ deals, events, getUserPurchasedCount, hunting, setHunting, setDeals, setEvents, setOrders, setLiveFeed, setTelemetry, telemetry, triggerConfetti, user }: {
  deals: FlashDealItem[];
  events: ConcertEvent[];
  getUserPurchasedCount: (targetId: string) => number;
  hunting: HuntingSession | null;
  setHunting: Setter<HuntingSession | null>;
  setDeals: Setter<FlashDealItem[]>;
  setEvents: Setter<ConcertEvent[]>;
  setOrders: Setter<OrderRecord[]>;
  setLiveFeed: Setter<LiveFeedNotification[]>;
  setTelemetry: Setter<SystemTelemetry>;
  triggerConfetti: () => void;
  user: UserSession | null;
  telemetry: SystemTelemetry;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const startHuntFlow = useCallback(
    ({
      itemType,
      targetId,
      zoneId,
      selectedSeats,
      quantity,
    }: {
      itemType: "CONCERT_TICKET" | "FLASH_PRODUCT";
      targetId: string;
      zoneId?: string;
      selectedSeats?: string[];
      quantity: number;
    }) => {
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      // 1. Check Database Circuit Breaker (Section 5.7)
      if (telemetry.circuitBreakerState === "OPEN") {
        setHunting({
          active: true,
          step: "REJECTED",
          itemType,
          targetId,
          zoneId,
          quantity,
          title: "Cầu chì bảo vệ Database đang mở (Circuit Breaker OPEN)",
          subtitle: "PostgreSQL Latency > 500ms",
          unitPrice: 0,
          image: "/images/waiting-room-mascot.jpg",
          idempotencyKey: generateUUID(),
          queuePosition: 0,
          initialQueuePosition: 0,
          rejectCode: "HTTP 503 · CIRCUIT_BREAKER_OPEN",
          rejectReason:
            "Hệ thống đang quá tải cục bộ tại tầng Database, vui lòng thử lại sau 30 giây (hoặc đóng cầu chì trên thanh Mô phỏng).",
        });
        return;
      }

      if (itemType === "CONCERT_TICKET") {
        const evt = events.find((e) => e.id === targetId);
        const zone = evt?.zones.find((z) => z.id === zoneId) || evt?.zones[0];
        if (!evt || !zone) return;

        const alreadyBought = getUserPurchasedCount(evt.id);
        if (alreadyBought + quantity > evt.maxQuotaPerUser) {
          setHunting({
            active: true,
            step: "REJECTED",
            itemType,
            targetId,
            zoneId: zone.id,
            quantity,
            title: evt.title,
            subtitle: `${zone.name} (x${quantity})`,
            unitPrice: zone.price,
            image: evt.bannerImage,
            idempotencyKey: generateUUID(),
            queuePosition: 0,
            initialQueuePosition: 0,
            rejectCode: "LUA RETURN -1 · QUOTA_EXCEEDED",
            rejectReason: `Quy tắc Purchase Quota: Mỗi định danh (${user.phone}) chỉ được mua tối đa ${evt.maxQuotaPerUser} vé cho sự kiện này (Đã giữ/mua ${alreadyBought} vé).`,
          });
          return;
        }

        if (zone.redisStock < quantity) {
          setHunting({
            active: true,
            step: "REJECTED",
            itemType,
            targetId,
            zoneId: zone.id,
            quantity,
            title: evt.title,
            subtitle: `${zone.name}`,
            unitPrice: zone.price,
            image: evt.bannerImage,
            idempotencyKey: generateUUID(),
            queuePosition: 0,
            initialQueuePosition: 0,
            rejectCode: "HTTP 400 · REDIS_STOCK_ZERO (1.8ms)",
            rejectReason:
              "Hạng vé này vừa hết sạch trong kho Redis! Vui lòng chọn khu vực ghế khác hoặc chờ vé hoàn kho sau 10 phút.",
          });
          return;
        }

        const startQueue =
          telemetry.trafficMode === "NORMAL"
            ? Math.floor(420 + Math.random() * 380)
            : Math.floor(1150 + Math.random() * 600);

        setHunting({
          active: true,
          step: "ANTI_BOT",
          itemType,
          targetId,
          zoneId: zone.id,
          selectedSeats,
          quantity,
          title: evt.title,
          subtitle: `${zone.name} · ${
            selectedSeats && selectedSeats.length > 0
              ? `Ghế: ${selectedSeats.join(", ")}`
              : `Số lượng: ${quantity} vé`
          }`,
          unitPrice: zone.price,
          image: evt.bannerImage,
          idempotencyKey: generateUUID(),
          queuePosition: startQueue,
          initialQueuePosition: startQueue,
        });
      } else {
        const deal = deals.find((d) => d.id === targetId);
        if (!deal) return;

        const alreadyBought = getUserPurchasedCount(deal.id);
        if (alreadyBought + quantity > deal.maxQuotaPerUser) {
          setHunting({
            active: true,
            step: "REJECTED",
            itemType,
            targetId,
            quantity,
            title: deal.title,
            subtitle: deal.brand,
            unitPrice: deal.flashPrice,
            image: deal.image,
            idempotencyKey: generateUUID(),
            queuePosition: 0,
            initialQueuePosition: 0,
            rejectCode: "LUA RETURN -1 · SISMEMBER_DUPLICATE_USER",
            rejectReason: `Redis Lua Script từ chối: Mỗi tài khoản chỉ được săn tối đa ${deal.maxQuotaPerUser} suất sản phẩm Flash Sale này!`,
          });
          return;
        }

        if (deal.redisStock < quantity) {
          setHunting({
            active: true,
            step: "REJECTED",
            itemType,
            targetId,
            quantity,
            title: deal.title,
            subtitle: deal.brand,
            unitPrice: deal.flashPrice,
            image: deal.image,
            idempotencyKey: generateUUID(),
            queuePosition: 0,
            initialQueuePosition: 0,
            rejectCode: "HTTP 400 · SOLD_OUT_IN_2MS",
            rejectReason: "Sản phẩm Flash Sale đã hết hàng trên Redis! Zero Overselling được đảm bảo tuyệt đối.",
          });
          return;
        }

        const startQueue =
          telemetry.trafficMode === "NORMAL"
            ? Math.floor(310 + Math.random() * 290)
            : Math.floor(980 + Math.random() * 520);

        setHunting({
          active: true,
          step: "ANTI_BOT",
          itemType,
          targetId,
          quantity,
          title: deal.title,
          subtitle: `${deal.brand} · Giá Flash Sale`,
          unitPrice: deal.flashPrice,
          image: deal.image,
          idempotencyKey: generateUUID(),
          queuePosition: startQueue,
          initialQueuePosition: startQueue,
        });
      }
    },
    [deals, events, getUserPurchasedCount, pathname, router, setHunting, telemetry.circuitBreakerState, telemetry.trafficMode, user]
  );

  const huntStep = hunting?.step;
  useEffect(() => {
    if (huntStep !== "WAITING_ROOM") return;

    const timer = setInterval(() => {
      setHunting((prev) => {
        if (!prev || prev.step !== "WAITING_ROOM") return prev;
        const stepDrop = Math.floor(260 + Math.random() * 190);
        const nextPos = Math.max(0, prev.queuePosition - stepDrop);
        if (nextPos === 0) {
          return { ...prev, queuePosition: 0, step: "REDIS_LUA_LOCK" };
        }
        return { ...prev, queuePosition: nextPos };
      });
    }, 520);

    return () => clearInterval(timer);
  }, [huntStep, setHunting]);

  useEffect(() => {
    if (!user || !hunting || hunting.step !== "REDIS_LUA_LOCK") return;

    const timeout = setTimeout(() => {
      const newOrderId = `ORD-2026-${Math.floor(10000 + Math.random() * 89999)}`;
      const latency = Number((1.6 + Math.random() * 1.5).toFixed(1));

      if (hunting.itemType === "CONCERT_TICKET") {
        const evt = events.find((e) => e.id === hunting.targetId);
        const zone = evt?.zones.find((z) => z.id === hunting.zoneId);
        setEvents((prev) =>
          prev.map((e) =>
            e.id !== hunting.targetId
              ? e
              : {
                  ...e,
                  zones: e.zones.map((z) =>
                    z.id !== hunting.zoneId
                      ? z
                      : { ...z, redisStock: Math.max(0, z.redisStock - hunting.quantity) }
                  ),
                }
          )
        );

        const seatCodes =
          hunting.selectedSeats && hunting.selectedSeats.length > 0
            ? hunting.selectedSeats
            : Array.from({ length: hunting.quantity }, (_, idx) => {
                const rowChar = ["A", "B", "C", "D"][idx % 4];
                const num = String(Math.floor(1 + Math.random() * 12)).padStart(2, "0");
                return `${zone?.code || "VIP"} · Hàng ${rowChar}-${num}`;
              });

        const newOrder: OrderRecord = {
          id: newOrderId,
          customerId: user.id,
          idempotencyKey: hunting.idempotencyKey,
          itemType: "CONCERT_TICKET",
          targetId: hunting.targetId,
          zoneId: hunting.zoneId,
          title: hunting.title,
          subtitle: hunting.subtitle,
          image: hunting.image,
          quantity: hunting.quantity,
          unitPrice: hunting.unitPrice,
          totalAmount: hunting.unitPrice * hunting.quantity,
          status: "PENDING_PAYMENT",
          createdAt: "Vừa xong (HTTP 202 Accepted)",
          holdSecondsLeft: 600,
          redisLatencyMs: latency,
          queuePositionJoined: hunting.initialQueuePosition,
          seatCodes,
          gate: "CỔNG FAST-TRACK A1",
          venue: evt?.venue || "SVĐ Quốc Gia",
          eventDate: evt?.eventDate || "20/12/2026 · 19:00",
          duplicateAttemptsBlocked: 0,
        };
        setOrders((prev) => [newOrder, ...prev]);
      } else {
        setDeals((prev) =>
          prev.map((d) =>
            d.id !== hunting.targetId
              ? d
              : { ...d, redisStock: Math.max(0, d.redisStock - hunting.quantity) }
          )
        );

        const newOrder: OrderRecord = {
          id: newOrderId,
          customerId: user.id,
          idempotencyKey: hunting.idempotencyKey,
          itemType: "FLASH_PRODUCT",
          targetId: hunting.targetId,
          title: hunting.title,
          subtitle: hunting.subtitle,
          image: hunting.image,
          quantity: hunting.quantity,
          unitPrice: hunting.unitPrice,
          totalAmount: hunting.unitPrice * hunting.quantity,
          status: "PENDING_PAYMENT",
          createdAt: "Vừa xong (HTTP 202 Accepted)",
          holdSecondsLeft: 600,
          redisLatencyMs: latency,
          queuePositionJoined: hunting.initialQueuePosition,
          duplicateAttemptsBlocked: 0,
        };
        setOrders((prev) => [newOrder, ...prev]);
      }

      triggerConfetti();
      setLiveFeed((feed) => [
        {
          id: generateUUID(),
          userMasked: "ban_vua_san***",
          action: `vừa khóa kho Redis thành công (${hunting.quantity} suất)`,
          itemName: hunting.title,
          latencyMs: latency,
          timestamp: "Vừa xong",
          type: hunting.itemType === "CONCERT_TICKET" ? "TICKET" : "DEAL",
        },
        ...feed.slice(0, 7),
      ]);

      setHunting((prev) =>
        prev
          ? {
              ...prev,
              step: "SUCCESS_LOCKED",
              lockedOrderId: newOrderId,
            }
          : null
      );
    }, 900);

    return () => clearTimeout(timeout);
  }, [events, hunting, setDeals, setEvents, setHunting, setLiveFeed, setOrders, triggerConfetti, user]);

  const completeAntiBotChallenge = useCallback((simulateBotFail?: boolean) => {
    if (simulateBotFail) {
      setHunting((prev) =>
        prev
          ? {
              ...prev,
              step: "REJECTED",
              rejectCode: "HTTP 403 · ANTI_SCALPING_BLACKLIST_24H",
              rejectReason:
                "Phát hiện hành vi Bot đầu cơ vé (Time-to-click = 8ms < ngưỡng người thật 1.5s & IP Velocity > 10 req/s). Đã chặn IP trong 24h!",
            }
          : null
      );
      setTelemetry((t) => ({ ...t, blockedBotRequests: t.blockedBotRequests + 1 }));
      return;
    }

    setHunting((prev) => (prev ? { ...prev, step: "WAITING_ROOM" } : null));
  }, [setHunting, setTelemetry]);

  const closeHuntModal = useCallback(() => {
    setHunting(null);
  }, [setHunting]);

  return { startHuntFlow, completeAntiBotChallenge, closeHuntModal };
}
