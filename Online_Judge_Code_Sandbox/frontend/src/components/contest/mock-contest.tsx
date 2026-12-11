"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/context/app-context";
import { ContestStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContestLifecycleStepper } from "./lifecycle-stepper";
import { MockRejudge } from "./mock-rejudge";
import { getContestStandings } from "@/lib/mock/contest-standings";
import { contestBatches, contestProblems, freezeTime, getBatchProgress, getFailedSubmissionIds, isOpen, phaseAt, remainingSeconds, useMockContests, useMockNow, withBatch } from "@/lib/mock/contest-session";
import { useMockMonitor } from "@/lib/mock/proctor-session";
import type { ContestStatus } from "@/lib/types";

export function MockContestPage({ id, scoreboard = false }: { id: string; scoreboard?: boolean }) {
  const { tenant, role, userName } = useApp();
  const { contests, update } = useMockContests(tenant.slug, id);
  const now = useMockNow();
  const [monitor] = useMockMonitor(tenant.slug, id);
  const [internal, setInternal] = useState(false);
  const [confirm, setConfirm] = useState<"SCHEDULED" | "FINALIZED" | null>(null);
  const [accepted, setAccepted] = useState(false);
  const raw = contests.find((item) => item.id === id);
  if (!now) return <p>Đang tải kỳ thi…</p>;
  if (!raw || (role === "CT" && raw.status === "DRAFT")) {
    return <p>Kỳ thi không khả dụng. <Link href="/contests">Về danh sách</Link></p>;
  }

  const contest = phaseAt(raw, now);
  const problems = contestProblems(contest);
  const organizer = role === "PS" || role === "TA" || role === "ALL";
  const participant = role === "CT" || role === "ALL";
  const canPublish = role === "TA" || role === "ALL";
  const canSeeInternal = canPublish || role === "PR";
  const registered = contest.registrations?.includes(userName);
  const batchProgress = contest.batch && getBatchProgress(contest.batch, now);
  const judging = Boolean(contest.pending?.some((item) => item.until > now));
  const hasPending = judging || Boolean(batchProgress && !batchProgress.done);
  const allBatches = contestBatches(contest);
  const failedIds = getFailedSubmissionIds(allBatches, now);
  const canFinalize = !hasPending && !failedIds.length;
  const seconds = remainingSeconds(contest, now);
  const endsAt = contest.endAt ?? Date.parse(contest.startsAt) + contest.durationMinutes * 60_000;
  const frozen = contest.freezeMinutes > 0 &&
    ["FROZEN", "ENDED", "SYSTEM_REJUDGE"].includes(contest.status) && !(internal && canSeeInternal);
  const cutoff = frozen ? freezeTime(contest) ?? now : contest.finalizedAt ?? now;
  const { people, acmRows, ioiRows } = getContestStandings(contest, monitor.actions, cutoff, frozen);

  function move(status: ContestStatus) {
    if (!raw) return;
    update(raw, (current) => {
      const instant = Date.now();
      if (status === "RUNNING") return {
        ...current, status, clockAt: instant, endAt: instant + current.durationMinutes * 60_000,
      };
      if (status === "FROZEN") return { ...current, status, freezeAt: instant, endAt: instant + current.freezeMinutes * 60_000 };
      if (status === "ENDED") return { ...current, status, endAt: instant,
        freezeAt: Math.min(instant, freezeTime(phaseAt(current, instant)) ?? instant) };
      if (status === "SCHEDULED") return { ...current, status, scheduledInDemo: true };
      if (status === "FINALIZED") return { ...current, status, finalizedAt: instant };
      return { ...current, status };
    });
    setConfirm(null);
  }

  return (
    <div className="space-y-5">
      <Link href={scoreboard ? `/contests/${id}` : "/contests"} className="text-primary">
        {scoreboard ? "← Chi tiết kỳ thi" : "← Danh sách kỳ thi"}
      </Link>
      <section className="space-y-4 rounded-xl border border-line bg-card p-6">
        <div className="flex flex-wrap items-center gap-3">
          <ContestStatusBadge status={contest.status} />
          <span className="text-sm text-muted">{contest.scoringType === "IOI" ? "IOI" : "ACM-ICPC"}</span>
        </div>
        <h1 className="text-2xl font-semibold">{scoreboard ? "Bảng xếp hạng · " : ""}{contest.title}</h1>
        {scoreboard ? <>
          {canSeeInternal && <label className="flex gap-2">
            <input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} />
            Xem bảng nội bộ
          </label>}
          {frozen && <p role="status" className="text-warning">Bảng công khai đang đóng băng. Các lượt nộp bị che đang chờ công bố.</p>}
          {contest.status === "FINALIZED" && <p role="status">Kết quả chính thức</p>}
          {!people.length ? <p className="text-muted">Chưa có thí sinh trên bảng xếp hạng.</p> :
          <div className="overflow-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead><tr className="border-b border-line">
                <th className="p-3">Hạng</th><th>Thí sinh</th>
                <th>{contest.scoringType === "IOI" ? "Tổng điểm" : "Đã giải / Phạt"}</th>
                {problems.map((p) => <th key={p.id}>{p.label}</th>)}
              </tr></thead>
              <tbody>{contest.scoringType === "IOI" ? ioiRows.map((row) => (
                <tr key={row.name} className="border-b border-line">
                  <td className="p-3">{ioiRows.findIndex((item) => item.total === row.total) + 1}</td><td>{row.name}</td><td>{row.total}</td>
                  {row.cells.map((cell, i) => <td key={problems[i].id}>{cell.hidden ? `${cell.score} · Chờ công bố` : cell.score}</td>)}
                </tr>
              )) : acmRows.map((row) => (
                <tr key={row.userId} className="border-b border-line">
                  <td className="p-3">{row.rank}</td><td>{row.name}</td><td>{row.solved} / {row.penalty}′</td>
                  {problems.map(({ id: problemId, label }) => {
                    const cell = row.cells[label];
                    return <td key={problemId}>{cell.pendingCount ? "Chờ công bố" : cell.accepted ? `AC · ${cell.acMinute}′` : cell.wrongAttempts || "—"}</td>;
                  })}
                </tr>
              ))}</tbody>
            </table>
          </div>}
        </> : <>
          <p className="text-muted">{contest.description}</p>
          <p className="text-sm">Lịch bắt đầu {new Date(contest.startsAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} (UTC+7) · {contest.durationMinutes} phút</p>
          {contest.status === "SCHEDULED" && <p>Đến giờ thi sau {Math.max(0, Math.ceil((Date.parse(contest.startsAt) - now) / 60_000))} phút</p>}
          {isOpen(contest) && <p>Hạn nộp {new Date(endsAt).toLocaleTimeString("vi-VN")} · còn {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>}
          <ContestLifecycleStepper status={contest.status} />
          <div className="flex flex-wrap items-center gap-3">
            {participant && contest.status === "SCHEDULED" &&
              <Button disabled={registered} onClick={() => update(contest, (current) => ({
                ...current, registrations: [...new Set([...(current.registrations ?? []), userName])],
              }))}>{registered ? "Đã đăng ký" : "Đăng ký"}</Button>}
            {organizer && contest.status === "DRAFT" &&
              <Button disabled={!problems.length || Date.parse(contest.startsAt) <= now} onClick={() => setConfirm("SCHEDULED")}>Lên lịch</Button>}
            {organizer && contest.status === "SCHEDULED" && <Button variant="secondary" onClick={() => move("RUNNING")}>Demo · Đến giờ thi</Button>}
            {organizer && contest.status === "RUNNING" && contest.freezeMinutes > 0 &&
              <Button variant="secondary" onClick={() => move("FROZEN")}>Demo · Đến giờ đóng băng</Button>}
            {organizer && isOpen(contest) && <Button variant="secondary" onClick={() => move("ENDED")}>Demo · Đến giờ kết thúc</Button>}
            {canPublish && contest.status === "ENDED" &&
              <Button disabled={!canFinalize} onClick={() => setConfirm("FINALIZED")}>Chốt và công bố</Button>}
            {hasPending && <span role="status">Đang chấm bài nộp</span>}
            {!!failedIds.length && <span role="status">Còn {failedIds.length} bài lỗi cần tái chấm</span>}
            {!(role === "PS" || contest.status === "DRAFT" || contest.status === "SCHEDULED") &&
              <Link className="text-primary underline" href={`/contests/${id}/scoreboard`}>Bảng xếp hạng</Link>}
          </div>
          {participant && isOpen(contest) && <div className="space-y-3">
            {contest.proctoring || contest.codePlayback ? <label className="flex items-center gap-2">
              <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
              Tôi đã đọc thông báo {contest.proctoring && "giám sát phòng thi"}{contest.proctoring && contest.codePlayback && " và "}{contest.codePlayback && "ghi nhận thay đổi mã nguồn"}.
            </label> : null}
            {registered || !contest.clockAt ? (accepted || (!contest.proctoring && !contest.codePlayback)) &&
              problems[0] && <Link className="font-medium text-primary underline" href={`/problems/${problems[0].id}?contestId=${id}`}>Vào thi</Link>
              : <p className="text-muted">Cần đăng ký trước giờ thi.</p>}
          </div>}
          {canPublish && ["RUNNING", "FROZEN", "ENDED"].includes(contest.status) &&
            <MockRejudge now={now} problems={contest.problemIds}
              items={contest.submissions ?? []} disabled={judging}
              batch={contest.batch} failedIds={failedIds}
              onStart={(batch) => update(contest, (current) =>
                current.status === "FINALIZED" || (current.batch && !getBatchProgress(current.batch, Date.now()).done)
                  ? current : withBatch(current, batch))} />}
        </>}
      </section>
      {confirm && <section role="dialog" aria-label="Xác nhận kỳ thi" className="space-y-3 rounded-xl border border-line bg-card p-5">
        <h2 className="font-semibold">{confirm === "SCHEDULED" ? "Xác nhận lên lịch" : "Xác nhận công bố"}</h2>
        <p>{contest.title} · {problems.length} bài · {contest.freezeMinutes} phút đóng băng</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>Hủy</Button>
          <Button disabled={confirm === "FINALIZED" && !canFinalize} onClick={() => move(confirm)}>Xác nhận</Button>
        </div>
      </section>}
    </div>
  );
}
