import type { Language, Verdict } from "@/lib/types";
import { apiFetch, type RequestContext } from "../client";

export const analyticsApi = {
  askAiTutor: (
    payload: { problemId: string; language: Language; sourceCode: string; lastVerdict?: Verdict },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ reply: string }>("/api/v1/ai-tutor/assist", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  getCandidateReport: (userId: string, ctx?: RequestContext) =>
    apiFetch<unknown>(`/api/v1/admin/analytics/candidates/${userId}`, { ctx }),
};
