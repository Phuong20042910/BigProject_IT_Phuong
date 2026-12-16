"use client";

import { useState, type FormEvent } from "react";
import { buttonClass, inputClass, secondaryClass } from "@/features/booking/booking-ui";
import { createManagedEvent, updateManagedEvent, type ApiEvent, type EventMetadata } from "./events-api";

const eventDateFormatter = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
});

const inventoryFields = [
  { name: "gaPrice", label: "Giá GA (đ)", min: 0, max: 1_000_000_000 },
  { name: "gaStock", label: "Số vé GA", min: 0, max: 1_000_000 },
  { name: "vipPrice", label: "Giá VIP (đ)", min: 0, max: 1_000_000_000 },
  { name: "vipStock", label: "Số vé VIP", min: 0, max: 1_000_000 },
  { name: "maxQuota", label: "Số vé tối đa mỗi khách", min: 1, max: 100 },
] as const;

export function ManagerEventForm({ token, organizationId, event, onSaved, onCancel }: {
  token: string;
  organizationId: string;
  event?: ApiEvent;
  onSaved: (event: ApiEvent) => void;
  onCancel: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(submission: FormEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (saving) return;
    const form = new FormData(submission.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const [date, startTime] = field("startsAt").split("T");
    const [year, month, day] = date.split("-");
    if (!year || !month || !day || !startTime) {
      setError("Chọn ngày và giờ bắt đầu hợp lệ.");
      return;
    }
    const metadata: EventMetadata = {
      title: field("title"), artist: field("artist"), city: field("city"), venue: field("venue"),
      // The API accepts a time range but persists only its start.
      eventDate: `${day}/${month}/${year} · ${startTime} - ${startTime}`,
    };
    setSaving(true);
    setError("");
    try {
      const saved = event
        ? await updateManagedEvent(token, event.id, metadata)
        : await createManagedEvent(token, {
            ...metadata, organizationId, gaPrice: Number(field("gaPrice")), gaStock: Number(field("gaStock")),
            vipPrice: Number(field("vipPrice")), vipStock: Number(field("vipStock")), maxQuota: Number(field("maxQuota")),
          });
      onSaved(saved);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Chưa lưu được sự kiện.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-xl font-bold text-fg">{event ? "Sửa sự kiện" : "Tạo sự kiện"}</h2>
      <fieldset disabled={saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Tên sự kiện
          <input name="title" required maxLength={100} defaultValue={event?.title} className={inputClass} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Nghệ sĩ
          <input name="artist" required maxLength={100} defaultValue={event?.artist ?? ""} className={inputClass} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Thành phố
          <input name="city" required maxLength={100} defaultValue={event?.city ?? ""} className={inputClass} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Địa điểm
          <input name="venue" required maxLength={100} defaultValue={event?.venue ?? ""} className={inputClass} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Giờ bắt đầu (giờ Việt Nam)
          <input type="datetime-local" name="startsAt" required min="2000-01-01T00:00" max="2099-12-31T23:59"
            defaultValue={event ? eventDateFormatter.format(new Date(event.starts_at)).replace(" ", "T") : undefined} className={inputClass} />
        </label>
        {!event && inventoryFields.map(({ name, label, min, max }) => (
          <label key={name} className="grid gap-1 text-sm font-semibold">{label}
            <input type="number" name={name} min={min} max={max} step={1} required defaultValue={name === "maxQuota" ? 2 : undefined} className={inputClass} />
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={saving} className={buttonClass}>{saving ? "Đang lưu…" : event ? "Lưu thay đổi" : "Tạo sự kiện"}</button>
        <button type="button" disabled={saving} onClick={onCancel} className={secondaryClass}>Hủy</button>
      </div>
    </form>
  );
}
