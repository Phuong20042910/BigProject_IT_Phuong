/* =========================================================
   Enterprise API Client & Service Layer
   - Tự động gắn X-Tenant-ID, Authorization Bearer, X-Idempotency-Key
   - Đồng bộ thời gian Server (Server Time Offset) cho Contest
   - Fallback sang Mock Data khi chưa cấu hình NEXT_PUBLIC_API_URL
   ========================================================= */

import type {
  Contest,
  Language,
  Problem,
  ScoringType,
  Submission,
  Verdict,
} from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

let serverTimeOffsetMs = 0;

export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

export function syncServerClock(serverIsoOrMs: string | number): number {
  const serverMs =
    typeof serverIsoOrMs === "number" ? serverIsoOrMs : Date.parse(serverIsoOrMs);
  if (!Number.isNaN(serverMs)) {
    serverTimeOffsetMs = serverMs - Date.now();
  }
  return serverTimeOffsetMs;
}

export function getServerNowMs(): number {
  return Date.now() + serverTimeOffsetMs;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface RequestContext {
  tenantSlug?: string;
  token?: string;
  idempotencyKey?: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { ctx?: RequestContext } = {},
): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError(503, "NEXT_PUBLIC_API_URL chưa được cấu hình (đang chạy chế độ Mock).", "MOCK_MODE");
  }

  const { ctx, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  mergedHeaders.set("Content-Type", "application/json");

  if (ctx?.tenantSlug) {
    mergedHeaders.set("X-Tenant-ID", ctx.tenantSlug);
  }
  if (ctx?.token) {
    mergedHeaders.set("Authorization", `Bearer ${ctx.token}`);
  }
  if (ctx?.idempotencyKey) {
    mergedHeaders.set("X-Idempotency-Key", ctx.idempotencyKey);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  const serverDate = res.headers.get("Date");
  if (serverDate) {
    syncServerClock(serverDate);
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string | string[]; code?: string };
    const message = Array.isArray(body.message) ? body.message.join(" · ") : body.message;
    throw new ApiError(res.status, message || `HTTP ${res.status}`, body.code);
  }

  return (await res.json()) as T;
}

/* ---------- Domain API Contracts (8 Luồng Nghiệp Vụ) ---------- */

export const enterpriseApi = {
  /** Luồng 1: Tenant & Auth */
  resolveTenant: (slug: string) =>
    apiFetch<{ id: string; slug: string; name: string }>(`/api/v1/tenants/resolve?slug=${encodeURIComponent(slug)}`),

  login: (payload: { email: string; password: string }, ctx?: RequestContext) =>
    apiFetch<{ accessToken: string; refreshToken: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  /** Luồng 2: Problem Authoring */
  saveProblem: (problem: Partial<Problem>, ctx?: RequestContext) =>
    apiFetch<Problem>(problem.id ? `/api/v1/admin/problems/${problem.id}` : "/api/v1/admin/problems", {
      method: problem.id ? "PUT" : "POST",
      body: JSON.stringify(problem),
      ctx,
    }),

  verifyProblemSolution: (
    problemId: string,
    payload: { language: Language; sourceCode: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ jobId: string }>(`/api/v1/admin/problems/${problemId}/verify-solution`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  /** Luồng 3: Dry-Run */
  runCode: (
    payload: { problemId: string; language: Language; sourceCode: string; customInput?: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ stdout: string; stderr?: string; timeMs: number; memoryKb: number }>("/api/v1/judge/run", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  /** Luồng 4: Submit & Judge (Idempotent) */
  submitSolution: (
    payload: { problemId: string; contestId?: string; language: Language; sourceCode: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ submissionId: string; status: "PENDING" }>("/api/v1/submissions", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx: {
        ...ctx,
        idempotencyKey: ctx?.idempotencyKey ?? generateIdempotencyKey(),
      },
    }),

  getSubmission: (submissionId: string, ctx?: RequestContext) =>
    apiFetch<Submission>(`/api/v1/submissions/${submissionId}`, { ctx }),

  /** Luồng 5: Contest Engine */
  registerContest: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ registeredAt: string }>(`/api/v1/contests/${contestId}/register`, {
      method: "POST",
      ctx,
    }),

  enterContest: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ contest: Contest; serverTime: string }>(`/api/v1/contests/${contestId}/enter`, { ctx }),

  getLeaderboard: (contestId: string, internal = false, ctx?: RequestContext) =>
    apiFetch<{ scoringType: ScoringType; frozen: boolean; rows: unknown[] }>(
      `/api/v1/contests/${contestId}/leaderboard?internal=${internal}`,
      { ctx },
    ),

  finalizeContest: (contestId: string, ctx?: RequestContext) =>
    apiFetch<{ status: "FINALIZED" }>(`/api/v1/admin/contests/${contestId}/finalize`, {
      method: "POST",
      ctx,
    }),

  /** Luồng 6: Bulk Re-judge (Idempotent) */
  bulkRejudgeContest: (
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

  /** Luồng 7: Proctoring & Plagiarism */
  reportProctorEvent: (
    contestId: string,
    payload: { eventType: "TAB_SWITCH" | "WINDOW_BLUR" | "LARGE_PASTE" | "FULLSCREEN_EXIT"; detail?: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ recorded: boolean }>(`/api/v1/contests/${contestId}/proctor-events`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  /** Luồng 8: AI Tutor (chỉ Practice Mode) */
  askAiTutor: (
    payload: { problemId: string; language: Language; sourceCode: string; lastVerdict?: Verdict },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ reply: string }>("/api/v1/ai-tutor/assist", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),
};
