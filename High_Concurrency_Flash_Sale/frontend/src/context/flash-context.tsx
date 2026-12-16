"use client";

import { usePathname } from "next/navigation";
import React, { createContext, useCallback, useContext, useState } from "react";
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
  INITIAL_WEBHOOK_LOGS,
} from "@/data/mock-data";
import {
  BlacklistedIpEntry,
  ConcertEvent,
  FlashDealItem,
  GateScanLog,
  LiveFeedNotification,
  OrderRecord,
  OrphanTransaction,
  UserProfile,
  VoucherItem,
  WebhookIpnLog,
} from "@/lib/types";
import { INITIAL_VOUCHERS, type DemoVoucher } from "@/features/vouchers/demo-vouchers";
import { DEMO_CUSTOMER_ID } from "@/features/auth/demo-auth";
import { useFlashSession } from "@/features/auth/use-flash-session";
import { useDemoHunting } from "./use-demo-hunting";
import { useDemoOrders } from "./use-demo-orders";
import { useDemoCampaigns } from "./use-demo-campaigns";
import { useFlashTelemetry } from "./use-flash-telemetry";
import type { FlashContextValue, HuntingSession, ToastNotice } from "./flash-context-types";
export type { HuntingSession, ToastNotice } from "./flash-context-types";
import { qaAvailable } from "@/lib/environment";
import { generateUUID } from "@/lib/utils";

const FlashContext = createContext<FlashContextValue | null>(null);

export function FlashProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeMode] = useState<"dark" | "daylight">("daylight");
  const pathname = usePathname();
  const [qaEnabled, setQaEnabled] = useState(false);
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

  const resetHunt = useCallback(() => setHunting(null), []);
  const resetQa = useCallback(() => setQaEnabled(false), []);
  const { user, apiToken, loginUser, logoutUser, updateProfileName } = useFlashSession({ pushToast, resetHunt, resetQa });
  const canUseQa = qaAvailable && user?.role === "ORGANIZER_ADMIN" && (pathname === "/admin" || pathname.startsWith("/admin/"));
  const simulationMode = qaEnabled && canUseQa;
  const shouldAnimateTelemetry = qaAvailable && (simulationMode
    || pathname === "/admin"
    || pathname.startsWith("/admin/")
    || pathname === "/waiting-room"
    || pathname.startsWith("/flash-sale/"));

  const toggleSimulationMode = useCallback(
    (force?: boolean) => {
      if (!canUseQa) return;
      const next = force ?? !simulationMode;
      setQaEnabled(next);
      pushToast({
        title: next ? "Đã bật mô phỏng QA" : "Đã tắt mô phỏng QA",
        description: next ? "Có thể sử dụng bảng điều khiển mô phỏng." : "Đã đóng bảng điều khiển mô phỏng.",
        tone: "info",
      });
    },
    [canUseQa, pushToast, simulationMode]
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

  const { telemetry, setTelemetry, setTrafficMode, toggleFeatureDegradation, setCircuitBreakerState } = useFlashTelemetry(shouldAnimateTelemetry, pushToast);

  const { startHuntFlow, completeAntiBotChallenge, closeHuntModal } = useDemoHunting({
    deals, events, getUserPurchasedCount, hunting, setHunting, setDeals, setEvents, setOrders, setLiveFeed, setTelemetry, telemetry, triggerConfetti, user,
  });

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

  const { completePayment, cancelOrderHold, transferTicket, checkInTicket, simulateDuplicatePaymentSpam, forceExpireOrderHold } = useDemoOrders({
    orders, setOrders, setEvents, setDeals, setLiveFeed, setWebhookLogs, claimedVouchers, goldenVouchers, vouchers, pushToast, triggerConfetti,
  });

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
    if (!qaAvailable) return;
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

  const { createNewConcertCampaign, createNewFlashDeal } = useDemoCampaigns({ setEvents, setDeals, pushToast, triggerConfetti });

  return (
    <FlashContext.Provider
      value={{
        themeMode,
        vouchers,
        createVoucher,
        setVoucherPublished,
        toggleThemeMode,
        user,
    apiToken,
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
