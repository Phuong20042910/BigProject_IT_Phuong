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
  reviewComment: string | null;
  referenceSolution: string | null; referenceLanguage: Language | null;
  author: { id: string; fullName: string; email: string } | null;
  testCases: { id: string; input: string; output: string; explanation: string | null; visibility: "SAMPLE" | "HIDDEN"; orderIndex: number; subtaskId: string | null }[];
  subtasks: { id: string; name: string; constraintsNote: string; maxScore: number; orderIndex: number }[];
  visibilityRequests?: { id: string; status: "PENDING" | "APPROVED" | "REJECTED"; requestComment: string; reviewComment: string | null; createdAt: string }[];
}

export interface PublicVisibilityRequestListItem {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestComment: string;
  reviewComment: string | null;
  createdAt: string;
  requester: { id: string; fullName: string; email: string };
  problem: {
    id: string;
    title: string;
    status: AdminProblemListItem["status"];
    visibility: AdminProblemListItem["visibility"];
    difficulty: Problem["difficulty"];
    tags: string[];
    scoringType: Problem["scoringType"];
    timeLimitMs: number;
    memoryLimitMb: number;
    isVerified: boolean;
    _count: { testCases: number };
  };
}

export interface PublicVisibilityRequestDetail extends Omit<PublicVisibilityRequestListItem, "problem"> {
  problem: AdminProblemDetailResponse;
}

export interface SolutionVerificationResponse {
  problemId: string;
  verified: boolean;
  passedCount: number;
  totalTests: number;
  sandboxMode: "docker" | "local";
  results: {
    testCaseId: string;
    visibility: "SAMPLE" | "HIDDEN";
    verdict: "AC" | "WA" | "TLE" | "MLE" | "RE" | "CE" | "SYSTEM_ERROR";
    timeMs: number;
    memoryKb: number;
    stderr?: string;
  }[];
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

  createTestCase: (problemId: string, payload: {
    input: string; output: string; explanation?: string; visibility: "SAMPLE" | "HIDDEN";
    subtaskId?: string; orderIndex?: number;
  }, ctx?: RequestContext) =>
    apiFetch<AdminProblemDetailResponse["testCases"][number]>(`/api/v1/admin/problems/${problemId}/test-cases`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  updateTestCase: (problemId: string, testCaseId: string, payload: {
    input: string; output: string; explanation?: string; visibility: "SAMPLE" | "HIDDEN";
    subtaskId?: string | null;
  }, ctx?: RequestContext) =>
    apiFetch<AdminProblemDetailResponse["testCases"][number]>(`/api/v1/admin/problems/${problemId}/test-cases/${testCaseId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      ctx,
    }),

  deleteTestCase: (problemId: string, testCaseId: string, ctx?: RequestContext) =>
    apiFetch<{ deleted: true; id: string }>(`/api/v1/admin/problems/${problemId}/test-cases/${testCaseId}`, {
      method: "DELETE",
      ctx,
    }),

  submitForReview: (id: string, ctx?: RequestContext) =>
    apiFetch<{ status: "IN_REVIEW" }>(`/api/v1/admin/problems/${id}/submit-review`, { method: "POST", ctx }),

  review: (id: string, payload: { decision: "APPROVE" | "REJECT"; comment?: string }, ctx?: RequestContext) =>
    apiFetch<{ id: string; status: "APPROVED" | "REJECTED"; reviewComment: string | null }>(
      `/api/v1/admin/problems/${id}/review`,
      { method: "POST", body: JSON.stringify(payload), ctx },
    ),

  requestPublicVisibility: (id: string, comment: string, ctx?: RequestContext) =>
    apiFetch<{
      id: string;
      status: "PENDING";
      requestComment: string;
      requester: { id: string; fullName: string; email: string };
      problem: { id: string; title: string; status: "APPROVED"; visibility: "TENANT_PRIVATE" };
    }>(`/api/v1/admin/problems/${id}/request-public`, {
      method: "POST",
      body: JSON.stringify({ comment }),
      ctx,
    }),

  listPublicVisibilityRequests: (ctx?: RequestContext) =>
    apiFetch<PublicVisibilityRequestListItem[]>("/api/v1/admin/visibility-requests", { ctx }),

  getPublicVisibilityRequest: (id: string, ctx?: RequestContext) =>
    apiFetch<PublicVisibilityRequestDetail>(`/api/v1/admin/visibility-requests/${id}`, { ctx }),

  reviewPublicVisibilityRequest: (
    id: string,
    payload: { decision: "APPROVE" | "REJECT"; comment?: string },
    ctx?: RequestContext,
  ) => apiFetch<{ id: string; status: "APPROVED" | "REJECTED"; reviewComment: string | null }>(
    `/api/v1/admin/visibility-requests/${id}/review`,
    { method: "POST", body: JSON.stringify(payload), ctx },
  ),

  verifySolution: (
    problemId: string,
    payload: { language: Language; sourceCode: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<SolutionVerificationResponse>(`/api/v1/admin/problems/${problemId}/verify-solution`, {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  saveReferenceSolution: (
    problemId: string,
    payload: { language: Language; sourceCode: string },
    ctx?: RequestContext,
  ) =>
    apiFetch<{ id: string; referenceSolution: string; referenceLanguage: Language; isVerified: false }>(
      `/api/v1/admin/problems/${problemId}/reference-solution`,
      { method: "PUT", body: JSON.stringify(payload), ctx },
    ),

  publish: (problemId: string, ctx?: RequestContext) =>
    apiFetch<Problem>(`/api/v1/admin/problems/${problemId}/publish`, {
      method: "PATCH",
      ctx,
    }),
};
