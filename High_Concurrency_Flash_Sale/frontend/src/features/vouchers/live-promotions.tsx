"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchPromotions, type Promotion } from "@/features/booking/booking-api";
import { formatVND } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export function LivePromotions({ title, compact = false }: { title: string; compact?: boolean }) {
  const [offers, setOffers] = useState<Promotion[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchPromotions(controller.signal)
      .then(setOffers)
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, []);

  if (compact && !offers?.length) return null;

  return (
    <section className="mx-auto max-w-7xl space-y-5 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        {compact ? <h2 className="text-xl font-bold">{title}</h2> : <h1 className="text-3xl font-bold">{title}</h1>}
        <Link href={compact ? "/vouchers" : "/booking"} className="text-sm font-semibold text-accent">
          {compact ? "Xem voucher" : "Đến trang đặt vé"}
        </Link>
      </header>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!error && !offers && <p role="status" className="text-muted">Đang tải ưu đãi…</p>}
      {offers?.length === 0 && <p className="rounded-xl border border-line bg-surface p-5 text-muted">Hiện chưa có voucher đang áp dụng.</p>}
      {!!offers?.length && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(compact ? offers.slice(0, 3) : offers).map((offer) => (
            <li key={offer.code} className="space-y-2 rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm font-bold text-offer">{offer.code}</p>
              <h3 className="font-semibold">{offer.headline}</h3>
              <p className="text-sm text-muted">Giảm {formatVND(offer.discount)} · Đơn từ {formatVND(offer.minimum)}</p>
              {offer.expires_at != null && <p className="text-sm text-muted">Đến {dateFormat.format(offer.expires_at)}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
