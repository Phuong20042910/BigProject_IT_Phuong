"use client";

import { usePathname, useRouter } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  CONCERT_EVENTS,
  DEMO_USERS,
  FLASH_DEALS,
  GOLDEN_VOUCHERS,
  INITIAL_BLACKLISTED_IPS,
  INITIAL_GATE_SCAN_LOGS,
  INITIAL_LIVE_FEED,
  INITIAL_ORDERS,
  INITIAL_ORPHAN_TRANSACTIONS,
<<<<<<< HEAD
} from "@/data/mock-data";
=======
  INITIAL_WEBHOOK_LOGS,
} from "@/lib/mock-data";
>>>>>>> origin/main
import {
  AttendeeInfo,
  BlacklistedIpEntry,
  ConcertEvent,
  FlashDealItem,
  GateScanLog,
  LiveFeedNotification,
  OrderRecord,
  OrphanTransaction,
  PaymentMethod,
  SystemTelemetry,
  UserSession,
  VatInvoiceInfo,
  UserProfile,
  VoucherItem,
  WebhookIpnLog,
} from "@/lib/types";
<<<<<<< HEAD
import { INITIAL_VOUCHERS, quoteVoucher, type DemoVoucher } from "@/features/vouchers/demo-vouchers";
import { DEMO_CUSTOMER_ID, readDemoProfileName, saveDemoProfileName } from "@/features/auth/demo-auth";
=======
import { INITIAL_VOUCHERS, quoteCheckoutVoucher, type DemoVoucher } from "@/lib/demo-vouchers";
import { DEMO_CUSTOMER_ID, readDemoProfileName, saveDemoProfileName } from "@/lib/demo-auth";
>>>>>>> origin/main
import { generateUUID } from "@/lib/utils";

export interface ToastNotice {
  id: string;
  title: string;
  description: string;
  tone: "success" | "warning" | "danger" | "info";
}

export interface HuntingSession {
  active: boolean;
  step: "ANTI_BOT" | "WAITING_ROOM" | "REDIS_LUA_LOCK" | "SUCCESS_LOCKED" | "REJECTED";
  itemType: "CONCERT_TICKET" | "FLASH_PRODUCT";
  targetId: string;
  zoneId?: string;
  selectedSeats?: string[];
  quantity: number;
  title: string;
  subtitle: string;
  unitPrice: number;
  image: string;
  idempotencyKey: string;
  queuePosition: number;
  initialQueuePosition: number;
  rejectReason?: string;
  rejectCode?: string;
  lockedOrderId?: string;
}

interface FlashContextValue {
  themeMode: "dark" | "daylight";
  toggleThemeMode: () => void;
  user: UserSession | null;
  loginUser: (session: UserSession) => void;
  logoutUser: () => void;
  updateProfileName: (name: string) => boolean;
  simulationMode: boolean;
  toggleSimulationMode: (force?: boolean) => void;
  currentUser: UserProfile;
  switchUserPersona: (userId: string) => void;
  verifyPhoneAndEkyc: (phone: string) => void;

  events: ConcertEvent[];
  deals: FlashDealItem[];
  goldenVouchers: VoucherItem[];
  claimedVouchers: string[];
  remindedIds: string[];
  orders: OrderRecord[];
  vouchers: DemoVoucher[];
  createVoucher: (voucher: Omit<DemoVoucher, "published">) => void;
  setVoucherPublished: (code: string, published: boolean) => void;
  orphans: OrphanTransaction[];
  webhookLogs: WebhookIpnLog[];
  blacklistedIps: BlacklistedIpEntry[];
  gateLogs: GateScanLog[];
  telemetry: SystemTelemetry;
  liveFeed: LiveFeedNotification[];
  toasts: ToastNotice[];
  hunting: HuntingSession | null;
  confettiBurstKey: number;

  dismissToast: (id: string) => void;
  pushToast: (t: Omit<ToastNotice, "id">) => void;
  triggerConfetti: () => void;

  /** Voucher & Reminder actions */
  claimVoucher: (code: string) => void;
  toggleReminder: (itemId: string, title: string) => void;

  /** Initiate ticket/deal purchase flow */
  startHuntFlow: (params: {
    itemType: "CONCERT_TICKET" | "FLASH_PRODUCT";
    targetId: string;
    zoneId?: string;
    selectedSeats?: string[];
    quantity: number;
  }) => void;
  completeAntiBotChallenge: (simulateBotFail?: boolean) => void;
  closeHuntModal: () => void;

  /** Order Hold, Idempotent Payment, Cancel, Transfer & Check-in actions */
  completePayment: (
    orderId: string,
    method: PaymentMethod,
    extras?: {
      attendee?: AttendeeInfo;
      vatInfo?: VatInvoiceInfo;
      voucherCode?: string;
    }
  ) => void;
  cancelOrderHold: (orderId: string) => void;
  transferTicket: (orderId: string, recipientEmail: string, recipientPhone: string) => void;
  checkInTicket: (
    orderId: string,
    gate: string
  ) => { ok: boolean; message: string; order?: OrderRecord };
  simulateDuplicatePaymentSpam: (orderId: string) => void;
  forceExpireOrderHold: (orderId: string) => void;

  /** Gate QR Check-in Scanner actions */
  scanTicketAtGate: (mode: "VALID_OWN" | "EXPIRED_SCREENSHOT" | "DUPLICATE_ENTRY" | "FORGED_HMAC", customOrderId?: string) => GateScanLog;

  /** Admin & SRE Simulation Controls */
  setTrafficMode: (mode: SystemTelemetry["trafficMode"]) => void;
  toggleFeatureDegradation: (force?: boolean) => void;
  setCircuitBreakerState: (state: SystemTelemetry["circuitBreakerState"]) => void;
  prewarmRedisStock: () => void;
  reconcileOrphanTransactions: () => void;
  replayWebhookLog: (logId: string) => void;
  banIpAddress: (ip: string, reason: string) => void;
  unbanIpAddress: (ip: string) => void;
  createNewConcertCampaign: (payload: {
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
  }) => string;
  createNewFlashDeal: (payload: {
    title: string;
    brand: string;
    category: FlashDealItem["category"];
    originalPrice: number;
    flashPrice: number;
    initialStock: number;
    maxQuota: number;
  }) => string;
  getUserPurchasedCount: (targetId: string) => number;
}

const FlashContext = createContext<FlashContextValue | null>(null);

export function FlashProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeMode] = useState<"dark" | "daylight">("daylight");
  const [user, setUser] = useState<UserSession | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [simulationMode, setSimulationMode] = useState<boolean>(false);
  const [events, setEvents] = useState<ConcertEvent[]>(CONCERT_EVENTS);
  const [deals, setDeals] = useState<FlashDealItem[]>(FLASH_DEALS);
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    INITIAL_ORDERS.map((order) => ({ ...order, customerId: DEMO_CUSTOMER_ID }))
  );
  const [vouchers, setVouchers] = useState(INITIAL_VOUCHERS);
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEMO_USERS[0]);
  const [goldenVouchers, setGoldenVouchers] = useState<VoucherItem[]>(GOLDEN_VOUCHERS);
  const [claimedVouchers, setClaimedVouchers] = useState<string[]>(["CONCERT300K"]);
  const [remindedIds, setRemindedIds] = useState<string[]>(["fd-keychron"]);
  const [orphans, setOrphans] = useState<OrphanTransaction[]>(INITIAL_ORPHAN_TRANSACTIONS);
  const [webhookLogs, setWebhookLogs] = useState<WebhookIpnLog[]>(INITIAL_WEBHOOK_LOGS);
  const [blacklistedIps, setBlacklistedIps] = useState<BlacklistedIpEntry[]>(INITIAL_BLACKLISTED_IPS);
  const [gateLogs, setGateLogs] = useState<GateScanLog[]>(INITIAL_GATE_SCAN_LOGS);
  const [liveFeed, setLiveFeed] = useState<LiveFeedNotification[]>(INITIAL_LIVE_FEED);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [hunting, setHunting] = useState<HuntingSession | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);

  const [telemetry, setTelemetry] = useState<SystemTelemetry>({
    currentRps: 7420,
    p99LatencyMs: 4.3,
    redisLuaAvgMs: 1.9,
    rabbitMqDepth: 640,
    workerBatchRate: 450,
    cpuPercent: 54,
    dbPoolPercent: 42,
    dbLatencyMs: 18,
    oversoldCount: 0,
    blockedBotRequests: 14820,
    waitingRoomCount: 1850,
    leakyBucketRate: 500,
    featureDegradationActive: false,
    circuitBreakerState: "CLOSED",
    trafficMode: "NORMAL",
  });

  const triggerConfetti = useCallback(() => {
    setConfettiBurstKey((prev) => prev + 1);
  }, []);

  const pushToast = useCallback((t: Omit<ToastNotice, "id">) => {
    const id = generateUUID();
    setToasts((prev) => [{ ...t, id }, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loginUser = useCallback(
    (session: UserSession) => {
      setHunting(null);
      let fullName = session.fullName;
      try {
        fullName = readDemoProfileName(session);
      } catch {
        // The account can still sign in when local storage is unavailable.
      }
      setUser({ ...session, fullName });
      pushToast({
        title: `Đăng nhập thành công (${fullName})`,
        description: `Vai trò hiện tại: ${
          session.role === "ORGANIZER_ADMIN"
            ? "Quản trị Sự kiện & SRE"
            : session.role === "GATEKEEPER"
            ? "Nhân viên Soát vé"
            : "Khách hàng đã xác thực OTP"
        }`,
        tone: "success",
      });
    },
    [pushToast]
  );

  function updateProfileName(name: string) {
    const fullName = name.trim();
    if (!user || !fullName || fullName.length > 100) return false;
    try {
      saveDemoProfileName(user, fullName);
    } catch {
      return false;
    }
    setUser({ ...user, fullName });
    return true;
  }

  const logoutUser = useCallback(() => {
    setHunting(null);
    setUser(null);
    pushToast({
      title: "Đã đăng xuất tài khoản",
      description: "Vui lòng đăng nhập lại để tiếp tục đặt vé hoặc quản trị.",
      tone: "info",
    });
  }, [pushToast]);

  const toggleSimulationMode = useCallback(
    (force?: boolean) => {
      setSimulationMode((prev) => {
        const next = force !== undefined ? force : !prev;
        pushToast({
          title: next ? "Đã bật Chế độ Kiểm thử / QA" : "Đã tắt Chế độ Kiểm thử",
          description: next
            ? "Thanh mô phỏng tải & các nút QA đã được hiển thị."
            : "Giao diện đã chuyển về chế độ Doanh nghiệp Production.",
          tone: "info",
        });
        return next;
      });
    },
    [pushToast]
  );

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => {
      const next = prev === "dark" ? "daylight" : "dark";
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("theme-dark", next === "dark");
      }
      return next;
    });
  }, []);

  const switchUserPersona = useCallback(
    (userId: string) => {
      const found = DEMO_USERS.find((u) => u.id === userId);
      if (!found) return;
      setCurrentUser(found);
      pushToast({
        title: `👤 Đã chuyển sang tài khoản: ${found.fullName}`,
        description: `Vai trò: ${found.memberTier} · Trạng thái SĐT/eKYC: ${
          found.phoneVerified ? "Đã xác thực" : "Chưa xác thực"
        }`,
        tone: "info",
      });
    },
    [pushToast]
  );

  const verifyPhoneAndEkyc = useCallback(
    (phone: string) => {
      setCurrentUser((prev) => ({
        ...prev,
        phone: phone || "0988123456",
        phoneVerified: true,
        ekycVerified: true,
        trustScore: 98,
        role: prev.role === "UNVERIFIED_BUYER" ? "VIP_BUYER" : prev.role,
        memberTier: "DIAMOND HUNTER",
      }));
      triggerConfetti();
      pushToast({
        title: "✅ Định danh SĐT OTP & eKYC hoàn tất!",
        description:
          "Tài khoản của bạn đã mở khóa hạn mức Purchase Quota để săn vé Concert & Siêu Flash Sale!",
        tone: "success",
      });
    },
    [pushToast, triggerConfetti]
  );

  const claimVoucher = useCallback(
    (code: string) => {
      if (claimedVouchers.includes(code)) {
        pushToast({
          title: "Mã ưu đãi đã nằm trong Ví của bạn!",
          description: `Bạn có thể áp dụng mã ${code} ngay tại bước Thanh toán đơn hàng.`,
          tone: "info",
        });
        return;
      }
      if (!goldenVouchers.some((voucher) => voucher.code === code && voucher.redisStock > 0)) return;
      setGoldenVouchers((prev) =>
        prev.map((v) =>
          v.code === code && v.redisStock > 0 ? { ...v, redisStock: v.redisStock - 1 } : v
        )
      );
      setClaimedVouchers((prev) => [...prev, code]);
      triggerConfetti();
      pushToast({
        title: `🎉 Đã cướp mã ${code} thành công trong 1.4ms!`,
        description: "Redis Lua đã trừ tồn kho Coupon và lưu mã vào Ví Voucher của bạn.",
        tone: "success",
      });
    },
    [claimedVouchers, goldenVouchers, pushToast, triggerConfetti]
  );

  const toggleReminder = useCallback(
    (itemId: string, title: string) => {
      setRemindedIds((prev) => {
        const exists = prev.includes(itemId);
        pushToast({
          title: exists ? "🔕 Đã tắt nhắc lịch mở bán" : "🔔 Đã bật nhắc lịch trước giờ mở bán 5 phút!",
          description: exists
            ? `Đã hủy thông báo cho ${title}`
            : `Hệ thống sẽ bắn SMS/Push cho ${currentUser.phone} trước khi mở cổng ${title}.`,
          tone: exists ? "info" : "success",
        });
        return exists ? prev.filter((x) => x !== itemId) : [...prev, itemId];
      });
    },
    [currentUser.phone, pushToast]
  );

  const getUserPurchasedCount = useCallback(
    (targetId: string) => {
      return orders
        .filter(
          (o) =>
            o.customerId === user?.id &&
            o.targetId === targetId &&
            (o.status === "PAID" || o.status === "PENDING_PAYMENT")
        )
        .reduce((sum, o) => sum + o.quantity, 0);
    },
    [orders, user?.id]
  );

  // Tick 10-minute (600s) hold countdown every second & auto-rollback expired holds to Redis!
  useEffect(() => {
    const timer = setInterval(() => {
      setOrders((prevOrders) => {
        let changed = false;
        const nextOrders = prevOrders.map((ord) => {
          if (ord.status !== "PENDING_PAYMENT") return ord;
          changed = true;
          if (ord.holdSecondsLeft <= 1) {
            if (ord.itemType === "CONCERT_TICKET" && ord.zoneId) {
              setEvents((evts) =>
                evts.map((e) =>
                  e.id !== ord.targetId
                    ? e
                    : {
                        ...e,
                        zones: e.zones.map((z) =>
                          z.id !== ord.zoneId
                            ? z
                            : {
                                ...z,
                                redisStock: Math.min(z.initialStock, z.redisStock + ord.quantity),
                              }
                        ),
                      }
                )
              );
            } else {
              setDeals((dls) =>
                dls.map((d) =>
                  d.id !== ord.targetId
                    ? d
                    : {
                        ...d,
                        redisStock: Math.min(d.initialStock, d.redisStock + ord.quantity),
                      }
                )
              );
            }

            setLiveFeed((feed) => [
              {
                id: generateUUID(),
                userMasked: "RabbitMQ Delayed Queue",
                action: `hoàn kho +${ord.quantity} suất do hết hạn 10p`,
                itemName: ord.title,
                latencyMs: 1.5,
                timestamp: "Vừa xong",
                type: "ROLLBACK",
              },
              ...feed.slice(0, 7),
            ]);

            return {
              ...ord,
              holdSecondsLeft: 0,
              status: "EXPIRED_CANCELLED" as const,
            };
          }
          return {
            ...ord,
            holdSecondsLeft: ord.holdSecondsLeft - 1,
          };
        });
        return changed ? nextOrders : prevOrders;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Live background telemetry jitter
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry((prev) => {
        const baseRps =
          prev.trafficMode === "NORMAL"
            ? 7400
            : prev.trafficMode === "PEAK_FLASH_OPEN"
            ? 12800
            : 16400;
        const jitter = Math.floor((Math.random() - 0.48) * 620);
        const rps = Math.max(1200, baseRps + jitter);

        const cpu =
          prev.trafficMode === "NORMAL"
            ? Math.min(75, Math.max(42, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 5)))
            : prev.trafficMode === "PEAK_FLASH_OPEN"
            ? Math.min(89, Math.max(76, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 4)))
            : Math.min(98, Math.max(91, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 3)));

        const p99 =
          prev.circuitBreakerState === "OPEN"
            ? 540
            : prev.trafficMode === "NORMAL"
            ? Number((3.8 + Math.random() * 2.1).toFixed(1))
            : Number((8.4 + Math.random() * 5.2).toFixed(1));

        return {
          ...prev,
          currentRps: rps,
          cpuPercent: cpu,
          p99LatencyMs: p99,
          rabbitMqDepth: Math.max(
            120,
            prev.rabbitMqDepth + Math.floor((Math.random() - 0.48) * 140)
          ),
          blockedBotRequests: prev.blockedBotRequests + Math.floor(Math.random() * 19),
          waitingRoomCount:
            prev.trafficMode === "NORMAL"
              ? Math.max(250, prev.waitingRoomCount + Math.floor((Math.random() - 0.5) * 90))
              : Math.max(4800, prev.waitingRoomCount + Math.floor((Math.random() - 0.45) * 350)),
        };
      });
    }, 1600);
    return () => clearInterval(interval);
  }, []);

  const setTrafficMode = useCallback(
    (mode: SystemTelemetry["trafficMode"]) => {
      setTelemetry((prev) => ({
        ...prev,
        trafficMode: mode,
        featureDegradationActive: mode === "EXTREME_OVERLOAD" ? true : prev.featureDegradationActive,
        cpuPercent: mode === "EXTREME_OVERLOAD" ? 93 : mode === "PEAK_FLASH_OPEN" ? 82 : 52,
        dbPoolPercent: mode === "EXTREME_OVERLOAD" ? 88 : mode === "PEAK_FLASH_OPEN" ? 71 : 42,
      }));
      if (mode === "EXTREME_OVERLOAD") {
        pushToast({
          title: "⚡ Tự động kích hoạt Hạ tải chủ động (Graceful Degradation)",
          description:
            "CPU >= 90%: Tạm ẩn Gợi ý sản phẩm & Bình luận để dành 100% tài nguyên cho Checkout & Redis Lua!",
          tone: "warning",
        });
      } else if (mode === "PEAK_FLASH_OPEN") {
        pushToast({
          title: "🔥 Mô phỏng Giờ Vàng Mở Bán (> 12.000 RPS)",
          description:
            "Phòng chờ ảo Virtual Waiting Room (Redis ZSET FIFO) đang điều tiết 500 user/giây.",
          tone: "info",
        });
      }
    },
    [pushToast]
  );

  const toggleFeatureDegradation = useCallback(
    (force?: boolean) => {
      setTelemetry((prev) => {
        const nextVal = force !== undefined ? force : !prev.featureDegradationActive;
        pushToast({
          title: nextVal
            ? "🛡️ Đã bật Cắt tỉa tính năng phụ (Feature Degradation)"
            : "✅ Đã khôi phục toàn bộ tính năng phụ",
          description: nextVal
            ? "Đã tắt Reviews, Recommendations & Push Notifications để ưu tiên luồng Thanh toán."
            : "Reviews & Gợi ý cá nhân hóa đã hoạt động trở lại trên Storefront.",
          tone: nextVal ? "warning" : "success",
        });
        return { ...prev, featureDegradationActive: nextVal };
      });
    },
    [pushToast]
  );

  const setCircuitBreakerState = useCallback(
    (state: SystemTelemetry["circuitBreakerState"]) => {
      setTelemetry((prev) => ({
        ...prev,
        circuitBreakerState: state,
        dbLatencyMs: state === "OPEN" ? 620 : state === "HALF_OPEN" ? 240 : 18,
      }));
      pushToast({
        title:
          state === "OPEN"
            ? "🚨 Cầu chì Database chuyển sang OPEN!"
            : state === "HALF_OPEN"
            ? "⚠️ Cầu chì Database chuyển sang HALF-OPEN"
            : "🟢 Cầu chì Database CLOSED (Bình thường)",
        description:
          state === "OPEN"
            ? "Độ trễ PostgreSQL > 500ms: API Gateway tạm ngắt nhận đơn mới trong 30s để bảo vệ DB."
            : "Hệ thống tiếp nhận và xử lý đơn hàng bình thường.",
        tone: state === "OPEN" ? "danger" : state === "HALF_OPEN" ? "warning" : "success",
      });
    },
    [pushToast]
  );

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
    [deals, events, getUserPurchasedCount, pathname, router, telemetry.circuitBreakerState, telemetry.trafficMode, user]
  );

  useEffect(() => {
    if (!hunting || hunting.step !== "WAITING_ROOM") return;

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
  }, [hunting?.step]);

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
  }, [events, hunting, triggerConfetti, user]);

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
  }, []);

  const closeHuntModal = useCallback(() => {
    setHunting(null);
  }, []);

  function createVoucher(voucher: Omit<DemoVoucher, "published">) {
    if (user?.role !== "ORGANIZER_ADMIN") return;
    setVouchers((current) => current.some((item) => item.code === voucher.code)
      ? current
      : [{ ...voucher, published: false }, ...current]);
  }

  function setVoucherPublished(code: string, published: boolean) {
    if (user?.role !== "ORGANIZER_ADMIN") return;
    setVouchers((current) => current.map((voucher) => voucher.code === code ? { ...voucher, published } : voucher));
  }

  const completePayment = useCallback(
    (
      orderId: string,
      method: PaymentMethod,
      extras?: {
        attendee?: AttendeeInfo;
        vatInfo?: VatInvoiceInfo;
        voucherCode?: string;
      }
    ) => {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId) return ord;
          if (ord.status === "PAID") {
            pushToast({
              title: "🛡️ Idempotency Key chặn thanh toán trùng!",
              description: `Key ${ord.idempotencyKey.slice(0, 12)}... đã tồn tại trên Redis (TTL 5m). Trả về kết quả cũ trong 1.1ms, không trừ tiền lần 2!`,
              tone: "info",
            });
            return {
              ...ord,
              duplicateAttemptsBlocked: ord.duplicateAttemptsBlocked + 1,
            };
          }
          if (ord.status !== "PENDING_PAYMENT") return ord;

          let discount = 0;
          if (extras?.voucherCode) {
            const quote = quoteCheckoutVoucher(extras.voucherCode, vouchers, goldenVouchers, claimedVouchers, prev, ord, Date.now());
            if ("error" in quote) {
              pushToast({ title: "Chưa thể thanh toán", description: quote.error, tone: "warning" });
              return ord;
            }
            discount = quote.discount;
          }
          const finalTotal = Math.max(0, ord.totalAmount - discount);

          triggerConfetti();
          pushToast({
            title: "🎉 Thanh toán thành công & Phát hành E-Ticket!",
            description: `Xác nhận đơn ${ord.id}. Vé điện tử Hologram đã sẵn sàng trong Ví vé của bạn!`,
            tone: "success",
          });

          setWebhookLogs((logs) => [
            {
              id: `wh-${Date.now().toString().slice(-4)}`,
              receivedAt: new Date().toTimeString().slice(0, 8),
              gateway: method === "MOMO_WALLET" ? "MoMo" : method === "ZALOPAY" ? "ZaloPay" : "VNPay",
              orderId: ord.id,
              idempotencyKey: ord.idempotencyKey,
              amount: ord.totalAmount,
              hmacVerified: true,
              httpStatus: 200,
              processingMs: 2.9,
              resultNote: "Webhook IPN hợp lệ · Chốt đơn PAID & phát hành E-Ticket QR động",
              replayCount: 0,
              rawPayload: {
                txnRef: ord.id,
                amount: ord.totalAmount,
                method,
                status: "SUCCESS_00",
                hmacSha512: "verified_98af21c0...44e1",
              },
            },
            ...logs,
          ]);

          return {
            ...ord,
            status: "PAID",
            paymentMethod: method,
            paidAt: "Vừa xong (Webhook IPN Verified)",
            holdSecondsLeft: 0,
            qrTokenSeed: `FS-PAID-${ord.id}-${Date.now().toString().slice(-4)}`,
            ticketStatus: "UNUSED",
            attendee: extras?.attendee || ord.attendee,
            vatInfo: extras?.vatInfo || ord.vatInfo,
            voucherCode: extras?.voucherCode || ord.voucherCode,
            discountAmount: discount,
            totalAmount: finalTotal,
          };
        })
      );
    },
    [claimedVouchers, goldenVouchers, pushToast, triggerConfetti, vouchers]
  );

  const cancelOrderHold = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId || ord.status !== "PENDING_PAYMENT") return ord;

          if (ord.itemType === "CONCERT_TICKET" && ord.zoneId) {
            setEvents((evts) =>
              evts.map((e) =>
                e.id !== ord.targetId
                  ? e
                  : {
                      ...e,
                      zones: e.zones.map((z) =>
                        z.id !== ord.zoneId
                          ? z
                          : {
                              ...z,
                              redisStock: Math.min(z.initialStock, z.redisStock + ord.quantity),
                            }
                      ),
                    }
              )
            );
          } else {
            setDeals((dls) =>
              dls.map((d) =>
                d.id !== ord.targetId
                  ? d
                  : {
                      ...d,
                      redisStock: Math.min(d.initialStock, d.redisStock + ord.quantity),
                    }
              )
            );
          }

          return {
            ...ord,
            holdSecondsLeft: 0,
            status: "EXPIRED_CANCELLED",
          };
        })
      );

      pushToast({
        title: "Đã hủy giữ chỗ & hoàn vé về kho",
        description: `Đơn ${orderId} đã được hủy chủ động, tồn kho và hạn mức mua đã được giải phóng.`,
        tone: "info",
      });
    },
    [pushToast]
  );

  const transferTicket = useCallback(
    (orderId: string, recipientEmail: string, recipientPhone: string) => {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId || ord.status !== "PAID") return ord;
          return {
            ...ord,
            ticketStatus: "TRANSFERRED",
            transferredTo: `${recipientEmail} (${recipientPhone})`,
            qrTokenSeed: `FS-TRF-${ord.id}-${Date.now().toString().slice(-4)}`,
          };
        })
      );
      pushToast({
        title: "Chuyển nhượng vé chính chủ thành công",
        description: `Vé ${orderId} đã được chuyển cho ${recipientEmail}. Mã QR cũ đã bị vô hiệu hóa.`,
        tone: "success",
      });
    },
    [pushToast]
  );

  const checkInTicket = useCallback(
    (orderId: string, gate: string) => {
      const target = orders.find(
        (o) => o.id.toLowerCase() === orderId.trim().toLowerCase()
      );
      if (!target) {
        return { ok: false, message: `Không tìm thấy mã vé "${orderId}" trên hệ thống.` };
      }
      if (target.status !== "PAID") {
        return {
          ok: false,
          message: `Vé ${target.id} chưa thanh toán hoặc đã hủy (Trạng thái: ${target.status}).`,
          order: target,
        };
      }
      if (target.ticketStatus === "CHECKED_IN") {
        return {
          ok: false,
          message: `CẢNH BÁO: Vé ${target.id} ĐÃ ĐƯỢC CHECK-IN lúc ${target.checkedInAt} tại ${target.checkedInGate}!`,
          order: target,
        };
      }
      if (target.ticketStatus === "TRANSFERRED") {
        return {
          ok: false,
          message: `Vé ${target.id} đã được chuyển nhượng cho ${target.transferredTo}. Vui lòng dùng mã vé mới.`,
          order: target,
        };
      }

      const nowStr = new Date().toLocaleTimeString("vi-VN");
      const updatedOrder: OrderRecord = {
        ...target,
        ticketStatus: "CHECKED_IN",
        checkedInAt: nowStr,
        checkedInGate: gate,
      };
      setOrders((prev) =>
        prev.map((o) => (o.id === target.id ? updatedOrder : o))
      );
      pushToast({
        title: `Check-in hợp lệ · ${target.id}`,
        description: `${target.title} (${target.quantity} vé) đã qua cổng ${gate}.`,
        tone: "success",
      });
      return {
        ok: true,
        message: `HỢP LỆ — Mời khán giả vào cổng ${gate} (${target.quantity} vé).`,
        order: updatedOrder,
      };
    },
    [orders, pushToast]
  );

  const simulateDuplicatePaymentSpam = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId) return ord;
          const nextStatus = ord.status === "PENDING_PAYMENT" ? "PAID" : ord.status;
          return {
            ...ord,
            status: nextStatus,
            paymentMethod: ord.paymentMethod || "VNPAY_QR",
            paidAt: ord.paidAt || "Vừa xong (Lần bấm #1 thành công)",
            holdSecondsLeft: 0,
            qrTokenSeed: ord.qrTokenSeed || `FS-IDEM-${ord.id}`,
            duplicateAttemptsBlocked: ord.duplicateAttemptsBlocked + 4,
          };
        })
      );
      triggerConfetti();
      pushToast({
        title: "✅ Đã chặn 4/5 request bấm lặp (Idempotency Verified!)",
        description:
          "Client bắn 5 request liên tiếp cùng Idempotency-Key: Chỉ request #1 gọi cổng thanh toán, 4 request sau trả cache Redis trong 1.1ms!",
        tone: "success",
      });
    },
    [pushToast, triggerConfetti]
  );

  const forceExpireOrderHold = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((ord) => {
          if (ord.id !== orderId || ord.status !== "PENDING_PAYMENT") return ord;

          if (ord.itemType === "CONCERT_TICKET" && ord.zoneId) {
            setEvents((evts) =>
              evts.map((e) =>
                e.id !== ord.targetId
                  ? e
                  : {
                      ...e,
                      zones: e.zones.map((z) =>
                        z.id !== ord.zoneId
                          ? z
                          : {
                              ...z,
                              redisStock: Math.min(z.initialStock, z.redisStock + ord.quantity),
                            }
                      ),
                    }
              )
            );
          } else {
            setDeals((dls) =>
              dls.map((d) =>
                d.id !== ord.targetId
                  ? d
                  : {
                      ...d,
                      redisStock: Math.min(d.initialStock, d.redisStock + ord.quantity),
                    }
              )
            );
          }

          return {
            ...ord,
            holdSecondsLeft: 0,
            status: "EXPIRED_CANCELLED",
          };
        })
      );

      pushToast({
        title: "🔄 Đã kích hoạt Hết hạn giữ chỗ 10 phút & Hoàn tồn kho!",
        description:
          "RabbitMQ Delayed Exchange đã chuyển đơn sang EXPIRED_CANCELLED, thực thi Redis INCR hoàn vé về kho & xóa SREM giải phóng Quota!",
        tone: "warning",
      });
    },
    [pushToast]
  );

  const scanTicketAtGate = useCallback(
    (
      mode: "VALID_OWN" | "EXPIRED_SCREENSHOT" | "DUPLICATE_ENTRY" | "FORGED_HMAC",
      customOrderId?: string
    ): GateScanLog => {
      const targetTicket =
        orders.find((o) => o.status === "PAID" && o.itemType === "CONCERT_TICKET" && (!customOrderId || o.id === customOrderId));

      const nowStr = new Date().toTimeString().slice(0, 8);
      let entry: GateScanLog;

      if (mode === "VALID_OWN" && targetTicket) {
        if (targetTicket.checkedInAt || targetTicket.ticketStatus === "TRANSFERRED") {
          entry = {
            id: generateUUID(),
            scannedAt: nowStr,
            ticketCode: targetTicket.id,
            holderName: currentUser.fullName,
            eventTitle: targetTicket.title,
            seatInfo: (targetTicket.seatCodes || ["VIP #01"]).join(", "),
            gateName: targetTicket.gate || "CỔNG FAST-TRACK A1",
            verdict: "ALREADY_CHECKED_IN",
            message: targetTicket.ticketStatus === "TRANSFERRED"
              ? "Vé đã chuyển nhượng. Hãy dùng mã vé mới."
              : `CẢNH BÁO QUÉT TRÙNG: Vé này đã được check-in lúc ${targetTicket.checkedInAt}!`,
          };
        } else {
          setOrders((prev) =>
            prev.map((o) => (o.id === targetTicket.id ? { ...o, checkedInAt: nowStr, checkedInGate: targetTicket.gate || "CỔNG FAST-TRACK A1", ticketStatus: "CHECKED_IN" } : o))
          );
          triggerConfetti();
          entry = {
            id: generateUUID(),
            scannedAt: nowStr,
            ticketCode: targetTicket.id,
            holderName: currentUser.fullName,
            eventTitle: targetTicket.title,
            seatInfo: (targetTicket.seatCodes || ["VIP #01"]).join(", "),
            gateName: targetTicket.gate || "CỔNG FAST-TRACK A1",
            verdict: "VALID_ADMITTED",
            message: "XÁC THỰC THÀNH CÔNG (0.4ms) · Token TOTP 30s hợp lệ · Mời khán giả qua cổng!",
          };
        }
      } else if (mode === "EXPIRED_SCREENSHOT") {
        entry = {
          id: generateUUID(),
          scannedAt: nowStr,
          ticketCode: "ORD-2026-SCREENSHOT",
          holderName: "Khách mua lại ảnh chụp QR chợ đen",
          eventTitle: "ANH TRAI SAY HI — CONCERT",
          seatInfo: "SVIP-PIT · Hàng A-09",
          gateName: "CỔNG FAST-TRACK A1",
          verdict: "EXPIRED_SCREENSHOT_QR",
          message:
            "CHẶN TẠI CỔNG: Mã QR tĩnh đã quá hạn chu kỳ 30 giây! Vui lòng mở trực tiếp Ví E-Ticket trên ứng dụng.",
        };
      } else if (mode === "DUPLICATE_ENTRY") {
        entry = {
          id: generateUUID(),
          scannedAt: nowStr,
          ticketCode: "ORD-2026-88105",
          holderName: "Võ Hoàng Yến (Quét lần 2)",
          eventTitle: "ANH TRAI SAY HI — CONCERT",
          seatInfo: "SVIP-PIT · Hàng A-03",
          gateName: "CỔNG FAST-TRACK A1",
          verdict: "ALREADY_CHECKED_IN",
          message: "CHẶN VÉ DÙNG LẠI: Vé đã qua cổng lúc 18:42:10 — Không cho phép người thứ 2 vào sân!",
        };
      } else {
        entry = {
          id: generateUUID(),
          scannedAt: nowStr,
          ticketCode: "FAKE-QR-99912",
          holderName: "Đối tượng dùng QR tự chế",
          eventTitle: "RAVOLUTION FESTIVAL",
          seatInfo: "SKY-VIP",
          gateName: "CỔNG NEON GATE B",
          verdict: "INVALID_HMAC_FORGERY",
          message: "BÁO ĐỘNG ĐỎ: Chữ ký số Ed25519/HMAC không khớp dữ liệu gốc của hệ thống!",
        };
      }

      setGateLogs((prev) => [entry, ...prev]);
      return entry;
    },
    [currentUser.fullName, orders, triggerConfetti]
  );

  const prewarmRedisStock = useCallback(() => {
    setEvents((prev) =>
      prev.map((e) => ({
        ...e,
        zones: e.zones.map((z) => ({
          ...z,
          redisStock: Math.max(z.redisStock, Math.floor(z.initialStock * 0.35)),
        })),
      }))
    );
    setDeals((prev) =>
      prev.map((d) => ({
        ...d,
        redisStock: Math.max(d.redisStock, Math.floor(d.initialStock * 0.25)),
      }))
    );
    setGoldenVouchers((prev) =>
      prev.map((v) => ({
        ...v,
        redisStock: Math.max(v.redisStock, Math.floor(v.initialStock * 0.3)),
      }))
    );
    pushToast({
      title: "🚀 Pre-warm Stock lên Redis Cluster hoàn tất!",
      description:
        "Đã nạp bổ sung tồn kho tất cả Concert, Flash Sale & Kho Voucher lên RAM Redis!",
      tone: "success",
    });
  }, [pushToast]);

  const reconcileOrphanTransactions = useCallback(() => {
    setOrphans((prev) =>
      prev.map((o) => {
        if (o.issueType === "WEBHOOK_DROPPED_STOCK_AVAILABLE") {
          return {
            ...o,
            reconcileStatus: "MATCHED_AND_ISSUED",
            resolutionNote:
              "Query DR xác nhận tiền đã vào MoMo · Kho còn dư -> Đã chuyển đơn sang PAID & gửi vé bù tự động.",
          };
        }
        return {
          ...o,
          reconcileStatus: "AUTO_REFUNDED_3M",
          resolutionNote:
            "Query DR xác nhận đã trừ tiền nhưng kho đã hết do quá hạn giữ chỗ -> Đã Auto-Refund 100% về tài khoản khách + gửi Email xin lỗi trong 1p42s!",
        };
      })
    );
    triggerConfetti();
    pushToast({
      title: "⚖️ Đối soát 3 bên & Auto-Refund hoàn tất (Δ Stock = 0)!",
      description:
        "Đã xử lý 3 giao dịch mồ côi: 1 đơn cấp bù vé thành công, 2 đơn hoàn tiền tự động kèm email xin lỗi khách hàng.",
      tone: "success",
    });
  }, [pushToast, triggerConfetti]);

  const replayWebhookLog = useCallback(
    (logId: string) => {
      setWebhookLogs((prev) =>
        prev.map((log) => {
          if (log.id !== logId) return log;
          if (!log.hmacVerified) return log;
          return {
            ...log,
            httpStatus: 409,
            processingMs: 0.9,
            replayCount: log.replayCount + 1,
            resultNote: `Replay lần #${log.replayCount + 1}: Redis Idempotency Key HIT (0.9ms) · Chặn ghi trùng Database thành công!`,
          };
        })
      );
      pushToast({
        title: "🔁 Đã bắn lại (Replay) Webhook IPN!",
        description:
          "Redis phát hiện Idempotency-Key đã xử lý trước đó -> Trả kết quả an toàn trong 0.9ms mà không cộng tiền/phát vé 2 lần!",
        tone: "info",
      });
    },
    [pushToast]
  );

  const banIpAddress = useCallback(
    (ip: string, reason: string) => {
      if (!ip.trim()) return;
      setBlacklistedIps((prev) => [
        {
          ip: ip.trim(),
          asn: "Manual WAF Rule",
          rate: "Blocked",
          clickMs: "--",
          reason: reason || "Chặn thủ công bởi SRE Admin",
          blockedAt: new Date().toTimeString().slice(0, 8),
        },
        ...prev,
      ]);
      pushToast({
        title: `🛡️ Đã đưa IP ${ip} vào Blacklist 24h!`,
        description: "Rule đã được đồng bộ tức thì lên Cloudflare WAF & Nginx Gateway.",
        tone: "warning",
      });
    },
    [pushToast]
  );

  const unbanIpAddress = useCallback(
    (ip: string) => {
      setBlacklistedIps((prev) => prev.filter((item) => item.ip !== ip));
      pushToast({
        title: `Đã gỡ chặn IP ${ip}`,
        description: "Địa chỉ IP có thể truy cập lại qua cổng kiểm tra mCaptcha.",
        tone: "info",
      });
    },
    [pushToast]
  );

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
    [pushToast, triggerConfetti]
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
    [pushToast, triggerConfetti]
  );

  return (
    <FlashContext.Provider
      value={{
        themeMode,
        vouchers,
        createVoucher,
        setVoucherPublished,
        toggleThemeMode,
        user,
        loginUser,
        logoutUser,
        updateProfileName,
        simulationMode,
        toggleSimulationMode,
        currentUser,
        switchUserPersona,
        verifyPhoneAndEkyc,
        events,
        deals,
        goldenVouchers,
        claimedVouchers,
        remindedIds,
        orders,
        orphans,
        webhookLogs,
        blacklistedIps,
        gateLogs,
        telemetry,
        liveFeed,
        toasts,
        hunting,
        confettiBurstKey,
        dismissToast,
        pushToast,
        triggerConfetti,
        claimVoucher,
        toggleReminder,
        startHuntFlow,
        completeAntiBotChallenge,
        closeHuntModal,
        completePayment,
        cancelOrderHold,
        transferTicket,
        checkInTicket,
        simulateDuplicatePaymentSpam,
        forceExpireOrderHold,
        scanTicketAtGate,
        setTrafficMode,
        toggleFeatureDegradation,
        setCircuitBreakerState,
        prewarmRedisStock,
        reconcileOrphanTransactions,
        replayWebhookLog,
        banIpAddress,
        unbanIpAddress,
        createNewConcertCampaign,
        createNewFlashDeal,
        getUserPurchasedCount,
      }}
    >
      {children}
    </FlashContext.Provider>
  );
}

export function useFlash() {
  const ctx = useContext(FlashContext);
  if (!ctx) throw new Error("useFlash must be used within FlashProvider");
  return ctx;
}
