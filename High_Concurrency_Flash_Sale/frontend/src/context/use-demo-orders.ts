"use client";

import { useCallback, useEffect, type Dispatch, type SetStateAction } from "react";
import type { AttendeeInfo, ConcertEvent, FlashDealItem, LiveFeedNotification, OrderRecord, PaymentMethod, VatInvoiceInfo, VoucherItem, WebhookIpnLog } from "@/lib/types";
import { quoteCheckoutVoucher, type DemoVoucher } from "@/features/vouchers/demo-vouchers";
import { qaAvailable } from "@/lib/environment";
import { generateUUID } from "@/lib/utils";
import type { ToastNotice } from "./flash-context-types";

type Setter<T> = Dispatch<SetStateAction<T>>;
type Notify = (toast: Omit<ToastNotice, "id">) => void;

export function useDemoOrders({ orders, setOrders, setEvents, setDeals, setLiveFeed, setWebhookLogs, claimedVouchers, goldenVouchers, vouchers, pushToast, triggerConfetti }: {
  orders: OrderRecord[];
  setOrders: Setter<OrderRecord[]>;
  setEvents: Setter<ConcertEvent[]>;
  setDeals: Setter<FlashDealItem[]>;
  setLiveFeed: Setter<LiveFeedNotification[]>;
  setWebhookLogs: Setter<WebhookIpnLog[]>;
  claimedVouchers: string[];
  goldenVouchers: VoucherItem[];
  vouchers: DemoVoucher[];
  pushToast: Notify;
  triggerConfetti: () => void;
}) {
  const hasPendingHolds = orders.some((order) => order.status === "PENDING_PAYMENT");

  // Tick 10-minute (600s) hold countdown every second & auto-rollback expired holds to Redis!
  useEffect(() => {
    if (!hasPendingHolds) return;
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
  }, [hasPendingHolds, setDeals, setEvents, setLiveFeed, setOrders]);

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
    [claimedVouchers, goldenVouchers, pushToast, setOrders, setWebhookLogs, triggerConfetti, vouchers]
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
    [pushToast, setDeals, setEvents, setOrders]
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
    [pushToast, setOrders]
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
    [orders, pushToast, setOrders]
  );

  const simulateDuplicatePaymentSpam = useCallback(
    (orderId: string) => {
      if (!qaAvailable) return;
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
    [pushToast, setOrders, triggerConfetti]
  );

  const forceExpireOrderHold = useCallback(
    (orderId: string) => {
      if (!qaAvailable) return;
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
    [pushToast, setDeals, setEvents, setOrders]
  );

  return { completePayment, cancelOrderHold, transferTicket, checkInTicket, simulateDuplicatePaymentSpam, forceExpireOrderHold };
}
