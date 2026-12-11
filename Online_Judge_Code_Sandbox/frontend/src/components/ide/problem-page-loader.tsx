"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { Contest, ProblemDetailData } from "@/lib/types";
import { RoleGuard } from "@/components/layout/role-guard";
import { IdeWorkspace } from "@/components/ide/ide-workspace";

export function ProblemPageLoader({ problemId, contest }: { problemId: string; contest?: Contest }) {
  const [problem, setProblem] = useState<ProblemDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timedOut = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12000);
    setProblem(null);
    setError(null);

    problemsApi.getById(problemId, undefined, controller.signal)
      .then((result) => { if (active) setProblem(result); })
      .catch((cause: unknown) => {
        if (!active) return;
        if (controller.signal.aborted && timedOut) {
          setError("Máy chủ phản hồi chậm. Hãy thử tải lại bài tập sau ít phút.");
        } else if (!controller.signal.aborted) {
          setError(cause instanceof ApiError ? cause.message : "Không thể kết nối tới máy chủ bài tập.");
        }
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [problemId]);

  if (error) {
    return (
      <RoleGuard roles={["CT", "PS"]}>
        <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-card p-8 text-center">
          <h1 className="text-lg font-semibold text-fg">Không tải được bài tập</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <p className="mt-1 text-xs text-muted">Bài tập phải tồn tại và đã được xuất bản trong database.</p>
          <Link href="/problems" className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
            Quay lại danh sách bài tập
          </Link>
        </section>
      </RoleGuard>
    );
  }

  if (!problem) {
    return (
      <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">
        Đang mở nội dung bài tập…
      </div>
    );
  }

  return (
    <RoleGuard roles={["CT", "PS"]}>
      <IdeWorkspace key={`${problem.id}-${contest?.id ?? "practice"}`} problem={problem} contest={contest} />
    </RoleGuard>
  );
}
