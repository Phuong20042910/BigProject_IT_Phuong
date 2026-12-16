"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buttonClass, dateFormat, inputClass, secondaryClass } from "@/features/booking/booking-ui";
import { fetchManagedEvents, fetchManagerOrganizations, type ApiEvent, type ManagerOrganization } from "./events-api";
import { ManagerEventForm } from "./manager-event-form";

export function ManagerEvents({ token }: { token: string }) {
  const [organizations, setOrganizations] = useState<ManagerOrganization[] | null>(null);
  const [organizationId, setOrganizationId] = useState("");
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchManagerOrganizations(token, controller.signal).then(
      (items) => {
        if (controller.signal.aborted) return;
        setOrganizations(items);
        setOrganizationId(items[0]?.id ?? "");
      },
      (error: Error) => { if (!controller.signal.aborted) setError(error.message); },
    );
    return () => controller.abort();
  }, [token, request]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-fg">Quản lý sự kiện</h1>
          <p className="text-sm text-muted">Tạo và chỉnh sửa lịch sự kiện của tổ chức.</p>
        </div>
        {!!organizations?.length && (
          <label className="grid min-w-0 max-w-full gap-1 text-sm font-semibold">
            Tổ chức
            <select className={inputClass} value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
              {organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
            </select>
          </label>
        )}
      </header>
      {!organizations && !error && <p role="status" className="text-muted">Đang tải tổ chức…</p>}
      {error && <div className="space-y-3 rounded-xl border border-danger/30 bg-surface p-4">
        <p role="alert" className="text-danger">{error}</p>
        <button className={secondaryClass} type="button" onClick={() => { setError(""); setRequest((value) => value + 1); }}>Thử lại</button>
      </div>}
      {organizations?.length === 0 && <p className="rounded-xl border border-line bg-surface p-4 text-muted">Tài khoản chưa được gán vào tổ chức nào. Liên hệ quản trị nền tảng để được cấp quyền quản lý tổ chức.</p>}
      {organizationId && <OrganizationEvents key={organizationId} token={token} organizationId={organizationId} />}
    </div>
  );
}

function OrganizationEvents({ token, organizationId }: { token: string; organizationId: string }) {
  const [events, setEvents] = useState<ApiEvent[] | null>(null);
  const [editing, setEditing] = useState<ApiEvent | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchManagedEvents(token, organizationId, controller.signal).then(
      (items) => { if (!controller.signal.aborted) setEvents(items); },
      (error: Error) => { if (!controller.signal.aborted) setError(error.message); },
    );
    return () => controller.abort();
  }, [organizationId, request, token]);

  function saved(event: ApiEvent) {
    setEvents((current) => [...(current ?? []).filter((item) => item.id !== event.id), event]
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)));
    setNotice(editing === "new" ? "Đã tạo sự kiện." : "Đã lưu thay đổi.");
    setEditing(null);
  }

  return (
    <section className="space-y-4">
      {!editing && events && <button type="button" className={buttonClass} onClick={() => { setNotice(""); setEditing("new"); }}>Tạo sự kiện</button>}
      {editing && (
        <ManagerEventForm key={editing === "new" ? editing : editing.id} token={token} organizationId={organizationId}
          event={editing === "new" ? undefined : editing} onSaved={saved} onCancel={() => setEditing(null)} />
      )}
      {notice && <p role="status" className="rounded-xl bg-success/10 px-3 py-2 text-sm text-success">{notice}</p>}
      {!events && !error && <p role="status" className="text-muted">Đang tải sự kiện…</p>}
      {error && <div className="space-y-3 rounded-xl border border-danger/30 bg-surface p-4">
        <p role="alert" className="text-danger">{error}</p>
        <button className={secondaryClass} type="button" onClick={() => { setError(""); setRequest((value) => value + 1); }}>Thử lại</button>
      </div>}
      {events?.length === 0 && <p className="rounded-xl border border-line bg-surface p-4 text-muted">Tổ chức này chưa có sự kiện.</p>}
      {events?.map((event) => (
        <article key={event.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
          <div className="min-w-0 space-y-1">
            <h2 className="break-words font-semibold text-fg">{event.title}</h2>
            <p className="text-sm text-muted">{dateFormat.format(new Date(event.starts_at))}{event.venue ? ` · ${event.venue}` : ""}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/events/${encodeURIComponent(event.id)}`} className="text-sm font-semibold text-accent hover:underline">Xem sự kiện</Link>
            <button type="button" disabled={editing !== null} className={secondaryClass} onClick={() => { setNotice(""); setEditing(event); }}>Sửa sự kiện</button>
          </div>
        </article>
      ))}
    </section>
  );
}
