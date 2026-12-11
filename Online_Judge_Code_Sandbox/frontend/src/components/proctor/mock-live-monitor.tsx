"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/app-context";
import { useMockContests } from "@/lib/mock/contest-session";
import { useMockMonitor, type MockAction } from "@/lib/mock/proctor-session";

const labels = { WARN: "Gửi cảnh báo", WATCH: "Đánh dấu theo dõi", DISQUALIFY: "Hủy kết quả" };

export function MockLiveMonitor() {
  const { tenant } = useApp();
  const { contests } = useMockContests(tenant.slug);
  const [contestId, setContestId] = useState("icpc-mock-2026");
  const contest = contests.find((item) => item.id === contestId);
  return <section className="mb-5 space-y-3 rounded-xl border border-line bg-card p-5">
    <h2 className="font-semibold">Giám sát phiên thi mock</h2>
    <label>Kỳ thi <select value={contestId} onChange={(e) => setContestId(e.target.value)}>
      {contests.filter((item) => item.proctoring).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
    </select></label>
    <Timeline key={tenant.slug + ":" + contestId} tenant={tenant.slug} contestId={contestId}
      registered={[...(contest?.registrations ?? []), ...(contest?.entrants ?? []), ...(contest?.submissions ?? []).map((item) => item.userName)]}
      finalized={contest?.status === "FINALIZED"} />
  </section>;
}

function Timeline({ tenant, contestId, registered, finalized }: {
  tenant: string; contestId: string; registered: string[]; finalized: boolean;
}) {
  const { userName } = useApp();
  const [monitor, save] = useMockMonitor(tenant, contestId);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [name, setName] = useState("");
  const [action, setAction] = useState<MockAction["type"] | null>(null);
  const [reason, setReason] = useState("");
  const people = [...new Set([...registered, ...monitor.events.map((event) => event.name)])]
    .filter((person) => person.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const events = monitor.events.filter((event) => event.name === name && (!type || event.type === type));
  const disqualified = monitor.actions.some((item) => item.name === name && item.type === "DISQUALIFY");
  return <div className="space-y-3">
    <label>Tìm thí sinh <input className="rounded border border-line px-2" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <label> Loại sự kiện <select value={type} onChange={(event) => setType(event.target.value)}>
      <option value="">Tất cả</option>
      {["TAB_SWITCH", "WINDOW_BLUR", "FULLSCREEN_EXIT", "LARGE_PASTE"].map((item) => <option key={item}>{item}</option>)}
    </select></label>
    {people.length === 0 && <p>Chưa có phiên hoặc sự kiện khớp bộ lọc.</p>}
    <div className="flex flex-wrap gap-2">{people.map((person) =>
      <Button key={person} variant={person === name ? "primary" : "secondary"} onClick={() => { setName(person); setAction(null); setReason(""); }}>
        {person} · {monitor.events.filter((event) => event.name === person).length} sự kiện
      </Button>)}</div>
    {name && people.includes(name) && <>
      <h3 className="font-semibold">{name}</h3>
      {disqualified && <p role="status">Đã hủy kết quả</p>}
      {finalized && <p role="status">Kỳ thi đã công bố kết quả.</p>}
      {events.length ? <ul>{[...events].reverse().map((event) => <li key={event.id}>
        {new Date(event.at).toLocaleTimeString("vi-VN")} · {event.type}{event.size ? ` · ${event.size} dòng` : ""}
      </li>)}</ul> : <p>Chưa có sự kiện khớp bộ lọc.</p>}
      <div className="flex flex-wrap gap-2">{(Object.keys(labels) as MockAction["type"][]).map((item) =>
        <Button key={item} variant="secondary" disabled={finalized || disqualified} onClick={() => { setAction(item); setReason(""); }}>{labels[item]}</Button>)}</div>
      {action && !finalized && !disqualified && <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault();
        if (!reason.trim()) return;
        save((current) => current.actions.some((item) => item.name === name && item.type === "DISQUALIFY") ? current :
          { ...current, actions: [...current.actions, { id: crypto.randomUUID(), name, type: action, reason: reason.trim(), at: Date.now(), actor: userName }] });
        setAction(null);
        setReason("");
      }}>
        <label>{labels[action]} · {name} <input required className="rounded border border-line px-2" value={reason} onChange={(event) => setReason(event.target.value)} /></label>
        <Button type="button" variant="ghost" onClick={() => setAction(null)}>Hủy</Button>
        <Button disabled={!reason.trim()} type="submit">Xác nhận</Button>
      </form>}
      <ul>{monitor.actions.filter((item) => item.name === name).map((item) =>
        <li key={item.id}>{new Date(item.at).toLocaleTimeString("vi-VN")} · {labels[item.type]} · {item.reason}</li>)}</ul>
    </>}
  </div>;
}
