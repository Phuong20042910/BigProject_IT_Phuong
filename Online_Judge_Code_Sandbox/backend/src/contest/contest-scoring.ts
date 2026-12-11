import { ContestStatus as ContestPhase, ScoringType } from '@prisma/client';

type Timeline = { status: ContestPhase; startsAt: Date; endsAt: Date; freezeMinutes: number };
export const freezeAt = (contest: Timeline) => new Date(+contest.endsAt - contest.freezeMinutes * 60_000);
export function phaseAt(contest: Timeline, now: Date): ContestPhase {
  if (contest.status === 'DRAFT' || contest.status === 'FINALIZED' || contest.status === 'CANCELLED') return contest.status;
  if (now >= contest.endsAt) return 'ENDED';
  if (now < contest.startsAt) return 'SCHEDULED';
  return contest.freezeMinutes > 0 && now >= freezeAt(contest) ? 'FROZEN' : 'RUNNING';
}

export type ScoreAttempt = {
  userId: string;
  problemId: string;
  submittedAt: Date;
  judgment?: { verdict: string; subtaskScores: unknown };
};

export function scoreContest(
  contest: { scoringType: ScoringType; startsAt: Date; wrongPenaltyMinutes: number },
  problems: { problemId: string; code: string; maxScore: number | null }[],
  participants: { userId: string; fullName: string }[],
  attempts: ScoreAttempt[],
) {
  const attemptsByUser = new Map<string, Map<string, ScoreAttempt[]>>();
  for (const attempt of attempts) {
    const byProblem = attemptsByUser.get(attempt.userId) ?? new Map<string, ScoreAttempt[]>();
    const entries = byProblem.get(attempt.problemId) ?? [];
    entries.push(attempt);
    byProblem.set(attempt.problemId, entries);
    attemptsByUser.set(attempt.userId, byProblem);
  }
  const rows = participants.map(({ userId, fullName }) => {
    let solvedCount = 0;
    let penaltyMinutes = 0;
    let totalScore = 0;
    const problemResults = Object.fromEntries(problems.map(({ problemId, code, maxScore }) => {
      const submissions = attemptsByUser.get(userId)?.get(problemId) ?? [];
      const pending = submissions.filter((item) => !item.judgment || item.judgment.verdict === 'SYSTEM_ERROR').length;
      const judged = submissions.filter((item) => item.judgment && item.judgment.verdict !== 'SYSTEM_ERROR');
      if (contest.scoringType === 'IOI') {
        const best: Record<string, number> = {};
        for (const { judgment } of judged) {
          const scores = judgment?.subtaskScores;
          if (!scores || typeof scores !== 'object' || Array.isArray(scores)) continue;
          for (const [id, points] of Object.entries(scores)) {
            if (typeof points === 'number') best[id] = Math.max(best[id] ?? 0, points);
          }
        }
        const score = Math.min(maxScore ?? 0, Object.values(best).reduce((sum, points) => sum + points, 0));
        totalScore += score;
        return [code, { score, maxScore: maxScore ?? 0, pending }];
      }
      const firstAc = judged.findIndex((item) => item.judgment?.verdict === 'AC');
      const wrongAttempts = (firstAc < 0 ? judged : judged.slice(0, firstAc))
        .filter((item) => item.judgment?.verdict !== 'CE').length;
      const acceptedMinute = firstAc < 0 ? null : Math.floor((+judged[firstAc].submittedAt - +contest.startsAt) / 60_000);
      if (acceptedMinute !== null) {
        solvedCount++;
        penaltyMinutes += acceptedMinute + wrongAttempts * contest.wrongPenaltyMinutes;
      }
      return [code, { acceptedMinute, wrongAttempts, pending }];
    }));
    return { userId, fullName, solvedCount, penaltyMinutes, totalScore, problemResults };
  });
  const compare = contest.scoringType === 'IOI'
    ? (a: typeof rows[number], b: typeof rows[number]) => b.totalScore - a.totalScore
    : (a: typeof rows[number], b: typeof rows[number]) => b.solvedCount - a.solvedCount || a.penaltyMinutes - b.penaltyMinutes;
  rows.sort((a, b) => compare(a, b) || a.userId.localeCompare(b.userId));
  let rank = 0;
  return rows.map((row, index) => {
    if (!index || compare(rows[index - 1], row)) rank = index + 1;
    return { ...row, rank };
  });
}
