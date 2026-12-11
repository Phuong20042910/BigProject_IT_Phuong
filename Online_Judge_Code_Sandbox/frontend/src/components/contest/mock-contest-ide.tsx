"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { IdeWorkspace } from "@/components/ide/ide-workspace";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/app-context";
import { isOpen, phaseAt, remainingSeconds, useMockContests, useMockNow, useMockRecord } from "@/lib/mock/contest-session";
import { useMockMonitor, type MockEventType } from "@/lib/mock/proctor-session";
import type { Language, Problem, Submission } from "@/lib/types";

export type MockFrame = { at: number; name: string; problemId: string; language: Language; code: string; event?: "Run" | "Submit" };

export function MockContestIde({ id, problem }: { id: string; problem: Problem }) {
  const { tenant, role, userName } = useApp();
  const { contests, update } = useMockContests(tenant.slug, id);
  const now = useMockNow();
  const [monitor, saveMonitor] = useMockMonitor(tenant.slug, id);
  const [, savePlayback] = useMockRecord<MockFrame[]>(`playback:${tenant.slug}:${id}`, []);
  const lastFrame = useRef(0);
  const [fullscreenError, setFullscreenError] = useState(false);
  const raw = contests.find((item) => item.id === id);
  const contest = raw && phaseAt(raw, now);
  const disqualified = monitor.actions.some((action) => action.name === userName && action.type === "DISQUALIFY");
  const allowed = contest && contest.problemIds.includes(problem.id) && ["CT", "ALL"].includes(role) &&
    !["DRAFT", "SCHEDULED"].includes(contest.status) && (!contest.clockAt || contest.registrations?.includes(userName));
  const proctoring = Boolean(allowed && !disqualified && contest?.proctoring && isOpen(contest));
  const activeEntry = Boolean(allowed && !disqualified && contest && isOpen(contest) && !contest.entrants?.includes(userName));
  const enterContest = useEffectEvent(() => {
    if (!raw) return;
    update(raw, (current) => (current.entrants?.includes(userName) ? current :
      { ...current, entrants: [...(current.entrants ?? []), userName] }));
  });
  useEffect(() => { if (activeEntry) enterContest(); }, [activeEntry, id, tenant.slug, userName]);
  function record(type: MockEventType, size?: number) {
    if (!proctoring || !raw || !isOpen(phaseAt(raw, Date.now()))) return;
    const at = Date.now();
    saveMonitor((current) => current.events.some((event) =>
      event.name === userName && event.type === type && at - event.at < 1200) ? current :
      { ...current, events: [...current.events, { id: crypto.randomUUID(), name: userName, type, at, size }] });
  }
  const recordEvent = useEffectEvent(record);
  useEffect(() => {
    if (!proctoring) return;
    const tab = () => { if (document.hidden) recordEvent("TAB_SWITCH"); };
    const blur = () => recordEvent("WINDOW_BLUR");
    const fullscreen = () => { if (!document.fullscreenElement) recordEvent("FULLSCREEN_EXIT"); };
    document.addEventListener("visibilitychange", tab);
    window.addEventListener("blur", blur);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      document.removeEventListener("visibilitychange", tab);
      window.removeEventListener("blur", blur);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [proctoring]);
  if (!now) return <p>Đang tải phòng thi…</p>;
  if (!contest || !allowed) {
    return <p>Phòng thi hoặc bài thi chưa khả dụng. <Link href={`/contests/${id}`}>Về chi tiết kỳ thi</Link></p>;
  }
  if (disqualified) return <p>Kết quả đã bị giám thị hủy. <Link href={`/contests/${id}`}>Về chi tiết kỳ thi</Link></p>;
  const warning = [...monitor.actions].reverse().find((item) => item.name === userName && item.type === "WARN");

  function submit(submission: Submission, failAt: number, delayMs: number) {
    if (!raw) return;
    update(raw, (current) => {
      const instant = Date.now();
      const live = phaseAt(current, instant);
      if (!isOpen(live)) return current;
      const minute = Math.max(0, live.durationMinutes - Math.ceil(remainingSeconds(live, instant) / 60));
      const subtaskScores = problem.subtasks?.map((subtask) => {
        const numbers = subtask.tests.match(/\d+/g)?.map(Number) ?? [];
        const lastTest = numbers[numbers.length - 1] ?? submission.totalTests;
        return submission.verdict === "AC" || (submission.verdict !== "CE" && lastTest < failAt) ? subtask.points : 0;
      });
      const score = subtaskScores?.reduce((sum, points) => sum + points, 0) ??
        (submission.verdict === "AC" ? 100 : 0);
      return {
        ...current,
        submissions: [...(current.submissions ?? []), { ...submission, minute, score, subtaskScores, judgedAt: instant + delayMs }],
        pending: [...(current.pending ?? []).filter((item) => item.until > instant),
          { id: submission.id, until: instant + delayMs }],
      };
    });
  }

  return <div className="space-y-3">
    {proctoring && <Button variant="secondary" onClick={async () => {
      try {
        await document.documentElement.requestFullscreen();
        setFullscreenError(false);
      } catch {
        setFullscreenError(true);
      }
    }}>Bật toàn màn hình</Button>}
    {fullscreenError && <p role="status">Trình duyệt chưa cho phép bật toàn màn hình.</p>}
    {warning && <p role="alert" className="rounded border border-warning p-3">Cảnh báo từ giám thị · {warning.reason}</p>}
    <IdeWorkspace problem={problem} contest={contest} secondsLeft={remainingSeconds(contest, now)}
      contestHistory={(contest.submissions ?? []).filter((sub) => sub.userName === userName && sub.problemId === problem.id &&
        !contest.pending?.some((item) => item.id === sub.id && item.until > now)).reverse()}
      onContestSubmit={submit} onLargePaste={(size) => record("LARGE_PASTE", size)}
      onPlayback={(code, language, event) => {
        const at = Date.now();
        if (!contest.codePlayback || !isOpen(phaseAt(contest, at)) || (!event && at - lastFrame.current < 600)) return;
        lastFrame.current = at;
        savePlayback((current) => [...current.slice(-399), { at, name: userName, problemId: problem.id, language, code, event }]);
      }} />
  </div>;
}
