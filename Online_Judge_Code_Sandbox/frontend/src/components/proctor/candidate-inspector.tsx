"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Fingerprint, Network, ShieldBan, TriangleAlert } from "lucide-react";
import {
  PROCTOR_STATUS_LABEL,
  type ProctorCandidate,
  VIOLATION_META,
} from "@/lib/mock/admin-data";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Callout, Progress } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

function statusTone(status: ProctorCandidate["status"]): Tone {
  if (status === "DISQUALIFIED") return "danger";
  if (status === "WARNED") return "warning";
  return "success";
}

export function CandidateInspector({
  candidate,
  isDuplicateIp,
  duplicatePeerNames,
  onWarn,
  actionsDisabled = false,
  onDisqualify,
}: {
  candidate: ProctorCandidate;
  isDuplicateIp: boolean;
  duplicatePeerNames: string[];
  onWarn: (candidateId: string) => void;
  actionsDisabled?: boolean;
  onDisqualify: (candidateId: string, reason: string) => void;
}) {
  const [expandedPasteIds, setExpandedPasteIds] = useState<Record<string, boolean>>({
    v_lan_4: true,
  });
  const [confirmingDq, setConfirmingDq] = useState(false);
  const [dqReason, setDqReason] = useState(
    "Dán 65 dòng mã nguồn C++ từ bên ngoài và trùng địa chỉ IP 10.0.3.44 trong phòng thi.",
  );

  const togglePaste = (id: string) => {
    setExpandedPasteIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isDisqualified = candidate.status === "DISQUALIFIED";

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader
        icon={<ShieldBan />}
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span>Hồ sơ giám sát chi tiết</span>
            <Badge tone={statusTone(candidate.status)} dot>
              {PROCTOR_STATUS_LABEL[candidate.status]}
            </Badge>
          </div>
        }
        description="Phân tích điểm rủi ro theo thời gian thực & nhật ký vi phạm"
      />

      <CardBody className="flex flex-col gap-4">
        {/* Định danh thí sinh */}
        <div className="rounded-xl border border-line bg-surface p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={candidate.name} className="size-10 text-sm" />
              <div className="min-w-0">
                <div className="truncate font-semibold text-fg">{candidate.name}</div>
                <div className="font-mono text-xs text-muted">
                  MSSV: {candidate.studentId} · {candidate.seat}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div
                className={cn(
                  "font-mono text-2xl font-bold tabular-nums",
                  candidate.riskScore >= 80
                    ? "text-danger"
                    : candidate.riskScore >= 50
                      ? "text-warning"
                      : "text-success",
                )}
              >
                {candidate.riskScore}
                <span className="text-xs font-normal text-muted">/100</span>
              </div>
              <div className="text-[11px] text-muted">Risk Score</div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-line pt-3 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-1.5">
              <Network className="size-3.5 shrink-0 text-muted" />
              <span className="text-muted">IP:</span>
              <span
                className={cn(
                  "font-mono font-medium",
                  isDuplicateIp ? "rounded bg-danger/15 px-1.5 py-0.5 text-danger" : "text-fg",
                )}
              >
                {candidate.ip}
              </span>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <Fingerprint className="size-3.5 shrink-0 text-muted" />
              <span className="truncate font-mono text-[11px] text-muted" title={candidate.deviceFp}>
                {candidate.deviceFp}
              </span>
            </div>
          </div>

          {isDuplicateIp && (
            <div className="mt-2.5 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-xs text-danger">
              Phát hiện trùng IP <b className="font-mono">{candidate.ip}</b> với:{" "}
              <b>{duplicatePeerNames.join(", ")}</b>
            </div>
          )}
        </div>

        {/* Nếu đã hủy bài thì hiển thị biên bản */}
        {isDisqualified && candidate.disqualifyReason && (
          <Callout tone="danger" title="Bài thi đã bị hủy (Disqualified)">
            Lý do ghi biên bản: {candidate.disqualifyReason}
          </Callout>
        )}

        {/* Cấu thành điểm rủi ro */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted">
            <span>Cấu thành điểm rủi ro (Risk Breakdown)</span>
            {candidate.warningCount > 0 && (
              <span className="text-warning">Đã gửi {candidate.warningCount} cảnh cáo</span>
            )}
          </div>
          <div className="space-y-2.5 rounded-xl border border-line bg-surface p-3">
            {candidate.riskBreakdown.map((item) => {
              const pct = (item.score / item.max) * 100;
              const tone = pct >= 80 ? "danger" : pct >= 50 ? "warning" : "primary";
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-fg/90">{item.label}</span>
                    <span className="font-mono text-muted">
                      <b className="text-fg">{item.score}</b>/{item.max}
                    </span>
                  </div>
                  <Progress value={item.score} max={item.max} tone={tone} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Hành động của giám thị */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isDisqualified || actionsDisabled}
              onClick={() => onWarn(candidate.id)}
              className="flex-1 border-warning/40 bg-warning/10 text-warning hover:border-warning hover:bg-warning/20"
            >
              ⚠️ Gửi cảnh cáo
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isDisqualified || actionsDisabled}
              onClick={() => setConfirmingDq((v) => !v)}
              className="flex-1"
            >
              ⛔ Hủy bài thi (Disqualify)
            </Button>
          </div>

          {confirmingDq && !isDisqualified && !actionsDisabled && (
            <div className="animate-fade-in rounded-xl border border-danger/40 bg-danger/8 p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger">
                <TriangleAlert className="size-3.5" />
                Xác nhận lập biên bản & hủy bài thi của {candidate.name}
              </div>
              <label className="label" htmlFor="dq-reason">
                Lý do hủy bài (bắt buộc lưu vào Audit Log)
              </label>
              <textarea
                id="dq-reason"
                rows={3}
                value={dqReason}
                onChange={(e) => setDqReason(e.target.value)}
                placeholder="Nhập lý do vi phạm quy chế thi..."
                className="input text-xs"
              />
              <div className="mt-2.5 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirmingDq(false)}>
                  Hủy bỏ
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={!dqReason.trim()}
                  onClick={() => {
                    onDisqualify(candidate.id, dqReason.trim());
                    setConfirmingDq(false);
                  }}
                >
                  Xác nhận hủy bài thi
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Dòng thời gian vi phạm */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted">
            <span>Dòng thời gian vi phạm ({candidate.violations.length} sự kiện)</span>
            <span className="font-mono text-[11px] text-subtle">Theo thứ tự thời gian</span>
          </div>

          {candidate.violations.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-4 text-center text-xs text-muted">
              Không ghi nhận bất thường nào từ đầu giờ thi.
            </div>
          ) : (
            <div className="relative space-y-2.5 before:absolute before:top-3 before:bottom-3 before:left-3 before:w-px before:bg-line">
              {candidate.violations.map((v) => {
                const meta = VIOLATION_META[v.type];
                const isExpanded = !!expandedPasteIds[v.id];
                const codeLines = v.pastedSnippet ? v.pastedSnippet.split("\n") : [];

                return (
                  <div
                    key={v.id}
                    className="relative ml-6 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-line-strong"
                  >
                    <span
                      className={cn(
                        "absolute top-3.5 -left-[16.5px] size-2.5 rounded-full ring-4 ring-card",
                        meta.tone === "danger"
                          ? "bg-danger"
                          : meta.tone === "warning"
                            ? "bg-warning"
                            : meta.tone === "accent"
                              ? "bg-accent"
                              : "bg-info",
                      )}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted">{v.time}</span>
                        <Badge tone={meta.tone} className="font-mono text-[11px]">
                          {meta.label}
                        </Badge>
                      </div>
                      <span className="font-mono text-xs font-semibold text-danger">+{v.delta} điểm</span>
                    </div>

                    <div className="mt-1.5 text-xs font-medium text-fg">{v.summary}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-muted">{v.detail}</div>

                    {v.pastedSnippet && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => togglePaste(v.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-danger/30 bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger/15"
                        >
                          {isExpanded ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                          {isExpanded ? "Thu gọn" : "Xem"} đoạn mã C++ vừa dán ({codeLines.length} dòng)
                        </button>

                        {isExpanded && (
                          <div className="mt-2 max-h-60 overflow-auto rounded-lg border border-line-strong bg-bg p-2.5 font-mono text-[11px] leading-5">
                            {codeLines.map((line, i) => (
                              <div key={i} className="flex gap-3 hover:bg-elevated/60">
                                <span className="w-6 shrink-0 text-right text-subtle select-none">
                                  {i + 1}
                                </span>
                                <span className="whitespace-pre text-fg/90">{line || " "}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
