import { useState } from "react";
import { backendRequest } from "@/lib/backend-api";
import { formatVND } from "@/lib/utils";
import type { Order } from "./booking-api";
import { buttonClass, dateFormat, inputClass, secondaryClass } from "./booking-ui";

const orderStatus = { PENDING_PAYMENT: "Chờ thanh toán", PAID: "Đã thanh toán", EXPIRED_CANCELLED: "Đã hủy hoặc hết hạn" };

export function OrderCard({ order, title, token, locked, run }: {
  order: Order;
  title: string;
  token: string;
  locked: boolean;
  run: (action: () => Promise<string>, reloadData?: boolean) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const path = `/api/orders/${encodeURIComponent(order.id)}`;
  const voucherCode = code.trim().toUpperCase();

  return (
    <article className="space-y-3 rounded-2xl border border-line bg-surface p-5">
      <h3 className="font-bold">{title}</h3>
      <p className="text-sm text-muted">{order.quantity} vé · {formatVND(order.total - order.discount)} · {orderStatus[order.status]}</p>
      {order.status === "PENDING_PAYMENT" && (
        <>
          <p className="text-sm text-muted">Giữ đến {dateFormat.format(order.expires_at)}</p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">Mã voucher<input value={code} onChange={(event) => setCode(event.target.value)} className={inputClass} /></label>
            <button className={secondaryClass} disabled={locked || !voucherCode} onClick={() => void run(async () => {
              const quote = await backendRequest<{ discount: number }>(`${path}/voucher/quote`, {
                token, method: "POST", body: { code: voucherCode },
              });
              return `Mã ${voucherCode} giảm ${formatVND(quote.discount)}. Tổng dự kiến ${formatVND(order.total - quote.discount)}.`;
            }, false)}>Kiểm tra mã</button>
            <button className={buttonClass} disabled={locked} onClick={() => void run(async () => {
              await backendRequest(`${path}/pay-demo`, { token, method: "POST", body: voucherCode ? { voucherCode } : {} });
              return "Đã xác nhận thanh toán demo và phát hành vé.";
            })}>Thanh toán demo</button>
            <button className={secondaryClass} disabled={locked} onClick={() => void run(async () => {
              await backendRequest(`${path}/cancel`, { token, method: "POST" });
              return "Đã hủy giữ vé.";
            })}>Hủy giữ vé</button>
          </div>
        </>
      )}
    </article>
  );
}
