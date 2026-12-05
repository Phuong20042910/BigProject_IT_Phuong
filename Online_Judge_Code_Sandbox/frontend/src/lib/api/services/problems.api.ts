import type { Language, Problem } from "@/lib/types";
import { apiFetch, type RequestContext } from "../client";

export const problemsApi = {
  list: (query?: string, ctx?: RequestContext) =>
    apiFetch<Problem[]>(`/api/v1/problems${query ? `?${query}` : ""}`, { ctx }),

  getById: (id: string, ctx?: RequestContext) =>
    apiFetch<Problem>(`/api/v1/problems/${id}`, { ctx }),

  saveDraft: (problem: Partial<Problem>, ctx?: RequestContext) =>
    apiFetch<Problem>(problem.id ? `/api/v1/admin/problems/${problem.id}` : "/api/v1/admin/problems", {
      method: problem.id ? "PUT" : "POST",
      body: JSON.stringify(problem),
      ctx,
    }),

  verifySolution: (
    problemId: string,
    payload: { language: Language; sourceCode: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ jobId: string }>(`/api/v1/admin/problems/${problemId}/verify-solution`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  publish: (problemId: string, ctx?: RequestContext) =>
    apiFetch<Problem>(`/api/v1/admin/problems/${problemId}/publish`, {
      method: "PATCH",
      ctx,
    }),
};
