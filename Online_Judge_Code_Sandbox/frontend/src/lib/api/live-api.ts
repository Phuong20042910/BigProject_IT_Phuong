import type { ContestStatus, Role, ScoringType } from "@/lib/types";
import { apiFetch } from "./client";

export type LiveTenant = { id: string; slug: string; name: string; shortName?: string };
export type LiveMembership = { tenantId: string; tenantSlug: string; tenantName: string; roles: Role[] };
export type LiveTokens = { accessToken: string; refreshToken: string; expiresIn: number };
export type LiveUser = { id: string; fullName: string; email: string; roles: Role[] };
export type LiveSession = LiveTokens & { user: LiveUser; tenant: LiveTenant | null; memberships: LiveMembership[] };
export type LiveContestProblem = { contestId: string; problemId: string; code: string; maxScore: number | null };
export type LiveContest = {
  id: string; createdById: string; title: string; description: string; startsAt: string; endsAt: string; status: ContestStatus;
  freezeMinutes: number; wrongPenaltyMinutes: number; scoringType: ScoringType; serverTime: string;
  problemCount: number; problems?: LiveContestProblem[]; participant?: { registeredAt: string } | null;
};
export type LiveStanding = { userId: string; fullName: string; rank: number; totalScore: number; solvedCount: number; penaltyMinutes: number;
  problemResults: Record<string, { pending: number; score?: number; acceptedMinute?: number | null; wrongAttempts?: number }> };
export type LiveLeaderboard = { frozen: boolean; status: ContestStatus; scoringType: ScoringType; rows: LiveStanding[] };
export type LiveTest = { id: string; input: string; output: string; visibility: "SAMPLE" | "HIDDEN"; subtaskId?: string | null };
export type LiveProblem = {
  id: string; title: string; slug: string; difficulty: string; status: string; statement: string; constraints: string;
  inputDescription: string; outputDescription: string; scoringType: ScoringType; visibility: string;
  allowedLanguages: string[]; timeLimitMs: number; memoryLimitMb: number; testCases?: LiveTest[];
  subtasks?: { id: string; name: string; maxScore: number }[];
};
export type LiveJudgment = { verdict: string; score: number | null; timeMs: number; memoryKb: number };
export type LiveSubmission = { id: string; judgment: LiveJudgment | null };

export function request<T>(path: string, token?: string, method = "GET", body?: unknown, signal?: AbortSignal) {
  return apiFetch<T>("/api/v1" + path, {
    method, ctx: { token }, body: body === undefined ? undefined : JSON.stringify(body), signal,
  });
}

export const liveAuth = {
  tenants: (signal?: AbortSignal) => request<LiveTenant[]>("/tenants", undefined, "GET", undefined, signal),
  login: (email: string, password: string, tenantSlug?: string) =>
    request<LiveSession>("/auth/login", undefined, "POST", { email, password, tenantSlug }),
  register: (email: string, password: string, fullName: string, tenantSlug: string) =>
    request<LiveSession>("/auth/register", undefined, "POST", { email, password, fullName, tenantSlug }),
  refresh: (refreshToken: string) => request<LiveTokens>("/auth/refresh", undefined, "POST", { refreshToken }),
  me: (token: string) => request<{ user: LiveUser & { activeTenantSlug: string | null }; memberships: LiveMembership[] }>("/auth/me", token),
  switch: (token: string, tenantSlug: string) =>
    request<LiveTokens & { tenant: LiveTenant; roles: Role[] }>("/auth/switch-tenant", token, "POST", { tenantSlug }),
  logout: (refreshToken: string) => request("/auth/logout", undefined, "POST", { refreshToken }),
};
