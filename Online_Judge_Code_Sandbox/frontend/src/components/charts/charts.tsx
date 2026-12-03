"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/* =========================================================
   1. RADAR CHART (5 chiều năng lực 0–100 + đa giác chuẩn so sánh)
   ========================================================= */

export interface RadarAxis {
  label: string;
  value: number; // 0..100
  benchmark?: number; // 0..100
}

export function RadarChart({
  axes,
  primaryLabel = "Ứng viên",
  benchmarkLabel = "TB đợt tuyển",
  className,
}: {
  axes: RadarAxis[];
  primaryLabel?: string;
  benchmarkLabel?: string;
  className?: string;
}) {
  const count = axes.length;
  const width = 380;
  const height = 290;
  const cx = width / 2;
  const cy = 148;
  const radius = 92;
  const rings = [20, 40, 60, 80, 100];
  const hasBenchmark = axes.some((a) => typeof a.benchmark === "number");

  const pointAt = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      angle,
    };
  };

  const polygonPoints = (values: number[]) =>
    values
      .map((v, idx) => {
        const p = pointAt(idx, v);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full max-w-[380px] select-none overflow-visible"
        role="img"
        aria-label="Biểu đồ Radar đánh giá năng lực 5 chiều"
      >
        {/* Các vòng lưới đồng tâm */}
        {rings.map((ring) => (
          <polygon
            key={ring}
            points={polygonPoints(axes.map(() => ring))}
            fill="none"
            stroke="var(--line-strong)"
            strokeWidth={ring === 100 ? 1.2 : 0.8}
            strokeDasharray={ring === 100 ? undefined : "3 3"}
            opacity={ring === 100 ? 0.9 : 0.65}
          />
        ))}

        {/* Nhãn mốc % trên trục dọc */}
        {[40, 80].map((ring) => {
          const p = pointAt(0, ring);
          return (
            <text
              key={ring}
              x={p.x + 5}
              y={p.y + 3}
              fontSize="9"
              fill="var(--subtle)"
              className="font-mono"
            >
              {ring}
            </text>
          );
        })}

        {/* Các trục nối từ tâm ra đỉnh */}
        {axes.map((_, idx) => {
          const outer = pointAt(idx, 100);
          return (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="var(--line-strong)"
              strokeWidth={0.9}
              opacity={0.75}
            />
          );
        })}

        {/* Đa giác mức trung bình đợt tuyển */}
        {hasBenchmark && (
          <polygon
            points={polygonPoints(axes.map((a) => a.benchmark ?? 0))}
            fill="var(--info)"
            fillOpacity={0.1}
            stroke="var(--info)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        )}

        {/* Đa giác năng lực chính của ứng viên */}
        <polygon
          points={polygonPoints(axes.map((a) => a.value))}
          fill="var(--primary)"
          fillOpacity={0.24}
          stroke="var(--primary)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Điểm đỉnh của mức chuẩn */}
        {hasBenchmark &&
          axes.map((a, idx) => {
            const p = pointAt(idx, a.benchmark ?? 0);
            return (
              <circle
                key={`bm-${a.label}`}
                cx={p.x}
                cy={p.y}
                r={2.6}
                fill="var(--card)"
                stroke="var(--info)"
                strokeWidth={1.5}
              />
            );
          })}

        {/* Điểm đỉnh của ứng viên */}
        {axes.map((a, idx) => {
          const p = pointAt(idx, a.value);
          return (
            <circle
              key={`val-${a.label}`}
              cx={p.x}
              cy={p.y}
              r={4}
              fill="var(--primary)"
              stroke="var(--card)"
              strokeWidth={1.6}
            >
              <title>
                {a.label}: {a.value}/100
                {typeof a.benchmark === "number" ? ` (${benchmarkLabel}: ${a.benchmark})` : ""}
              </title>
            </circle>
          );
        })}

        {/* Nhãn trục + điểm số xung quanh chu vi */}
        {axes.map((a, idx) => {
          const labelPt = pointAt(idx, 124);
          const cos = Math.cos(labelPt.angle);
          const sin = Math.sin(labelPt.angle);
          const anchor = Math.abs(cos) < 0.25 ? "middle" : cos > 0 ? "start" : "end";
          const dyOffset = sin < -0.6 ? -6 : sin > 0.6 ? 10 : 0;

          return (
            <g key={`lbl-${a.label}`} transform={`translate(${labelPt.x.toFixed(1)}, ${(labelPt.y + dyOffset).toFixed(1)})`}>
              <text
                textAnchor={anchor}
                fontSize="11.5"
                fontWeight="600"
                fill="var(--fg)"
              >
                {a.label}
              </text>
              <text
                y={14}
                textAnchor={anchor}
                fontSize="10.5"
                fill="var(--primary)"
                className="font-mono font-semibold"
              >
                {a.value}
                {typeof a.benchmark === "number" && (
                  <tspan fill="var(--muted)" fontWeight="400">
                    {" "}
                    / TB {a.benchmark}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Chú giải */}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" />
          <span className="font-medium text-fg">{primaryLabel}</span>
        </span>
        {hasBenchmark && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 border-t-2 border-dashed border-info" />
            <span>{benchmarkLabel}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   2. AREA CHART (Time-series lưu lượng nộp bài / hệ thống)
   ========================================================= */

export interface AreaPoint {
  label: string;
  value: number;
  highlight?: boolean;
  note?: string;
}

export function AreaChart({
  data,
  height = 210,
  color = "var(--primary)",
  unit = "bài/phút",
  className,
}: {
  data: AreaPoint[];
  height?: number;
  color?: string;
  unit?: string;
  className?: string;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(10, ...data.map((d) => d.value));
  const yMax = Math.ceil(rawMax / 50) * 50;
  const yTicks = [0, Math.round(yMax * 0.5), yMax];

  const coords = data.map((d, idx) => {
    const x = padLeft + (data.length <= 1 ? plotW / 2 : (idx / (data.length - 1)) * plotW);
    const y = padTop + plotH - (d.value / yMax) * plotH;
    return { x, y, ...d, idx };
  });

  // Đường cong mượt nhẹ qua các điểm (Catmull-Rom -> Cubic Bezier đơn giản)
  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.max(padTop, Math.min(padTop + plotH, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.max(padTop, Math.min(padTop + plotH, p2.y - (p3.y - p1.y) / 6));
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(coords);
  const baselineY = padTop + plotH;
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : "";

  const activePoint =
    hoverIdx !== null && coords[hoverIdx]
      ? coords[hoverIdx]
      : coords.reduce((best, cur) => (cur.value > best.value ? cur : best), coords[0]);

  return (
    <div className={cn("w-full", className)}>
      {/* Thanh thông tin điểm đang chọn / đỉnh */}
      {activePoint && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ background: activePoint.highlight ? "var(--danger)" : color }}
            />
            <span className="font-mono text-muted">{activePoint.label}</span>
            <span className="font-mono font-semibold text-fg">
              {activePoint.value} {unit}
            </span>
          </div>
          {activePoint.note ? (
            <span className="text-warning">{activePoint.note}</span>
          ) : (
            <span className="text-subtle">Rê chuột lên biểu đồ để xem từng mốc thời gian</span>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Biểu đồ miền theo thời gian"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Đường lưới ngang + nhãn trục Y */}
        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray={tick === 0 ? undefined : "4 4"}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="var(--muted)"
                className="font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Vùng tô màu & đường biểu diễn */}
        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth={2.2} />}

        {/* Crosshair khi hover */}
        {hoverIdx !== null && coords[hoverIdx] && (
          <line
            x1={coords[hoverIdx].x}
            y1={padTop}
            x2={coords[hoverIdx].x}
            y2={baselineY}
            stroke="var(--line-strong)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {/* Các điểm dữ liệu & vùng bắt sự kiện chuột */}
        {coords.map((pt, idx) => {
          const showXLabel = idx === 0 || idx === coords.length - 1 || idx % 5 === 0;
          const isHovered = hoverIdx === idx;
          const sliceW = plotW / Math.max(1, coords.length - 1);

          return (
            <g key={pt.label}>
              {showXLabel && (
                <text
                  x={pt.x}
                  y={height - 7}
                  textAnchor={idx === 0 ? "start" : idx === coords.length - 1 ? "end" : "middle"}
                  fontSize="10"
                  fill="var(--muted)"
                  className="font-mono"
                >
                  {pt.label}
                </text>
              )}

              {pt.highlight && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={7}
                  fill="var(--danger)"
                  fillOpacity={0.2}
                />
              )}

              {(pt.highlight || isHovered) && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 4.5 : 3.5}
                  fill={pt.highlight ? "var(--danger)" : color}
                  stroke="var(--card)"
                  strokeWidth={1.5}
                />
              )}

              <rect
                x={pt.x - sliceW / 2}
                y={padTop}
                width={sliceW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              >
                <title>
                  {pt.label}: {pt.value} {unit}
                  {pt.note ? ` — ${pt.note}` : ""}
                </title>
              </rect>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* =========================================================
   3. BAR CHART (Mật độ gõ phím ký tự / 30 giây + đồng bộ Playback)
   ========================================================= */

export interface BarDatum {
  label: string; // e.g. "00:30"
  value: number;
  tone?: "primary" | "info" | "success" | "warning" | "danger" | "muted";
  note?: string;
}

const BAR_TONE_COLOR: Record<NonNullable<BarDatum["tone"]>, string> = {
  primary: "var(--primary)",
  info: "var(--info)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  muted: "var(--line-strong)",
};

export function BarChart({
  data,
  height = 155,
  unit = "ký tự / 30s",
  activeIndex,
  onSelectBar,
  className,
}: {
  data: BarDatum[];
  height?: number;
  unit?: string;
  activeIndex?: number;
  onSelectBar?: (index: number) => void;
  className?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 620;
  const padLeft = 36;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(20, ...data.map((d) => d.value));
  const yMax = Math.ceil(rawMax / 40) * 40;
  const yTicks = [0, Math.round(yMax / 2), yMax];

  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.max(6, slotW * 0.66);

  const inspectIdx = hoverIdx ?? activeIndex ?? null;
  const inspected = inspectIdx !== null && data[inspectIdx] ? data[inspectIdx] : null;

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted">
          Đơn vị: <b className="font-mono text-fg">{unit}</b>
        </span>
        {inspected ? (
          <span className="font-mono text-fg">
            Mốc <span className="text-primary">{inspected.label}</span>: <b>{inspected.value}</b> ký tự
            {inspected.note ? <span className="ml-1.5 font-sans text-muted">· {inspected.note}</span> : null}
          </span>
        ) : (
          <span className="text-subtle">Nhấp cột bất kỳ để tua tới mốc 30s tương ứng</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Biểu đồ cột tốc độ gõ phím mỗi 30 giây"
      >
        {/* Đường lưới ngang */}
        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / yMax) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray={tick === 0 ? undefined : "3 3"}
              />
              <text
                x={padLeft - 6}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5"
                fill="var(--muted)"
                className="font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Các cột */}
        {data.map((d, idx) => {
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const barH = d.value === 0 ? 2 : Math.max(4, (d.value / yMax) * plotH);
          const y = padTop + plotH - barH;
          const isCurrent = activeIndex === idx;
          const isHovered = hoverIdx === idx;
          const fill = d.value === 0 ? "var(--line-strong)" : BAR_TONE_COLOR[d.tone ?? "primary"];
          const showLabel = idx === 0 || idx === data.length - 1 || (idx + 1) % 4 === 0;

          return (
            <g
              key={d.label}
              className={cn(onSelectBar && "cursor-pointer")}
              onMouseEnter={() => setHoverIdx(idx)}
              onClick={() => onSelectBar?.(idx)}
            >
              {isCurrent && (
                <rect
                  x={padLeft + idx * slotW + 1}
                  y={padTop}
                  width={Math.max(2, slotW - 2)}
                  height={plotH}
                  rx={4}
                  fill="var(--primary)"
                  fillOpacity={0.1}
                />
              )}

              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                fill={fill}
                opacity={isCurrent || isHovered ? 1 : 0.8}
                stroke={isCurrent ? "var(--fg)" : "none"}
                strokeWidth={isCurrent ? 1 : 0}
              >
                <title>
                  {d.label}: {d.value} {unit}
                  {d.note ? ` (${d.note})` : ""}
                </title>
              </rect>

              {showLabel && (
                <text
                  x={x + barW / 2}
                  y={height - 7}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill={isCurrent ? "var(--fg)" : "var(--muted)"}
                  className="font-mono"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
