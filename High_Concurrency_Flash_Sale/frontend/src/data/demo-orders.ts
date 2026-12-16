import type { OrderRecord } from "@/lib/types";

export const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: "ORD-2026-88412",
    idempotencyKey: "9f4b2c10-71a4-4e28-b91e-5519ac0811e2",
    itemType: "CONCERT_TICKET",
    targetId: "evt-02",
    zoneId: "rav-ga",
    title: "RAVOLUTION MUSIC FESTIVAL — NEON CYBER ARENA",
    subtitle: "Hạng vé: GA PHASE 1 — CHÁY HẾT MÌNH (x1)",
    image:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
    quantity: 1,
    unitPrice: 1390000,
    totalAmount: 1390000,
    status: "PAID",
    createdAt: "Hôm nay, 08:45:12",
    holdSecondsLeft: 0,
    redisLatencyMs: 2.1,
    paymentMethod: "VNPAY_QR",
    paidAt: "Hôm nay, 08:46:30",
    qrTokenSeed: "FS-RAV-88412-VIP",
    seatCodes: ["GA-P1 · Hàng A-08"],
    gate: "CỔNG NEON GATE B",
    venue: "Vạn Phúc Water Show Arena, TP.HCM",
    eventDate: "27/12/2026 · 15:00",
    duplicateAttemptsBlocked: 0,
  },
];
