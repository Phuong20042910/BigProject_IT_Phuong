import type { AdminProblemListItem, Language, Problem, ProblemDetailData, ProblemListItem } from "@/lib/types";
import { apiFetch, type RequestContext } from "../client";

interface PublicProblemResponse extends Omit<ProblemDetailData, "author" | "inputSpec" | "outputSpec" | "samples"> {
  inputDescription: string;
  outputDescription: string;
  author: { id: string; fullName: string } | null;
  testCases: (ProblemDetailData["samples"][number] & { id: string; orderIndex: number })[];
}

export interface AdminProblemDetailResponse {
  id: string; slug: string; title: string; difficulty: Problem["difficulty"];
  tags: string[]; timeLimitMs: number; memoryLimitMb: number; allowedLanguages: Language[];
  scoringType: Problem["scoringType"]; visibility: Problem["visibility"];
  status: AdminProblemListItem["status"]; statement: string; inputDescription: string;
  outputDescription: string; constraints: string;
  isVerified: boolean;
  author: { id: string; fullName: string; email: string } | null;
  testCases: { id: string; input: string; output: string; explanation: string | null; visibility: "SAMPLE" | "HIDDEN"; orderIndex: number; subtaskId: string | null }[];
  subtasks: { id: string; name: string; constraintsNote: string; maxScore: number; orderIndex: number }[];
}

export const problemsApi = {
  list: (query?: string, ctx?: RequestContext, signal?: AbortSignal) =>
    apiFetch<ProblemListItem[]>(`/api/v1/problems${query ? `?${query}` : ""}`, { ctx, signal }),

  listAdmin: (status?: AdminProblemListItem["status"], ctx?: RequestContext) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<AdminProblemListItem[]>(`/api/v1/admin/problems${query}`, { ctx });
  },

  getAdmin: (id: string, ctx?: RequestContext) =>
    apiFetch<AdminProblemDetailResponse>(`/api/v1/admin/problems/${id}`, { ctx }),

  createDraft: (payload: {
    title: string;
    difficulty: Problem["difficulty"];
    scoringType: Problem["scoringType"];
    visibility: Problem["visibility"];
  }, ctx?: RequestContext) => apiFetch<{ id: string }>("/api/v1/admin/problems", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      statement: "Chưa nhập nội dung đề bài.",
      inputDescription: "Chưa nhập mô tả dữ liệu vào.",
      outputDescription: "Chưa nhập mô tả dữ liệu ra.",
      constraints: "Chưa nhập ràng buộc.",
      timeLimitMs: 1000,
      memoryLimitMb: 256,
      allowedLanguages: [],
      tags: [],
    }),
    ctx,
  }),

  deleteDraft: (id: string, ctx?: RequestContext) =>
    apiFetch<{ id: string; deleted: true }>(`/api/v1/admin/problems/${id}`, { method: "DELETE", ctx }),

  async getById(id: string, ctx?: RequestContext, signal?: AbortSignal): Promise<ProblemDetailData> {
    const problem = await apiFetch<PublicProblemResponse>(`/api/v1/problems/${id}`, { ctx, signal });
    return {
      ...problem,
      author: problem.author?.fullName ?? "Chưa cập nhật",
      inputSpec: problem.inputDescription,
      outputSpec: problem.outputDescription,
      samples: problem.testCases.map(({ input, output, explanation }) => ({ input, output, explanation })),
    };
  },

  saveDraft: (id: string, problem: {
    title: string; difficulty: Problem["difficulty"]; tags: string[]; statement: string;
    inputDescription: string; outputDescription: string; constraints: string;
    timeLimitMs: number; memoryLimitMb: number; allowedLanguages: string[];
    scoringType: Problem["scoringType"]; visibility: Problem["visibility"];
  }, ctx?: RequestContext) =>
    apiFetch<AdminProblemDetailResponse>(`/api/v1/admin/problems/${id}`, {
      method: "PATCH",
      body: JSON.stringify(problem),
      ctx,
    }),

  submitForReview: (id: string, ctx?: RequestContext) =>
    apiFetch<{ status: "IN_REVIEW" }>(`/api/v1/admin/problems/${id}/submit-review`, { method: "POST", ctx }),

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
