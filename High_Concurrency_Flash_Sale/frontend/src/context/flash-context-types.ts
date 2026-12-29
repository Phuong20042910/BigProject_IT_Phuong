import type {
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
import type { DemoVoucher } from "@/features/vouchers/demo-vouchers";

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

export interface FlashContextValue {
  themeMode: "dark" | "daylight";
  toggleThemeMode: () => void;
  user: UserSession | null;
  apiToken: string | null;
  loginUser: (session: UserSession, token?: string) => void;
  logoutUser: () => void;
  updateProfileName: (name: string) => Promise<boolean>;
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
