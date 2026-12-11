import type { Language, Submission } from "@/lib/types";
import { apiFetch, generateIdempotencyKey, type RequestContext } from "../client";

export const judgeApi = {
  /** Luồng 3: Dry-run (không lưu DB, không tính penalty) */
  runCode: (
    payload: {
      problemId: string;
      language: Language;
      sourceCode: string;
      customInput?: string;
      sampleIndex?: number;
      runAllTests?: boolean;
    },
    ctx?: RequestContext,
  ) =>
    apiFetch<{
      stdout: string;
      stderr?: string;
      timeMs: number;
      memoryKb: number;
      status: "OK" | "CE" | "TLE" | "MLE" | "RE" | "SYSTEM_ERROR";
      exitCode: number | null;
      expectedOutput?: string;
      matched?: boolean;
      sandboxMode: "docker" | "local";
      cases: Array<{
        index: number;
        input: string;
        stdout: string;
        stderr?: string;
        timeMs: number;
        memoryKb: number;
        status: "OK" | "CE" | "TLE" | "MLE" | "RE" | "SYSTEM_ERROR";
        expectedOutput?: string;
        matched?: boolean;
        sandboxMode?: "docker" | "local";
      }>;
    }>("/api/v1/judge/run", {
      method: "POST",
      body: JSON.stringify(payload),
      ctx,
    }),

  /** Luồng 4: Submit chính thức (Idempotent) */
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
};
