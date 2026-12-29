import { computeAcmScoreboard } from "../scoring";
import type { AcmParticipant } from "../types";
import { contestBatches, contestProblems, getBatchProgress, type MockContest } from "./contest-session";
import { getProblem } from "./problems";
import type { MockAction } from "./proctor-session";

export function getContestStandings(contest: MockContest, actions: MockAction[], cutoff: number, frozen = false) {
  const problems = contestProblems(contest);
  const freezeMinute = contest.durationMinutes - contest.freezeMinutes;
  const excluded = new Set(actions.filter((action) => action.type === "DISQUALIFY" &&
    action.at <= cutoff).map((action) => action.name));
  const batches = contestBatches(contest).filter((batch) => getBatchProgress(batch, cutoff).done);
  const submissions = (contest.submissions ?? [])
    .filter((sub) => !excluded.has(sub.userName))
    .flatMap((sub) => {
      const judgedAt = sub.judgedAt ?? contest.pending?.find((item) => item.id === sub.id)?.until ?? 0;
      if (frozen && (sub.minute >= freezeMinute || judgedAt > cutoff)) return [{ ...sub, minute: freezeMinute }];
      if (judgedAt > cutoff) return [];
      const rejudged = batches.some((batch) => batch.submissionIds.indexOf(sub.id) >= batch.failed);
      if (!rejudged || sub.verdict !== "WA") return [sub];
      return [{ ...sub, verdict: "AC" as const, score: 100,
        subtaskScores: getProblem(sub.problemId)?.subtasks?.map((task) => task.points) }];
    });
  const visiblePeople = frozen
    ? submissions.filter((sub) => Date.parse(sub.submittedAt) <= cutoff)
    : submissions;
  const people = [...new Set([...(contest.registrations ?? []), ...visiblePeople.map((sub) => sub.userName)])]
    .filter((name) => !excluded.has(name));
  const acm: AcmParticipant[] = people.map((name) => ({
    userId: name,
    name,
    attempts: Object.fromEntries(problems.map(({ id, label }) => [
      label, submissions.filter((sub) => sub.userName === name && sub.problemId === id)
        .map((sub) => [sub.minute, sub.verdict]),
    ])),
  }));
  const acmRows = computeAcmScoreboard(acm, problems.map((p) => p.label), { frozen, freezeMinute }).rows;
  const ioiRows = people.map((name) => {
    const cells = problems.map((p) => {
      const attempts = submissions.filter((sub) => sub.userName === name && sub.problemId === p.id);
      const visible = attempts.filter((sub) => !frozen || sub.minute < freezeMinute);
      const subtasks = getProblem(p.id)?.subtasks ?? [];
      const score = subtasks.length
        ? subtasks.reduce((total, _, index) => total + Math.max(0, ...visible.map((sub) => sub.subtaskScores?.[index] ?? 0)), 0)
        : Math.max(0, ...visible.map((sub) => sub.score ?? 0));
      return { score, hidden: visible.length < attempts.length };
    });
    return { name, cells, total: cells.reduce((sum, cell) => sum + cell.score, 0) };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return { problems, people, excluded, acmRows, ioiRows };
}
