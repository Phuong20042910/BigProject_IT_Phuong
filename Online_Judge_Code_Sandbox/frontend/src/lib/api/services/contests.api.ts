import type { Contest, Difficulty, ScoringType } from "@/lib/types";
import { apiFetch, generateIdempotencyKey, type RequestContext } from "../client";

export interface AvailableContestProblem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  scoringType: ScoringType;
}

export interface CreateContestPayload {
  title: string;
  description: string;
  startsAt: string;
  durationMinutes: number;
  freezeMinutes: number;
  scoringType: ScoringType;
  problemIds: string[];
  proctoring: boolean;
  codePlayback: boolean;
}

export const contestsApi = {
  list: (ctx?: RequestContext) =>
    apiFetch<Contest[]>("/api/v1/contests", { ctx }),

  listAvailableProblems: (ctx?: RequestContext) =>
    apiFetch<AvailableContestProblem[]>("/api/v1/contests/available-problems", { ctx }),

  create: (payload: CreateContestPayload, ctx?: RequestContext) =>
    apiFetch<Contest>("/api/v1/contests", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  register: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ registeredAt: string }>(`/api/v1/contests/${contestId}/register`, {
      method: "POST",
      ctx,
    }),

  enter: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ contest: Contest; serverTime: string }>(`/api/v1/contests/${contestId}/enter`, { ctx }),

  getLeaderboard: (contestId: string, internal = false, ctx?: RequestContext) =>
    apiFetch<{ scoringType: ScoringType; frozen: boolean; rows: unknown[] }>(
      `/api/v1/contests/${contestId}/leaderboard?internal=${internal}`,
      { ctx },
    ),

  finalize: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ status: "FINALIZED" }>(`/api/v1/admin/contests/${contestId}/finalize`, {
      method: "POST",
      ctx,
    }),

  /** Luồng 6: Tái chấm hàng loạt (Idempotent) */
  bulkRejudge: (
    contestId: string,
    payload: { scope: "ALL" | "PROBLEM"; problemId?: string; reason: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ batchId: string; totalQueued: number }>(`/api/v1/admin/contests/${contestId}/rejudge`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx: {
        ...ctx,
        idempotencyKey: ctx?.idempotencyKey ?? generateIdempotencyKey(),
      },
    }),
};
