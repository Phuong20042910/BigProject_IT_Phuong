"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useFlash } from "@/context/flash-context";
import { backendRequest, demoOnly } from "@/lib/backend-api";
import type { UserRole } from "@/lib/types";
import { formatVND } from "@/lib/utils";
import { formatEventTitle, isSampleEvent } from "@/features/events/event-display";
import { loadBooking, type BookingData } from "@/features/booking/booking-api";
import { OrderCard } from "@/features/booking/booking-order-card";
import { buttonClass, dateFormat, inputClass, secondaryClass } from "@/features/booking/booking-ui";

export default function BookingPage() {
  const { user, apiToken } = useFlash();
  if (demoOnly) {
    return <p className="mx-auto max-w-5xl px-4 py-10">Chế độ demo đang bật. <Link href="/events" className="text-accent underline">Mở danh mục demo</Link>.</p>;
  }
  return <Booking key={apiToken ?? "guest"} token={apiToken ?? undefined} role={user?.role} />;
}

function Booking({ token, role }: { token?: string; role?: UserRole }) {
  const customerToken = role === "CUSTOMER" ? token : undefined;
  const [data, setData] = useState<BookingData | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const scrolledToEvent = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    loadBooking(customerToken, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [customerToken, refresh]);

  useEffect(() => {
    if (!data || scrolledToEvent.current) return;
    const hash = window.location.hash;
    if (!hash.startsWith("#event-") && !["#orders", "#tickets", "#check-in"].includes(hash)) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      target.scrollIntoView({ block: "start" });
      scrolledToEvent.current = true;
    }
  }, [data]);

  function reload() {
    setLoading(true);
    setError("");
    setRefresh((previous) => previous + 1);
  }

  async function run(action: () => Promise<string>, reloadData = true) {
    if (busy || loading) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setNotice(await action());
      if (reloadData) reload();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Thao tác gặp lỗi.");
    } finally {
      setBusy(false);
    }
  }

  function hold(event: FormEvent<HTMLFormElement>, inventoryId: string) {
    event.preventDefault();
    if (!customerToken) return;
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    void run(async () => {
      await backendRequest("/api/orders", { token: customerToken, method: "POST", body: { inventoryId, quantity } });
      return "Đã giữ vé. Đơn mới xuất hiện bên dưới.";
    });
  }

  function checkIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const form = new FormData(event.currentTarget);
    void run(async () => {
      await backendRequest("/api/checkin/scan", {
        token, method: "POST", body: { ticketId: form.get("ticketId"), gate: form.get("gate") },
      });
      return "Đã xác nhận vé qua cổng.";
    }, false);
  }

  const locked = loading || busy;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Đặt vé trực tuyến</h1>
        <button type="button" className={secondaryClass} onClick={reload} disabled={locked}>Làm mới dữ liệu</button>
      </header>
      {!token && <Link className="inline-block rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white" href="/login?next=%2Fbooking">Đăng nhập để đặt vé</Link>}
      <Link href="/events" className="block w-fit text-sm font-semibold text-accent underline">Xem lịch sự kiện theo năm</Link>
      {error && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-danger">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-success/10 p-3 text-success">{notice}</p>}
      {loading && <p role="status" className="text-muted">Đang tải dữ liệu…</p>}
      {token && (role === "GATEKEEPER" || role === "ORGANIZER_ADMIN") && (
        <form id="check-in" onSubmit={checkIn} className="scroll-mt-28 space-y-3 rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-xl font-bold">Soát vé</h2>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1">Mã vé<input name="ticketId" required className={inputClass} /></label>
            <label className="grid gap-1">Cổng<input name="gate" required maxLength={50} className={inputClass} /></label>
            <button className={buttonClass} disabled={busy}>Xác nhận qua cổng</button>
          </div>
        </form>
      )}
      {data && (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Sự kiện</h2>
            {!data.events.some((event) => event.zones.length > 0) && <p className="text-muted">Chưa có sự kiện bán vé qua FlashStage.</p>}
            {data.events.filter((event) => event.zones.length > 0).map((event) => (
              <article key={event.id} id={`event-${event.id}`} className="scroll-mt-28 space-y-3 rounded-2xl border border-line bg-surface p-5">
                <h3 className="text-lg font-bold">{formatEventTitle(event.title)}</h3>
                {isSampleEvent(event.id, event.title) && <p className="text-xs font-semibold text-warning">Lịch và giá vé minh họa</p>}
                <p className="text-sm text-muted">{dateFormat.format(new Date(event.starts_at))}{event.venue && ` · ${event.venue}`}</p>
                {event.zones.map((zone) => (
                  <form key={zone.id} onSubmit={(submission) => hold(submission, zone.id)} className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
                    <strong>{zone.label}</strong>
                    <span className="text-sm text-muted">{formatVND(zone.price)} · {zone.available ? `Còn ${zone.available} vé` : "Hết vé"}</span>
                    {customerToken && zone.available > 0 && (
                      <>
                        <input aria-label={`Số lượng vé ${zone.label} cho ${event.title}`} className={`${inputClass} w-20`} name="quantity" type="number" min={1} max={Math.min(zone.available, event.max_quota)} defaultValue={1} required />
                        <button className={buttonClass} disabled={locked}>Giữ vé</button>
                      </>
                    )}
                  </form>
                ))}
              </article>
            ))}
          </section>
          {data.promotions.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xl font-bold">Voucher đang mở</h2>
              {data.promotions.map((voucher) => <p key={voucher.code}><strong className="text-offer">{voucher.code}</strong> · {voucher.headline}</p>)}
            </section>
          )}
          {customerToken && (
            <>
              <section id="orders" className="scroll-mt-28 space-y-3">
                <h2 className="text-xl font-bold">Đơn của tôi</h2>
                {data.orders.length === 0 && <p className="text-muted">Bạn chưa có đơn hàng.</p>}
                {data.orders.map((order) => {
                  const event = data.events.find(({ zones }) => zones.some(({ id }) => id === order.inventory_id));
                  return <OrderCard key={order.id} order={order} title={event ? formatEventTitle(event.title) : "Đơn vé sự kiện"} token={customerToken} locked={locked} run={run} />;
                })}
              </section>
              <section id="tickets" className="scroll-mt-28 space-y-3">
                <h2 className="text-xl font-bold">Vé của tôi</h2>
                {data.tickets.length === 0 && <p className="text-muted">Bạn chưa có vé đã thanh toán.</p>}
                {data.tickets.map((ticket) => (
                  <article key={ticket.id} className="space-y-2 rounded-2xl border border-line bg-surface p-5">
                    <h3 className="font-bold">{ticket.title}</h3>
                    <p className="break-all text-sm">Mã vé <code>{ticket.id}</code></p>
                    <p className="text-sm text-muted">{ticket.checked_in_at ? `Đã vào cổng ${ticket.gate ?? ""}` : "Chưa soát vé"}</p>
                  </article>
                ))}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
