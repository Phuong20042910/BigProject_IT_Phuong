"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RoleGuard } from "@/components/layout/role-guard";
import { ProblemEditor } from "@/components/setter/problem-editor";
import { problemsApi, type AdminProblemDetailResponse } from "@/lib/api/services/problems.api";
import type { Problem } from "@/lib/types";

export default function SetterProblemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<AdminProblemDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    problemsApi.getAdmin(id).then((data) => { if (active) setRecord(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Không thể tải đề bài."); });
    return () => { active = false; };
  }, [id]);

  const problem: Problem | null = record ? {
    id: record.id, slug: record.slug, title: record.title, difficulty: record.difficulty,
    tags: record.tags, acceptanceRate: 0, timeLimitMs: record.timeLimitMs,
    memoryLimitMb: record.memoryLimitMb, allowedLanguages: record.allowedLanguages, scoringType: record.scoringType,
    visibility: record.visibility, status: record.status === "PUBLISHED" ? "APPROVED" : record.status,
    author: record.author?.fullName ?? "Chưa có tác giả", statement: record.statement,
    inputSpec: record.inputDescription, outputSpec: record.outputDescription,
    constraints: record.constraints,
    samples: record.testCases.filter((test) => test.visibility === "SAMPLE").map((test) => ({ input: test.input, output: test.output, explanation: test.explanation })),
    hiddenTestCount: record.testCases.filter((test) => test.visibility === "HIDDEN").length,
    subtasks: record.subtasks.map((subtask, index) => ({ id: index + 1, constraint: subtask.constraintsNote, tests: "—", points: subtask.maxScore })),
  } : null;

  return <RoleGuard roles={["PS"]}>
    {error ? <div className="rounded-xl border border-danger/40 bg-card p-6 text-sm text-danger">Không tải được đề từ database: {error}</div>
      : !problem ? <div className="rounded-xl border border-line bg-card p-6 text-sm text-muted">Đang tải đề bài từ database…</div>
        : <ProblemEditor
            problem={problem}
            initialTestCases={record!.testCases}
            availableSubtasks={record!.subtasks}
            initialReferenceSolution={record!.referenceSolution}
            initialReferenceLanguage={record!.referenceLanguage}
            isVerified={record!.isVerified}
            canRequestPublic={record!.status === "APPROVED" && record!.visibility === "TENANT_PRIVATE"}
            initialVisibilityRequest={record!.visibilityRequests?.[0] ?? null}
          />}
  </RoleGuard>;
}
