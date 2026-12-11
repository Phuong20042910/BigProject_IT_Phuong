"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { ACM_PARTICIPANTS, CONTESTS, IOI_EXAMPLE } from "./judge";
import type { Contest, Submission } from "../types";

export function useMockRecord<T>(key: string, fallback: T): [T, (change: (previous: T) => T) => void] {
  const storageKey = "cj.mock:" + key;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(storageKey), () => null);
  function update(change: (previous: T) => T) {
    const current = localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, JSON.stringify(change(current ? JSON.parse(current) : fallback)));
    window.dispatchEvent(new Event("cj-mock-change"));
  }
  return [raw ? JSON.parse(raw) : fallback, update];
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("cj-mock-change", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("cj-mock-change", notify);
  };
}

export type MockSubmission = Submission & { minute: number; judgedAt?: number; score?: number; subtaskScores?: number[] };
export type MockBatch = {
  id: string;
  reason: string;
  problemId?: string;
  startedAt: number;
  submissionIds: string[];
  failed: number;
};
export type MockContest = Contest & {
  scheduledInDemo?: boolean;
  finalizedAt?: number;
  endAt?: number;
  freezeAt?: number;
  clockAt?: number;
  registrations?: string[];
  entrants?: string[];
  submissions?: MockSubmission[];
  pending?: { id: string; until: number }[];
  batch?: MockBatch;
  priorBatches?: MockBatch[];
};

export function withBatch(contest: MockContest, batch: MockBatch): MockContest {
  return { ...contest, batch, priorBatches: [...(contest.priorBatches ?? []), ...(contest.batch ? [contest.batch] : [])] };
}

export function contestBatches(contest: MockContest) {
  return [...(contest.priorBatches ?? []), ...(contest.batch ? [contest.batch] : [])];
}

const INTERVAL = 1200;

export function getBatchProgress(batch: MockBatch, now: number) {
  const processed = Math.min(batch.submissionIds.length, Math.max(0, Math.floor((now - batch.startedAt) / INTERVAL)));
  const done = processed === batch.submissionIds.length;
  return { processed, done, failed: done ? batch.failed : 0 };
}

export function getFailedSubmissionIds(batches: MockBatch[], now: number) {
  const failed = new Set<string>();
  for (const batch of batches) {
    if (!getBatchProgress(batch, now).done) continue;
    batch.submissionIds.forEach((id, index) => {
      if (index < batch.failed) failed.add(id);
      else failed.delete(id);
    });
  }
  return [...failed];
}

const fixtures: MockContest[] = CONTESTS.map((contest) => {
  const sample = (problemId: string, userName: string, minute: number, verdict: Submission["verdict"], suffix: number): MockSubmission => ({
    id: `${contest.id}:${userName}:${problemId}:${suffix}`,
    contestId: contest.id, problemId, problemTitle: problemId, userName, minute, verdict,
    language: "python311", submittedAt: contest.startsAt, sourceCode: "", totalTests: 0,
  });
  if (contest.id === "icpc-mock-2026") return {
    ...contest, submissions: ACM_PARTICIPANTS.flatMap((person) => contestProblems(contest).flatMap(({ id, label }) =>
      (person.attempts[label] ?? []).map(([minute, verdict], index) => sample(id, person.name, minute, verdict, index)))),
  };
  if (contest.status === "FINALIZED") return {
    ...contest, submissions: IOI_EXAMPLE.attempts.map((attempt, index) => ({
      ...sample("P006", IOI_EXAMPLE.participant, 15 + index, "WA", index),
      subtaskScores: attempt.scores, score: attempt.scores.reduce((sum, score) => sum + score, 0),
    })),
  };
  return contest;
});

export function useMockContests(tenant: string, viewedContestId?: string) {
  const [overrides, setOverrides] = useMockRecord<Record<string, MockContest>>("contests:" + tenant, {});
  const contests: MockContest[] = [
    ...Object.values(overrides),
    ...fixtures.filter((contest) => !overrides[contest.id]),
  ];
  function update(contest: MockContest, change: (value: MockContest) => MockContest) {
    setOverrides((all) => ({ ...all, [contest.id]: change(all[contest.id] ?? contest) }));
  }
  const initializeClock = useEffectEvent(() => {
    const demo = contests.find((contest) => contest.id === viewedContestId);
    if (demo?.id !== "icpc-mock-2026" || demo.status !== "FROZEN" || demo.endAt !== undefined) return;
    update(demo, (current) => {
      if (current.endAt !== undefined || current.status !== "FROZEN") return current;
      const freezeAt = Date.now();
      return { ...current, freezeAt, endAt: freezeAt + current.freezeMinutes * 60_000 };
    });
  });
  useEffect(() => { initializeClock(); }, [tenant, viewedContestId]);
  return { contests, update };
}

export function freezeTime(contest: MockContest) {
  return contest.freezeAt ?? (contest.endAt === undefined ? undefined : contest.endAt - contest.freezeMinutes * 60_000);
}

export function contestProblems(contest: Contest) {
  return contest.problemIds.map((id, index) => ({ id, label: String.fromCharCode(65 + index) }));
}

export function isOpen(contest: Contest) {
  return contest.status === "RUNNING" || contest.status === "FROZEN";
}

export function remainingSeconds(contest: MockContest, now: number) {
  if (!isOpen(contest)) return 0;
  return contest.endAt === undefined ? (contest.status === "FROZEN" ? contest.freezeMinutes : contest.durationMinutes) * 60 :
    Math.max(0, Math.ceil((contest.endAt - now) / 1000));
}

export function phaseAt(contest: MockContest, now: number): MockContest {
  if (contest.status === "SCHEDULED" && contest.scheduledInDemo && now >= Date.parse(contest.startsAt)) {
    const clockAt = Date.parse(contest.startsAt);
    return phaseAt({ ...contest, status: "RUNNING", clockAt,
      endAt: clockAt + contest.durationMinutes * 60_000 }, now);
  }
  if (!isOpen(contest) || !contest.endAt) return contest;
  const seconds = remainingSeconds(contest, now);
  if (seconds === 0) return { ...contest, status: "ENDED" };
  if (contest.freezeMinutes && seconds <= contest.freezeMinutes * 60) return { ...contest, status: "FROZEN" };
  return contest;
}

export function subscribeClock(notify: () => void) {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
}

export function useMockNow() {
  return useSyncExternalStore(subscribeClock, getMockSecond, () => 0) * 1000;
}

function getMockSecond() {
  return Math.floor(Date.now() / 1000);
}
