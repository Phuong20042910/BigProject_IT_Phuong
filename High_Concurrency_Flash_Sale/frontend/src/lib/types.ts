export type EventCategory =
  | "VPOP_CONCERT"
  | "KPOP_TOUR"
  | "EDM_FESTIVAL"
  | "LIVE_SYMPHONY"
  | "ESPORTS_FINAL";

export type DemoPersonaRole = "VIP_BUYER" | "UNVERIFIED_BUYER" | "GATE_STAFF" | "EVENT_ADMIN";

export interface UserProfile {
  id: string;
  role: DemoPersonaRole;
  fullName: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  ekycVerified: boolean;
  trustScore: number;
  memberTier: "DIAMOND HUNTER" | "NEW MEMBER" | "GATE OPERATOR" | "SRE ARCHITECT";
}

export interface TicketZone {
  id: string;
  name: string;
  code: string;
  price: number;
  originalPrice?: number;
  initialStock: number;
  redisStock: number;
  color: string;
  perks: string[];
  mapRegion: "SVIP_PIT" | "VIP_LEFT" | "VIP_RIGHT" | "FANZONE" | "CAT1_ARC" | "CAT2_OUTER";
}

export interface ConcertEvent {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  artist: string;
  category: EventCategory;
  categoryLabel: string;
  city: "TP. Hồ Chí Minh" | "Hà Nội" | "Đà Nẵng";
  venue: string;
  eventDate: string;
  saleStartLabel: string;
  saleStatus: "LIVE_NOW" | "UPCOMING_SOON" | "HIGH_DEMAND";
  bannerImage: string;
  stageImage: string;
  accentFrom: string;
  accentTo: string;
  liveViewers: number;
  maxQuotaPerUser: number;
  antiScalpingLevel: "STRICT_MCAPTCHA" | "TURNSTILE_SHIELD";
  zones: TicketZone[];
  highlights: string[];
}

export type FlashSlotId = "SLOT_00" | "SLOT_12" | "SLOT_18" | "SLOT_21";

export interface FlashDealItem {
  id: string;
  title: string;
  brand: string;
  category:
    | "Điện thoại & Tablet"
    | "Gaming & Console"
    | "Âm thanh Hi-Res"
    | "Sneaker Limited"
    | "Laptop & Gear";
  slotId: FlashSlotId;
  image: string;
  originalPrice: number;
  flashPrice: number;
  discountPercent: number;
  initialStock: number;
  redisStock: number;
  maxQuotaPerUser: number;
  soldOutRecordSec?: number;
  badgeText: string;
  specs: string[];
  description?: string;
  priceHistory30d?: number[];
}

export interface VoucherItem {
  code: string;
  title: string;
  subtitle: string;
  discountValue: number;
  discountType: "FIXED" | "PERCENT";
  maxDiscount: number;
  minOrderValue: number;
  appliesTo: "ALL" | "CONCERT_TICKET" | "FLASH_PRODUCT";
  initialStock: number;
  redisStock: number;
  expiresInLabel: string;
  gradient: string;
}

export type UserRole = "CUSTOMER" | "ORGANIZER_ADMIN" | "GATEKEEPER";

export interface UserSession {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  cccdMasked?: string;
  role: UserRole;
}

export interface AttendeeInfo {
  fullName: string;
  email: string;
  phone: string;
  cccd: string;
}

export interface VatInvoiceInfo {
  companyName: string;
  taxCode: string;
  email: string;
}

export type TicketCheckInStatus = "UNUSED" | "CHECKED_IN" | "TRANSFERRED";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "EXPIRED_CANCELLED"
  | "AUTO_REFUNDED";

export type PaymentMethod = "VNPAY_QR" | "MOMO_WALLET" | "ZALOPAY" | "VISA_CARD";

export interface OrderRecord {
  customerId?: string;
  id: string;
  idempotencyKey: string;
  itemType: "CONCERT_TICKET" | "FLASH_PRODUCT";
  targetId: string;
  zoneId?: string;
  title: string;
  subtitle: string;
  image: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  holdSecondsLeft: number;
  redisLatencyMs: number;
  queuePositionJoined?: number;
  paymentMethod?: PaymentMethod;
  paidAt?: string;
  qrTokenSeed?: string;
  seatCodes?: string[];
  gate?: string;
  venue?: string;
  eventDate?: string;
  duplicateAttemptsBlocked: number;
  attendee?: AttendeeInfo;
  vatInfo?: VatInvoiceInfo;
  voucherCode?: string;
  discountAmount?: number;
  ticketStatus?: TicketCheckInStatus;
  checkedInAt?: string;
  checkedInGate?: string;
  transferredTo?: string;
}

export interface OrphanTransaction {
  id: string;
  gatewayRef: string;
  gateway: "VNPay" | "MoMo";
  userId: string;
  userEmail: string;
  orderId: string;
  itemTitle: string;
  amount: number;
  paidAtGatewayTime: string;
  issueType: "WEBHOOK_DROPPED_STOCK_AVAILABLE" | "WEBHOOK_DROPPED_SOLD_OUT_LATE";
  reconcileStatus: "UNRESOLVED_ORPHAN" | "MATCHED_AND_ISSUED" | "AUTO_REFUNDED_3M";
  resolutionNote?: string;
}

export interface WebhookIpnLog {
  id: string;
  receivedAt: string;
  gateway: "VNPay" | "MoMo" | "ZaloPay";
  orderId: string;
  idempotencyKey: string;
  amount: number;
  hmacVerified: boolean;
  httpStatus: 200 | 409 | 422;
  processingMs: number;
  resultNote: string;
  replayCount: number;
  rawPayload: Record<string, string | number | boolean>;
}

export interface BlacklistedIpEntry {
  ip: string;
  asn: string;
  rate: string;
  clickMs: string;
  reason: string;
  blockedAt: string;
}

export interface GateScanLog {
  id: string;
  scannedAt: string;
  ticketCode: string;
  holderName: string;
  eventTitle: string;
  seatInfo: string;
  gateName: string;
  verdict:
    | "VALID_ADMITTED"
    | "EXPIRED_SCREENSHOT_QR"
    | "ALREADY_CHECKED_IN"
    | "INVALID_HMAC_FORGERY";
  message: string;
}

export interface SystemTelemetry {
  currentRps: number;
  p99LatencyMs: number;
  redisLuaAvgMs: number;
  rabbitMqDepth: number;
  workerBatchRate: number;
  cpuPercent: number;
  dbPoolPercent: number;
  dbLatencyMs: number;
  oversoldCount: 0;
  blockedBotRequests: number;
  waitingRoomCount: number;
  leakyBucketRate: number;
  featureDegradationActive: boolean;
  circuitBreakerState: "CLOSED" | "HALF_OPEN" | "OPEN";
  trafficMode: "NORMAL" | "PEAK_FLASH_OPEN" | "EXTREME_OVERLOAD";
}

export interface LiveFeedNotification {
  id: string;
  userMasked: string;
  action: string;
  itemName: string;
  latencyMs: number;
  timestamp: string;
  type: "TICKET" | "DEAL" | "ROLLBACK" | "BOT_BLOCKED";
}
