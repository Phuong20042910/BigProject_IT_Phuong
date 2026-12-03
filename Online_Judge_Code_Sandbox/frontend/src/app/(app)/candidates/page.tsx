"use client";

import { useState } from "react";
import {
  BrainCircuit,
  Calculator,
  Clock,
  Cpu,
  EyeOff,
  PlayCircle,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { RadarChart } from "@/components/charts/charts";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Callout, PageHeader, Progress } from "@/components/ui/misc";
import { CodePlaybackPlayer } from "@/components/candidates/code-playback-player";
import { CANDIDATE_PROFILES } from "@/lib/mock/admin-data";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  const [selectedId, setSelectedId] = useState<string>(CANDIDATE_PROFILES[0].id);

  const candidate =
    CANDIDATE_PROFILES.find((c) => c.id === selectedId) ?? CANDIDATE_PROFILES[0];

  const handleQuickCompare = () => {
    setSelectedId((prev) => (prev === "cand_tung" ? "cand_khanh" : "cand_tung"));
  };

  return (
    <RoleGuard roles={["TA"]}>
      <PageHeader
        eyebrow="B2B Recruiting Analytics · Technical Assessment"
        title="Đánh giá năng lực ứng viên — Tuyển dụng Backend Developer"
        description="Báo cáo đa chiều kết hợp kết quả chấm Sandbox, biểu đồ năng lực 5 trục so với chuẩn đợt tuyển và trình phát lại Code Playback chống gian lận tinh vi."
      />

      {/* Bộ chọn ứng viên */}
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        {CANDIDATE_PROFILES.map((c) => {
          const active = c.id === candidate.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/10 shadow-sm shadow-primary/15 ring-1 ring-primary/40"
                  : "border-line bg-card hover:border-line-strong hover:bg-elevated/40",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={c.name} className="size-10 text-sm" />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-fg">{c.name}</div>
                  <div className="truncate text-xs text-muted">{c.position}</div>
                  <div className="mt-1.5">
                    <Badge tone={c.tagTone} dot>
                      {c.tagLabel}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="font-mono text-2xl font-bold text-fg tabular-nums">
                  {c.overallScore}
                  <span className="text-xs font-normal text-muted">/100</span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted">Điểm tổng hợp</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bố cục 2 cột: Cột trái (Radar 5 chiều + Giải thích điểm + Hành vi) | Cột phải (Code Playback + BarChart) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Cột trái */}
        <div className="space-y-6 xl:col-span-5">
          {/* Điểm tổng quan & Radar 5 chiều */}
          <Card>
            <CardHeader
              icon={<Radar />}
              title={
                <div className="flex flex-wrap items-center gap-2">
                  <span>Hồ sơ năng lực 5 chiều — {candidate.name}</span>
                  <Badge tone={candidate.tagTone}>{candidate.tagLabel}</Badge>
                </div>
              }
              description={candidate.problemSolved}
              action={<VerdictBadge verdict={candidate.finalVerdict} />}
            />

            <CardBody className="space-y-4">
              {/* Tóm tắt điểm số & hiệu năng thực thi */}
              <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-line bg-surface p-3 text-center">
                <div>
                  <div className="text-[11px] text-muted">Điểm tổng</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-primary">
                    {candidate.overallScore}/100
                  </div>
                </div>
                <div className="border-x border-line">
                  <div className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Clock className="size-3" /> Thời gian chạy
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-fg">
                    {candidate.execTimeMs} ms
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Cpu className="size-3" /> Bộ nhớ đỉnh
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-fg">
                    {(candidate.memoryKb / 1024).toFixed(1)} MB
                  </div>
                </div>
              </div>

              {/* Biểu đồ Radar 5 trục đối chiếu TB đợt tuyển */}
              <RadarChart
                axes={candidate.radar}
                primaryLabel={candidate.name}
                benchmarkLabel="Mức TB đợt tuyển (140 ứng viên)"
              />
            </CardBody>
          </Card>

          {/* Chỉ số hành vi làm bài & Nhận định chuyên môn */}
          <Card>
            <CardHeader
              icon={<ShieldCheck />}
              title="Thống kê hành vi phòng thi & Đánh giá độ tin cậy"
              description="Tín hiệu thu thập từ trình duyệt và nhật ký biên dịch thử nghiệm"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <EyeOff className="size-3" /> Rời tab
                  </div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.tabSwitches >= 5 ? "text-danger" : "text-fg",
                    )}
                  >
                    {candidate.behavior.tabAwayText}
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <PlayCircle className="size-3" /> Số lần Run
                  </div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.runCount === 0 ? "text-warning" : "text-success",
                    )}
                  >
                    {candidate.behavior.runCount} lần
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="text-[11px] text-muted">Paste lớn</div>
                  <div className="mt-1 font-mono text-sm font-bold text-fg">
                    {candidate.behavior.largePastes} lần
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="text-[11px] text-muted">Phím xóa sửa</div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.backspaces < 10 ? "text-warning" : "text-fg",
                    )}
                  >
                    {candidate.behavior.backspaces} phím
                  </div>
                </div>
              </div>

              <Callout
                tone={candidate.assessment.tone}
                icon={<BrainCircuit />}
                title={candidate.assessment.title}
              >
                {candidate.assessment.body}
              </Callout>
            </CardBody>
          </Card>

          {/* Cách tính điểm chi tiết từng chiều năng lực */}
          <Card>
            <CardHeader
              icon={<Calculator />}
              title="Phương pháp tính điểm 5 chiều năng lực"
              description="Minh bạch hóa tiêu chí chấm kỹ thuật phục vụ hội đồng phỏng vấn vòng sau"
            />
            <CardBody className="space-y-3">
              {candidate.radar.map((axis) => {
                const diff = axis.value - axis.benchmark;
                return (
                  <div
                    key={axis.label}
                    className="rounded-xl border border-line bg-surface p-3"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-fg">{axis.label}</span>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span
                          className={cn(
                            "text-[11px]",
                            diff >= 0 ? "text-success" : "text-danger",
                          )}
                        >
                          {diff >= 0 ? `+${diff}` : diff} so với TB
                        </span>
                        <span className="font-bold text-primary">{axis.value}/100</span>
                      </div>
                    </div>
                    <Progress
                      value={axis.value}
                      tone={axis.value >= 80 ? "primary" : axis.value >= 60 ? "info" : "warning"}
                      className="mb-2"
                    />
                    <div className="text-[11px] font-medium text-muted">
                      Công thức: <span className="text-fg/90">{axis.formula}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-subtle">{axis.reason}</div>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        </div>

        {/* Cột phải: Trình phát Code Playback & Mật độ gõ phím */}
        <div className="xl:col-span-7">
          <CodePlaybackPlayer
            key={candidate.id}
            candidate={candidate}
            onQuickCompare={handleQuickCompare}
          />
        </div>
      </div>
    </RoleGuard>
  );
}
