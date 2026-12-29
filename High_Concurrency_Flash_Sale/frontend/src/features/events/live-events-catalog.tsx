"use client";

import { useEffect, useState } from "react";
import { fetchEvents, type ApiEvent } from "./events-api";
import { inputClass, secondaryClass } from "@/features/booking/booking-ui";
import { LiveEventCard } from "./live-event-card";

export function LiveEventsCatalog() {
  const [year, setYear] = useState("");
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [result, setResult] = useState<{ year: string; events: ApiEvent[]; error: string } | null>(null);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchEvents(year, controller.signal).then(
      (events) => {
        if (controller.signal.aborted) return;
        if (!year) {
          setAvailableYears([...new Set(events.map((event) => event.starts_at.slice(0, 4)))].sort());
        }
        setResult({ year, events, error: "" });
      },
      (error: Error) => {
        if (!controller.signal.aborted) setResult({ year, events: [], error: error.message });
      },
    );
    return () => controller.abort();
  }, [year, request]);

  const current = result?.year === year ? result : null;
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-fg">Sự kiện</h1>
          <p className="text-sm text-muted">Khám phá lịch diễn và các hạng vé đang mở.</p>
        </div>
        <label className="grid gap-1.5 text-sm font-semibold text-fg">
          Năm tổ chức
          <select value={year} className={inputClass} onChange={(event) => setYear(event.target.value)}>
            <option value="">Tất cả các năm</option>
            {availableYears.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </header>
      {!current && <p role="status" className="text-muted">Đang tải lịch sự kiện…</p>}
      {current?.error && (
        <div className="space-y-3 rounded-xl border border-danger/30 bg-surface p-4">
          <p role="alert" className="text-danger">{current.error}</p>
          <button type="button" className={secondaryClass} onClick={() => {
            setResult(null);
            setRequest((value) => value + 1);
          }}>Tải lại danh sách</button>
        </div>
      )}
      {current && !current.error && current.events.length === 0 && (
        <p className="rounded-xl border border-line bg-surface p-5 text-muted">Chưa có sự kiện{year ? ` trong năm ${year}` : ""}.</p>
      )}
      {current && current.events.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {current.events.map((event) => <LiveEventCard key={event.id} event={event} heading="h3" />)}
        </div>
      )}
    </div>
  );
}
