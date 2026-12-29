"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/app-context";
import { getBatchProgress, useMockContests, useMockNow, useMockRecord, withBatch, type MockBatch } from "@/lib/mock/contest-session";
import { MockRejudge } from "./mock-rejudge";
import { SUBMISSIONS } from "@/lib/mock/judge";
import type { Problem } from "@/lib/types";

export function MockTestRevision({ problem, checkerReady, checkerDirty }: {
  problem: Problem;
  checkerReady: boolean;
  checkerDirty: boolean;
}) {
  const { tenant } = useApp();
  const now = useMockNow();
  const { contests, update } = useMockContests(tenant.slug);
  const key = `${tenant.slug}:${problem.id}`;
  const [tests, save] = useMockRecord<Record<string, { input: string; output: string }>>("test:" + key, {});
  const [batch, setBatch] = useMockRecord<MockBatch | null>("problem-batch:" + key, null);
  const [editing, setEditing] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [checked, setChecked] = useState(false);
  const [problemNote, setProblemNote] = useState("");
  const affectedContests = contests.filter((c) => c.status !== "FINALIZED" && c.problemIds.includes(problem.id));
  const items = [...SUBMISSIONS.filter((sub) => sub.problemId === problem.id && !sub.contestId),
    ...affectedContests.flatMap((contest) => (contest.submissions ?? []).filter((sub) => sub.problemId === problem.id))];
  const contestBusy = affectedContests.some((c) => c.batch && !getBatchProgress(c.batch, now).done);
  return <section className="space-y-3 rounded-lg border border-line bg-card p-4">
    <h3 className="font-semibold">Sửa dữ liệu test</h3>
    <label>Test <select value={editing ?? ""} onChange={(event) => {
      const index = Number(event.target.value);
      const current = tests[index] ?? problem.samples[index - 1];
      setEditing(index || null);
      setInput(current?.input ?? "");
      setOutput(current?.output ?? "");
      setChecked(false);
      setProblemNote("");
    }}>
      <option value="">Chọn test cần sửa</option>
      {[...problem.samples.map((_, index) => index + 1), 12].map((index) => <option key={index} value={index}>Test #{index}</option>)}
    </select></label>
    {editing !== null && <div className="grid gap-3 sm:grid-cols-2">
      <label>Input<textarea className="block w-full rounded border border-line p-2" value={input} onChange={(e) => { setInput(e.target.value); setChecked(false); }} /></label>
      <label>Expected output<textarea className="block w-full rounded border border-line p-2" value={output} onChange={(e) => { setOutput(e.target.value); setChecked(false); }} /></label>
      <Button variant="secondary" onClick={() => {
        setChecked(Boolean(input.trim() && output.trim()));
        setProblemNote(input.trim() && output.trim() ? "Dữ liệu mẫu hợp lệ." : "Nhập đủ input và expected output.");
      }}>Kiểm tra thay đổi</Button>
      <Button disabled={!checked} onClick={() => {
        save((current) => ({ ...current, [editing]: { input, output } }));
        setEditing(null);
        setProblemNote("Đã lưu test. Có thể tái chấm các bài nộp bị ảnh hưởng.");
      }}>Lưu thay đổi</Button>
    </div>}
    {problemNote && <p role="status">{problemNote}</p>}
    <MockRejudge now={now} problems={[problem.id]} items={items} batch={batch ?? undefined}
      disabled={editing !== null || checkerDirty || (!checkerReady && Object.keys(tests).length === 0) || contestBusy}
      onStart={(job) => {
        setBatch(() => job);
        affectedContests.forEach((contest) => {
          const contestSubmissionIds = new Set(contest.submissions?.map((sub) => sub.id));
          const submissionIds = job.submissionIds.filter((id) => contestSubmissionIds.has(id));
          const failed = job.submissionIds.slice(0, job.failed).filter((id) => contestSubmissionIds.has(id)).length;
          if (submissionIds.length) update(contest, (current) => withBatch(current, { ...job, submissionIds, failed }));
        });
      }} />
  </section>;
}
