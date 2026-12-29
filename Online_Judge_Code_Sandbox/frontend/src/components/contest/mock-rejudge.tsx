"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getProblem } from "@/lib/mock/problems";
import { getBatchProgress, type MockBatch } from "@/lib/mock/contest-session";

export function MockRejudge({ now, batch, items, problems, onStart, disabled = false, failedIds }: {
  now: number;
  batch?: MockBatch;
  items: { id: string; problemId: string }[];
  problems: string[];
  onStart: (batch: MockBatch) => void;
  disabled?: boolean;
  failedIds?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [problemId, setProblemId] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const affected = items.filter((item) => !problemId || item.problemId === problemId);
  const progress = batch && getBatchProgress(batch, now);
  const retryIds = failedIds ?? (progress?.failed ? batch?.submissionIds.slice(0, progress.failed) ?? [] : []);
  const busy = Boolean(progress && !progress.done);
  return <section className="space-y-3 rounded-lg border border-line p-4">
    <Button disabled={disabled || busy || retryIds.length > 0} onClick={() => setOpen(true)}>Tái chấm hàng loạt</Button>
    {open && <form role="dialog" aria-label="Xác nhận tái chấm" className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      if (!reason.trim() || !affected.length || disabled || busy || retryIds.length) return;
      onStart({ id: crypto.randomUUID(), reason: reason.trim(), problemId: problemId || undefined,
        startedAt: Date.now(), submissionIds: affected.map((item) => item.id),
        failed: simulateFailure ? 1 : 0 });
      setOpen(false);
      setReason("");
      setSimulateFailure(false);
    }}>
      {problems.length > 1 && <label className="block">Phạm vi <select value={problemId} onChange={(event) => setProblemId(event.target.value)}>
        <option value="">Toàn kỳ thi</option>
        {problems.map((id) => <option key={id} value={id}>{getProblem(id)?.title ?? id}</option>)}
      </select></label>}
      <p>{affected.length} bài nộp bị ảnh hưởng. Kết quả và thứ hạng có thể thay đổi.</p>
      <label className="block">Lý do <input required className="rounded border border-line px-2" value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      <label className="block"><input type="checkbox" checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} /> Demo có một bài lỗi</label>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Hủy</Button>
      <Button type="submit" disabled={!reason.trim() || !affected.length}>Xác nhận tái chấm</Button>
    </form>}
    {batch && progress && <div role="status">
      <p>{progress.done ? (progress.failed === batch.submissionIds.length ? "Tái chấm thất bại" : progress.failed ? "Hoàn tất có lỗi" : "Hoàn tất tái chấm") : progress.processed ? "Đang tái chấm" : "Đang đợi"} · {progress.processed}/{batch.submissionIds.length} · Lỗi {progress.failed}</p>
      <progress className="w-full" value={progress.processed} max={batch.submissionIds.length} />
      <p className="text-xs text-muted">{batch.reason} · {batch.id}</p>
      {retryIds.length > 0 && !disabled && !busy && <Button size="sm" onClick={() => onStart({
        ...batch,
        id: crypto.randomUUID(),
        startedAt: Date.now(),
        submissionIds: retryIds,
        failed: 0,
      })}>Thử lại bài lỗi</Button>}
    </div>}
  </section>;
}
