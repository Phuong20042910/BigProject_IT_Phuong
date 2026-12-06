import { apiFetch, type RequestContext } from "../client";

export const proctoringApi = {
  reportEvent: (
    contestId: string,
    payload: { eventType: "TAB_SWITCH" | "WINDOW_BLUR" | "LARGE_PASTE" | "FULLSCREEN_EXIT"; detail?: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ recorded: boolean }>(`/api/v1/contests/${contestId}/proctor-events`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  scanPlagiarism: (
    contestId: string,
    payload: { problemId?: string; minSimilarity: number },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ jobId: string }>(`/api/v1/admin/contests/${contestId}/plagiarism-scan`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),
};
