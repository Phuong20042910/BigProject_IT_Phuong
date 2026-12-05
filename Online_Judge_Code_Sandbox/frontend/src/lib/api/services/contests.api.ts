import type { Contest, ScoringType } from "@/lib/types";
import { apiFetch, generateIdempotencyKey, type RequestContext } from "../client";

export const contestsApi = {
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
