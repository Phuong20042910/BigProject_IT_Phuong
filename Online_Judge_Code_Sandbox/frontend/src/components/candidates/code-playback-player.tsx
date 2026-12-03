"use client";

import { useEffect, useMemo, useState } from "react";
import { Film, Keyboard, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { BarChart } from "@/components/charts/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/tabs";
import {
  type CandidateProfile,
  resolvePlaybackFrame,
} from "@/lib/mock/admin-data";
import { cn, formatMMSS } from "@/lib/utils";

type SpeedOption = "1" | "4" | "16";
const TOTAL_SECONDS = 600; // 10:00

const DOT_COLOR: Record<CandidateProfile["milestones"][number]["badgeTone"], string> = {
  info: "bg-info ring-info/30",
  primary: "bg-primary ring-primary/30",
  success: "bg-success ring-success/30",
  warning: "bg-warning ring-warning/30",
  danger: "bg-danger ring-danger/30",
};

export function CodePlaybackPlayer({
  candidate,
  onQuickCompare,
}: {
  candidate: CandidateProfile;
  onQuickCompare?: () => void;
}) {
  const [currentSec, setCurrentSec] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedOption>("4");

  const isFinished = currentSec >= TOTAL_SECONDS;
  const activePlaying = playing && !isFinished;

  useEffect(() => {
    if (!activePlaying) return;
    const deltaPerTick = Math.max(1, Number(speed));
    const timer = setInterval(() => {
      setCurrentSec((prev) => Math.min(TOTAL_SECONDS, prev + deltaPerTick));
    }, 250);
    return () => clearInterval(timer);
  }, [activePlaying, speed]);

  const frame = useMemo(
    () => resolvePlaybackFrame(candidate, currentSec),
    [candidate, currentSec],
  );

  const codeLines = useMemo(() => frame.code.split("\n"), [frame.code]);
  const activeBarIndex = Math.min(
    candidate.keystrokesPer30s.length - 1,
    Math.floor(currentSec / 30),
  );

  const activeMilestone = useMemo(() => {
    return [...candidate.milestones]
      .reverse()
      .find((m) => currentSec >= m.second);
  }, [candidate.milestones, currentSec]);

  const handleTogglePlay = () => {
    if (isFinished) {
      setCurrentSec(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          icon={<Film />}
          title={
            <div className="flex flex-wrap items-center gap-2">
              <span>Code Playback — Tua lại quá trình làm bài</span>
              <Badge tone="neutral" className="font-mono">
                {formatMMSS(currentSec)} / {formatMMSS(TOTAL_SECONDS)}
              </Badge>
            </div>
          }
          description="Ghi lại từng biến động bộ đệm trình soạn thảo, sự kiện Run/Submit và mất tiêu điểm cửa sổ theo thời gian thực"
          action={
            onQuickCompare && (
              <Button size="sm" variant="outline" onClick={onQuickCompare}>
                <Sparkles />
                Đối chiếu Tùng ↔ Khánh
              </Button>
            )
          }
        />

        <CardBody className="space-y-4">
          {/* Điều khiển Play/Pause, Tốc độ và Thanh trượt Timeline */}
          <div className="rounded-xl border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleTogglePlay}
                >
                  {activePlaying ? <Pause /> : <Play />}
                  {activePlaying ? "Tạm dừng" : isFinished ? "Phát lại" : "Phát Playback"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentSec(0);
                  }}
                  title="Về đầu 00:00"
                >
                  <RotateCcw />
                  00:00
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">Tốc độ:</span>
                <Segmented<SpeedOption>
                  size="sm"
                  value={speed}
                  onChange={setSpeed}
                  items={[
                    { value: "1", label: "1×" },
                    { value: "4", label: "4×" },
                    { value: "16", label: "16×" },
                  ]}
                />
              </div>
            </div>

            {/* Thanh trượt + Chấm mốc sự kiện (Milestone Dots) */}
            <div className="mt-4">
              <div className="relative pt-1 pb-2">
                <input
                  type="range"
                  min={0}
                  max={TOTAL_SECONDS}
                  value={currentSec}
                  onChange={(e) => {
                    setPlaying(false);
                    setCurrentSec(Number(e.target.value));
                  }}
                  className="relative z-10 h-2 w-full cursor-pointer accent-primary"
                  aria-label="Thanh thời gian Code Playback"
                />

                {/* Các mốc chấm tròn trên trục 00:00 -> 10:00 */}
                <div className="pointer-events-none relative mt-1 h-4 w-full">
                  {candidate.milestones.map((m) => {
                    const leftPct = (m.second / TOTAL_SECONDS) * 100;
                    const reached = currentSec >= m.second;
                    return (
                      <button
                        key={`${m.second}-${m.label}`}
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setCurrentSec(m.second);
                        }}
                        style={{ left: `${leftPct}%` }}
                        title={`${formatMMSS(m.second)} — ${m.label}: ${m.detail}`}
                        className={cn(
                          "pointer-events-auto absolute top-0.5 size-3 -translate-x-1/2 rounded-full ring-4 transition-transform hover:scale-125",
                          DOT_COLOR[m.badgeTone],
                          !reached && "opacity-55",
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between font-mono text-[10px] text-subtle">
                <span>00:00</span>
                <span>02:30</span>
                <span>05:00</span>
                <span>07:30</span>
                <span>10:00</span>
              </div>
            </div>

            {/* Dải nút bấm nhanh các mốc sự kiện quan trọng */}
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
              {candidate.milestones.map((m) => {
                const isActive = activeMilestone?.second === m.second;
                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setCurrentSec(m.second);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors",
                      isActive
                        ? "border-primary bg-primary/15 font-semibold text-fg"
                        : "border-line bg-card text-muted hover:border-line-strong hover:text-fg",
                    )}
                  >
                    <span className="font-mono text-[10px] text-subtle">{formatMMSS(m.second)}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Huy hiệu trạng thái hành động hiện tại */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
            <div className="flex items-center gap-2">
              <Badge tone={frame.actionTone} dot>
                Trạng thái lúc {formatMMSS(currentSec)}
              </Badge>
              <span className="text-xs font-medium text-fg">{frame.actionBadge}</span>
            </div>
            <span className="font-mono text-[11px] text-muted">
              {codeLines.length} dòng · C++20 (GCC 12)
            </span>
          </div>

          {/* Khung xem mã nguồn có đánh số dòng cập nhật trực tiếp */}
          <div className="overflow-hidden rounded-xl border border-line-strong bg-bg">
            <div className="flex items-center justify-between border-b border-line bg-surface px-3.5 py-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-danger/70" />
                <span className="size-2.5 rounded-full bg-warning/70" />
                <span className="size-2.5 rounded-full bg-success/70" />
                <span className="ml-2 font-mono text-muted">solution_p001.cpp</span>
              </div>
              <span className="font-mono text-[11px] text-subtle">
                {candidate.name}
              </span>
            </div>

            <div className="max-h-[380px] min-h-[260px] overflow-auto py-3 font-mono text-xs leading-6">
              {codeLines.map((line, i) => (
                <div
                  key={i}
                  className="flex gap-3 px-3.5 hover:bg-elevated/50"
                >
                  <span className="w-6 shrink-0 text-right text-[11px] text-subtle select-none">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre text-fg/95">{line || " "}</span>
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Biểu đồ cột tốc độ gõ phím (ký tự / 30 giây) */}
      <Card>
        <CardHeader
          icon={<Keyboard />}
          title="Nhịp độ gõ phím theo từng khung 30 giây (Keystroke Dynamics)"
          description="Phân biệt nhịp ngắt nghỉ suy nghĩ, xóa sửa tự nhiên (Tùng/Yến) với hành vi đứng im rời tab rồi gõ chép tốc độ phẳng (Khánh)"
        />
        <CardBody>
          <BarChart
            data={candidate.keystrokesPer30s}
            activeIndex={activeBarIndex}
            onSelectBar={(idx) => {
              setPlaying(false);
              setCurrentSec(idx * 30);
            }}
          />
        </CardBody>
      </Card>
    </div>
  );
}
