"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { secondaryClass } from "@/features/booking/booking-ui";
import { fetchEvents, type ApiEvent } from "./events-api";
import { LiveEventCard } from "./live-event-card";

export function FeaturedEvents() {
  const [events, setEvents] = useState<ApiEvent[] | null>(null);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchEvents("", controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) {
          const now = Date.now();
          setEvents(items.filter((event) =>
            Date.parse(event.starts_at) > now && (event.source_url || event.zones.some((zone) => zone.available > 0)),
          ).slice(0, 4));
        }
      },
      (error: Error) => { if (!controller.signal.aborted) setError(error.message); },
    );
    return () => controller.abort();
  }, [request]);

  return (
    <section aria-labelledby="featured-events" className="mx-auto max-w-7xl space-y-5 px-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 id="featured-events" className="text-2xl font-black tracking-tight text-fg sm:text-3xl">Sự kiện sắp diễn ra</h2>
          <p className="text-sm text-muted">Xem lịch, địa điểm và thông tin tham dự.</p>
        </div>
        <Link href="/events" className={`inline-flex items-center gap-2 ${secondaryClass}`}>
          Xem tất cả sự kiện <ArrowRight aria-hidden="true" className="size-4 text-accent" />
        </Link>
      </div>
      {error && (
        <div className="space-y-3 rounded-xl border border-danger/30 bg-surface p-4">
          <p role="alert" className="text-danger">{error}</p>
          <button type="button" className={secondaryClass} onClick={() => {
            setError("");
            setRequest((value) => value + 1);
          }}>Tải lại sự kiện</button>
        </div>
      )}
      {!events && !error && <p role="status" className="text-sm text-muted">Đang tải sự kiện…</p>}
      {events?.length === 0 && <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Hiện chưa có sự kiện sắp diễn ra.</p>}
      {!!events?.length && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {events.map((event) => <LiveEventCard key={event.id} event={event} heading="h3" />)}
        </div>
      )}
    </section>
  );
}
