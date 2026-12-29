"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { LiveContest, LiveLeaderboard, LiveProblem } from "@/lib/api/live-api";
import { useApiAction, useApiResource, useLiveSession } from "./live-session";

export function LiveContestList() {
  const { session } = useLiveSession();
  const { data, error, reload } = useApiResource<LiveContest[]>("/contests");
  const [creating, setCreating] = useState(false);
  const canCreate = session?.user.roles.some((role) => role === "TA" || role === "PS");
  return <div className="space-y-4">
    <h1 className="text-2xl font-semibold">Kỳ thi</h1>
    {canCreate && <Button onClick={() => setCreating(!creating)}>{creating ? "Đóng biểu mẫu" : "Tạo kỳ thi"}</Button>}
    {creating && <ContestForm />}
    {error && <p role="alert">{error} <Button onClick={reload}>Tải lại</Button></p>}
    {!data && !error && <p>Đang tải kỳ thi…</p>}
    {data?.length === 0 && <p>Chưa có kỳ thi.</p>}
    <ul className="space-y-2">{data?.map((contest) => <li key={contest.id} className="rounded border border-line bg-card p-4">
      <Link className="font-semibold text-primary" href={`/contests/${contest.id}`}>{contest.title}</Link>
      <p>{contest.status} · {contest.scoringType} · {new Date(contest.startsAt).toLocaleString("vi-VN")}</p>
    </li>)}</ul>
  </div>;
}

function localInput(value: string | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(+date - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function ContestForm({ contest, saved }: { contest?: LiveContest; saved?: () => void }) {
  const router = useRouter();
  const { api } = useLiveSession();
  const problems = useApiResource<LiveProblem[]>("/admin/problems?status=PUBLISHED");
  const publicProblems = useApiResource<LiveProblem[]>("/problems");
  const available = new Map([...(problems.data ?? []), ...(publicProblems.data ?? [])].map((item) => [item.id, item]));
  const [ids, setIds] = useState(contest?.problems?.map((problem) => problem.problemId) ?? []);
  const action = useApiAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    void action.run(async () => {
      const data = await api<LiveContest>("/admin/contests" + (contest ? "/" + contest.id : ""), contest ? "PUT" : "POST", {
        title: text("title"), description: text("description"),
        startsAt: new Date(text("startsAt")).toISOString(), endsAt: new Date(text("endsAt")).toISOString(),
        freezeMinutes: Number(text("freezeMinutes")), wrongPenaltyMinutes: Number(text("wrongPenaltyMinutes")),
        scoringType: text("scoringType"), problemIds: ids,
      });
      if (contest) saved?.();
      else router.push(`/contests/${data.id}`);
    });
  }
  return <form onSubmit={submit} className="space-y-3 rounded border border-line bg-card p-4">
    <label className="block">Tên kỳ thi<input name="title" className="input" required maxLength={200} defaultValue={contest?.title} /></label>
    <label className="block">Mô tả<textarea name="description" className="input" defaultValue={contest?.description} /></label>
    <div className="grid gap-3 md:grid-cols-2">
      <label>Giờ bắt đầu<input className="input" name="startsAt" type="datetime-local" required defaultValue={localInput(contest?.startsAt)} /></label>
      <label>Giờ kết thúc<input className="input" name="endsAt" type="datetime-local" required defaultValue={localInput(contest?.endsAt)} /></label>
      <label>Đóng băng (phút)<input className="input" name="freezeMinutes" type="number" min={0} defaultValue={contest?.freezeMinutes ?? 0} /></label>
      <label>Phạt mỗi lần sai (phút)<input className="input" name="wrongPenaltyMinutes" type="number" min={0} defaultValue={contest?.wrongPenaltyMinutes ?? 20} /></label>
      <label>Luật tính điểm<select className="input" name="scoringType" defaultValue={contest?.scoringType ?? "ACM_ICPC"}><option>ACM_ICPC</option><option>IOI</option></select></label>
    </div>
    <fieldset><legend>Đề đã công bố</legend>
      {!available.size && <p>{problems.error && publicProblems.error ? problems.error : "Chưa có đề khả dụng."}</p>}
      {[...available.values()].map((problem) => <label key={problem.id} className="block">
        <input type="checkbox" checked={ids.includes(problem.id)} onChange={(event) =>
          setIds((current) => event.target.checked ? [...current, problem.id] : current.filter((id) => id !== problem.id))} /> {problem.title}
      </label>)}
    </fieldset>
    <Button type="submit" variant="primary" disabled={action.busy}>Lưu nháp</Button>
    {action.message && <p role={action.failed ? "alert" : "status"}>{action.message}</p>}
  </form>;
}

export function LiveContestDetail({ id }: { id: string }) {
  const { api, session } = useLiveSession();
  const router = useRouter();
  const path = "/contests/" + id;
  const { data, error, reload } = useApiResource<LiveContest>(path);
  const [editing, setEditing] = useState(false);
  const action = useApiAction(reload);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!data) return;
    const offset = Date.parse(data.serverTime) - Date.now();
    const timer = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(timer);
  }, [data]);
  const timestamp = now ?? Date.parse(data?.serverTime ?? "");
  const roles = session?.user.roles ?? [];
  if (error) return <p role="alert">{error} <Button onClick={reload}>Tải lại</Button></p>;
  if (!data) return <p>Đang tải kỳ thi…</p>;
  const canManage = roles.includes("TA") || (roles.includes("PS") && data.createdById === session?.user.id);
  const started = timestamp >= Date.parse(data.startsAt);
  const ended = timestamp >= Date.parse(data.endsAt);
  const active = data.status !== "DRAFT" && data.status !== "FINALIZED" && started && !ended;
  const status = data.status === "DRAFT" || data.status === "FINALIZED" ? data.status : ended ? "ENDED"
    : !started ? "SCHEDULED" : data.freezeMinutes && Date.parse(data.endsAt) - timestamp <= data.freezeMinutes * 60_000 ? "FROZEN" : "RUNNING";
  const admin = "/admin" + path;
  return <div className="space-y-4">
    <Link className="text-primary" href="/contests">← Kỳ thi</Link>
    <h1 className="text-2xl font-semibold">{data.title}</h1><p>{data.description}</p>
    <p>{status} · {data.scoringType} · {data.problemCount} bài · Hạn {new Date(data.endsAt).toLocaleString("vi-VN")}</p>
    {active && <p>Thời gian còn lại: {Math.max(0, Math.ceil((Date.parse(data.endsAt) - timestamp) / 1000))} giây</p>}
    <div className="flex flex-wrap gap-2">
      {canManage && status === "DRAFT" && <>
        <Button onClick={() => setEditing(!editing)}>Sửa bản nháp</Button>
        <Button disabled={action.busy || !data.problemCount} onClick={() => void action.run(() => api(admin + "/schedule", "POST"))}>Lên lịch</Button>
      </>}
      {roles.includes("CT") && status === "SCHEDULED" && <Button disabled={action.busy || Boolean(data.participant)}
        onClick={() => void action.run(() => api(path + "/register", "POST"))}>{data.participant ? "Đã đăng ký" : "Đăng ký"}</Button>}
      {active && data.participant && <Button variant="primary" disabled={action.busy} onClick={() => void action.run(async () => {
        const entered = await api<{ contest: LiveContest }>(path + "/enter");
        const code = entered.contest.problems?.[0]?.code;
        if (code) router.push(`/problems/${code}?contestId=${id}`);
      })}>Vào thi</Button>}
      {status !== "DRAFT" && <Link className="rounded border border-line px-3 py-2 text-primary" href={path + "/scoreboard"}>Bảng xếp hạng</Link>}
      {roles.includes("TA") && status === "ENDED" && <Button disabled={action.busy} onClick={() => {
        if (window.confirm("Công bố kết quả chính thức của kỳ thi này?")) void action.run(() => api(admin + "/finalize", "POST"));
      }}>Chốt và công bố</Button>}
    </div>
    {editing && canManage && status === "DRAFT" && <ContestForm contest={data} saved={() => { setEditing(false); reload(); }} />}
    {roles.includes("TA") && status === "ENDED" && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      const submissionId = String(new FormData(event.currentTarget).get("submissionId")).trim();
      void action.run(() => api(admin + "/submissions/" + encodeURIComponent(submissionId) + "/retry", "POST"), "Đã yêu cầu chấm lại.");
    }}>
      <label>Mã bài nộp cần khôi phục<input name="submissionId" className="input" required /></label>
      <Button type="submit" disabled={action.busy}>Thử lại bài lỗi hệ thống</Button>
    </form>}
    {action.message && <p role={action.failed ? "alert" : "status"}>{action.message}</p>}
  </div>;
}

export function LiveScoreboard({ id }: { id: string }) {
  const [internal, setInternal] = useState(false);
  const { session } = useLiveSession();
  const { data, error, reload } = useApiResource<LiveLeaderboard>(`/contests/${id}/leaderboard?internal=${internal}`);
  const { data: contest } = useApiResource<LiveContest>("/contests/" + id);
  const roles = session?.user.roles ?? [];
  const canView = roles.includes("PR") || roles.includes("TA") || (roles.includes("PS") && contest?.createdById === session?.user.id);
  const codes = [...new Set(data?.rows.flatMap((row) => Object.keys(row.problemResults)))].sort();
  return <div className="space-y-3">
    <Link className="text-primary" href={`/contests/${id}`}>← Chi tiết kỳ thi</Link>
    <h1 className="text-2xl font-semibold">Bảng xếp hạng {contest?.title}</h1>
    {canView && <label className="mr-4"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} /> Xem bảng nội bộ</label>}
    <Button onClick={reload}>Tải lại BXH</Button>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p>Đang tải BXH…</p>}
    {data && <>
      {data.frozen && <p>Đang đóng băng bảng công khai.</p>}
      {data.status === "FINALIZED" && <p>Kết quả chính thức</p>}
      {data.rows.length ? <div className="overflow-auto"><table className="w-full text-left">
        <thead><tr><th>Hạng</th><th>Thí sinh</th><th>{data.scoringType === "IOI" ? "Điểm" : "Đã giải / phạt"}</th>{codes.map((code) => <th key={code}>{code}</th>)}</tr></thead>
        <tbody>{data.rows.map((row) => <tr className="border-t border-line" key={row.userId}>
          <td>{row.rank}</td><td>{row.fullName}</td><td>{data.scoringType === "IOI" ? row.totalScore : `${row.solvedCount} / ${row.penaltyMinutes}′`}</td>
          {codes.map((code) => { const cell = row.problemResults[code]; return <td key={code}>
            {cell?.score ?? (cell?.acceptedMinute != null ? `AC · ${cell.acceptedMinute}′` : cell?.wrongAttempts || "—")}
            {!!cell?.pending && ` · ${cell.pending} chờ công bố/chấm`}
          </td>; })}
        </tr>)}</tbody>
      </table></div> : <p>Chưa có thí sinh.</p>}
    </>}
  </div>;
}

