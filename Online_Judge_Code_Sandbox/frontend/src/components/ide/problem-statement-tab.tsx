"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Check, Clock, Copy, Cpu, Layers, ShieldCheck, Terminal } from "lucide-react";
import type { Problem } from "@/lib/types";
import { Badge, DifficultyBadge } from "@/components/ui/badge";
import { Callout, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";

/** Hiển thị inline markdown đơn giản (**in đậm**, `code`) */
function renderStatementMarkdown(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded border border-line bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function ProblemStatementTab({
  problem,
  onUseCustomInput,
}: {
  problem: Problem;
  onUseCustomInput: (sampleInput: string) => void;
}) {
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copyText = (key: string, content: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(content);
    }
    setCopiedKey(key);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopiedKey(null), 1600);
    toast({ title: `Đã sao chép ${label}`, tone: "info" });
  };

  const totalSubtaskPoints = problem.subtasks?.reduce((acc, s) => acc + s.points, 0) ?? 0;

  return (
    <div className="space-y-5 p-4 md:p-5">
      {/* Header đề bài & giới hạn tài nguyên */}
      <div className="space-y-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-primary">
            {problem.id}
          </span>
          <h1 className="text-lg font-semibold tracking-tight text-fg">{problem.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DifficultyBadge difficulty={problem.difficulty} />
          <Badge tone="neutral" className="font-mono">
            <Clock className="size-3 text-info" />
            Giới hạn thời gian: {problem.timeLimitMs / 1000}s
          </Badge>
          <Badge tone="neutral" className="font-mono">
            <Cpu className="size-3 text-accent" />
            Bộ nhớ: {problem.memoryLimitMb} MB
          </Badge>
          {problem.scoringType === "ACM_ICPC" ? (
            <Badge tone="info" className="font-mono">
              ACM · All-or-nothing
            </Badge>
          ) : (
            <Badge tone="accent" className="font-mono">
              IOI · Subtask
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-muted">
          <span>Chủ đề:</span>
          {problem.tags.map((tag) => (
            <span key={tag} className="rounded border border-line bg-surface px-2 py-0.5 text-[11px] text-muted">
              {tag}
            </span>
          ))}
          <span className="ml-auto text-[11px] text-subtle">Tác giả: {problem.author}</span>
        </div>
      </div>

      {/* Nội dung đề bài */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Mô tả bài toán</h2>
        <p className="text-sm leading-relaxed text-fg/95">{renderStatementMarkdown(problem.statement)}</p>
      </section>

      {/* Input / Output specs */}
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-lg border border-line bg-surface/70 p-3.5">
          <h3 className="mb-1.5 text-xs font-semibold text-info">Dữ liệu vào (Standard Input)</h3>
          <p className="text-xs leading-relaxed text-fg/90">{problem.inputSpec}</p>
        </section>
        <section className="rounded-lg border border-line bg-surface/70 p-3.5">
          <h3 className="mb-1.5 text-xs font-semibold text-success">Dữ liệu ra (Standard Output)</h3>
          <p className="text-xs leading-relaxed text-fg/90">{problem.outputSpec}</p>
        </section>
      </div>

      {/* Ràng buộc */}
      <section className="space-y-1.5">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">Ràng buộc (Constraints)</h3>
        <div className="rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-xs text-warning">
          {problem.constraints}
        </div>
      </section>

      {/* Bảng Subtask nếu là bài IOI có chia nhóm */}
      {problem.subtasks && problem.subtasks.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
              <Layers className="size-3.5 text-accent" />
              Phân điểm Subtask (IOI)
            </h3>
            <span className="font-mono text-xs text-muted">Tổng: {totalSubtaskPoints} điểm</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            <Table>
              <thead>
                <tr>
                  <th>Subtask</th>
                  <th>Ràng buộc bổ sung</th>
                  <th>Phạm vi test</th>
                  <th className="text-right">Điểm số</th>
                </tr>
              </thead>
              <tbody>
                {problem.subtasks.map((st) => (
                  <tr key={st.id}>
                    <td className="font-mono text-xs font-semibold text-accent">#{st.id}</td>
                    <td className="font-mono text-xs text-fg">{st.constraint}</td>
                    <td className="font-mono text-xs text-muted">{st.tests}</td>
                    <td className="text-right font-mono text-xs font-semibold text-success">{st.points} đ</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </section>
      )}

      {/* Ví dụ mẫu (Sample Tests) */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">
          Ví dụ mẫu ({problem.samples.length} test công khai)
        </h3>
        {problem.samples.map((sample, idx) => {
          const inKey = `in-${idx}`;
          const outKey = `out-${idx}`;
          return (
            <div key={idx} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-elevated/50 px-3.5 py-2">
                <span className="font-mono text-xs font-semibold text-fg">Ví dụ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => onUseCustomInput(sample.input)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Terminal className="size-3" />
                  Nạp vào Custom Input
                </button>
              </div>

              <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium text-muted">INPUT</span>
                    <button
                      type="button"
                      onClick={() => copyText(inKey, sample.input, `Input ví dụ #${idx + 1}`)}
                      className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-fg"
                    >
                      {copiedKey === inKey ? (
                        <>
                          <Check className="size-3 text-success" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Sao chép
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-fg">{sample.input}</pre>
                </div>

                <div className="p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium text-muted">OUTPUT</span>
                    <button
                      type="button"
                      onClick={() => copyText(outKey, sample.output, `Output ví dụ #${idx + 1}`)}
                      className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-fg"
                    >
                      {copiedKey === outKey ? (
                        <>
                          <Check className="size-3 text-success" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Sao chép
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-success">{sample.output}</pre>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Chú thích bảo mật test ẩn */}
      <Callout tone="primary" icon={<ShieldCheck />} title={`Bảo mật bộ ${problem.hiddenTestCount} test ẩn khi Submit`}>
        Khi nhấn <b>⬆ Submit</b>, hệ thống biên dịch và chấm bài trên <b>{problem.hiddenTestCount} test ẩn</b> bên trong
        Docker Sandbox cô lập mạng (<code className="font-mono">--network=none</code>). Toàn bộ nội dung Input/Output của
        test ẩn được giữ bí mật tuyệt đối nhằm ngăn chặn hành vi <code className="font-mono">if-else</code> hard-code đáp
        án.
      </Callout>
    </div>
  );
}
