"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { buttonClass, dateFormat, secondaryClass } from "@/features/booking/booking-ui";
import { formatVND } from "@/lib/utils";
import { fetchEvent, type ApiEvent } from "./events-api";
import { formatEventTitle, isSampleEvent } from "./event-display";
import { EventCover } from "./event-cover";

export function LiveEventDetail({ id }: { id: string }) {
  const [event, setEvent] = useState<ApiEvent | null>(null);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchEvent(id, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setEvent(result); },
      (error: Error) => { if (!controller.signal.aborted) setError(error.message); },
    );
    return () => controller.abort();
  }, [id, request]);

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
      <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Tất cả sự kiện
      </Link>
      {!event && !error && <p role="status" className="text-muted">Đang tải sự kiện…</p>}
      {error && <div className="space-y-3 rounded-xl border border-danger/30 bg-surface p-4">
        <p role="alert" className="text-danger">{error}</p>
        <button type="button" className={secondaryClass} onClick={() => { setError(""); setRequest((value) => value + 1); }}>Thử lại</button>
      </div>}
      {event && (
        <>
          <header className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
            <EventCover detail />
            <div className="space-y-3 p-6 sm:p-8">
            <h1 className="break-words text-3xl font-bold text-fg">{formatEventTitle(event.title)}</h1>
            {isSampleEvent(event.id, event.title) && <p className="text-sm font-semibold text-warning">Lịch và giá vé minh họa</p>}
            {event.artist && <p className="text-muted">{event.artist}</p>}
            <p className="flex items-start gap-2 text-sm text-muted"><CalendarDays aria-hidden="true" className="size-4 shrink-0 text-accent" />{event.schedule ?? dateFormat.format(new Date(event.starts_at))}</p>
            {(event.venue || event.city) && <p className="flex items-start gap-2 text-sm text-muted"><MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />{[event.venue, event.city].filter(Boolean).join(" · ")}</p>}
            </div>
          </header>
          {event.source_url ? (
            <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-xl font-bold">Thông tin tham dự</h2>
              {event.description && <p className="text-muted">{event.description}</p>}
              {event.admission && <p className="text-sm text-muted">{event.admission}</p>}
              <div className="flex flex-wrap items-center gap-3">
                {event.registration_url && <a href={event.registration_url} className={buttonClass}>Đăng ký chính thức</a>}
                <a href={event.source_url} className="text-sm font-semibold text-accent underline">Xem hướng dẫn tại nguồn chính thức</a>
              </div>
            </section>
          ) : <section aria-labelledby="event-zones" className="space-y-3 rounded-2xl border border-line bg-surface p-5">
            <h2 id="event-zones" className="text-xl font-bold text-fg">Hạng vé</h2>
            {event.zones.map((zone) => (
              <div key={zone.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3">
                <strong>{zone.label}</strong>
                <span className="text-sm text-muted">{formatVND(zone.price)} · {zone.available ? `Còn ${zone.available} vé` : "Hết vé"}</span>
              </div>
            ))}
            {event.zones.some((zone) => zone.available > 0) && <Link href={`/booking#event-${event.id}`} className={`inline-flex ${buttonClass}`}>Đặt vé sự kiện này</Link>}
          </section>}
        </>
      )}
    </div>
  );
}
