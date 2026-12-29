import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { dateFormat } from "@/features/booking/booking-ui";
import { formatVND } from "@/lib/utils";
import type { ApiEvent } from "./events-api";
import { formatEventTitle, isSampleEvent } from "./event-display";
import { EventCover } from "./event-cover";

export function LiveEventCard({ event, heading: Heading = "h2" }: { event: ApiEvent; heading?: "h2" | "h3" }) {
  const available = event.zones.filter((zone) => zone.available > 0);
  const lowest = available.length ? Math.min(...available.map((zone) => zone.price)) : null;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-colors hover:border-accent/40">
      <EventCover />
      <div className="flex flex-1 flex-col gap-4 p-5">
      <div className="space-y-1">
        <Heading className="break-words text-lg leading-snug font-bold text-fg">{formatEventTitle(event.title)}</Heading>
        {isSampleEvent(event.id, event.title) && <p className="text-xs font-semibold text-warning">Lịch minh họa</p>}
        {event.artist && <p className="text-sm text-muted">{event.artist}</p>}
      </div>
      <div className="space-y-2 text-sm text-muted">
          <p className="flex items-start gap-2"><CalendarDays aria-hidden="true" className="size-4 shrink-0 text-accent" />{event.schedule ?? dateFormat.format(new Date(event.starts_at))}</p>
        {(event.venue || event.city) && <p className="flex items-start gap-2"><MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />{[event.venue, event.city].filter(Boolean).join(" · ")}</p>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        {!event.source_url && <span className="text-sm font-semibold text-fg">{lowest === null ? "Hết vé" : `Từ ${formatVND(lowest)}`}</span>}
        <Link href={`/events/${encodeURIComponent(event.id)}`} className="inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline">
          Xem chi tiết <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      </div>
    </article>
  );
}
