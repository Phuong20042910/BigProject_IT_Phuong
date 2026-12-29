"use client";

import { qaAvailable } from "@/lib/environment";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Flame,
  Gauge,
  Layers,
  RefreshCw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { formatNumber } from "@/lib/utils";

export default function AdminWarRoomPage() {
  const { telemetry, events, deals, orders, prewarmRedisStock } = useFlash();

  const totalRedisTicketStock = events.reduce(
    (s, e) => s + e.zones.reduce((zs, z) => zs + z.redisStock, 0),
    0
  );
  const totalRedisDealStock = deals.reduce((s, d) => s + d.redisStock, 0);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">Tổng quan vận hành</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {[
          {
            label: "Lưu Lượng Thực Tế (RPS)",
            value: `${formatNumber(telemetry.currentRps)}/s`,
            sub: "Mục tiêu: 5.000 - 15.000 RPS",
            grad: "from-cyan-500/25 to-blue-600/10 border-cyan-400/35",
            text: "text-accent",
            icon: Gauge,
          },
          {
            label: "Độ Trễ P99 (Redis Lua)",
            value: `${telemetry.p99LatencyMs} ms`,
            sub: `Lua Exec TB: ${telemetry.redisLuaAvgMs} ms`,
            grad: "from-emerald-500/25 to-teal-600/10 border-emerald-400/35",
            text: "text-success",
            icon: Zap,
          },
          {
            label: "Bán Âm Kho (Overselling)",
            value: "0 ĐƠN",
            sub: "Cam kết tuyệt đối Atomic 100%",
            grad: "from-amber-500/25 to-orange-600/10 border-amber-400/35",
            text: "text-warning",
            icon: ShieldCheck,
          },
          {
            label: "Hàng Đợi RabbitMQ",
            value: `${formatNumber(telemetry.rabbitMqDepth)} msg`,
            sub: `Batch Worker: ${telemetry.workerBatchRate} đơn/s`,
            grad: "from-fuchsia-500/25 to-violet-600/10 border-fuchsia-400/35",
            text: "text-accent",
            icon: Layers,
          },
          {
            label: "Tải CPU & DB Pool",
            value: `${telemetry.cpuPercent}% / ${telemetry.dbPoolPercent}%`,
            sub: `Circuit Breaker: ${telemetry.circuitBreakerState}`,
            grad: "from-rose-500/25 to-pink-600/10 border-rose-400/35",
            text: "text-danger",
            icon: Cpu,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border bg-gradient-to-br p-4 shadow-lg ${kpi.grad}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">{kpi.label}</span>
                <Icon className={`size-4 ${kpi.text}`} />
              </div>
              <div className={`mt-2 font-display text-2xl font-black ${kpi.text}`}>
                {kpi.value}
              </div>
              <div className="mt-1 font-mono text-[11px] text-muted">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* LIVE ANIMATED ARCHITECTURAL PIPELINE (Section 2 Diagram Brought to Life!) */}
      <div className="rounded-3xl border border-line-strong on-dark bg-slate-900 p-6 text-white shadow-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold text-accent">
              LIVE ARCHITECTURAL DATAFLOW · DECOUPLED ASYNC PIPELINE
            </span>
            <h2 className="font-display text-xl font-black">
              Sơ Đồ Luồng Xử Lý Chịu Tải Cao Đang Hoạt Động Trực Tuyến
            </h2>
          </div>
          {qaAvailable && <Link
            href="/admin/stress-test"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-black text-white"
          >
            <Flame className="size-4" />
            Bắn Tải 20.000 VU Bằng k6
            <ArrowRight className="size-3.5" />
          </Link>}
        </div>

        {/* SVG Pipeline with Flowing Animated Packets */}
        <div tabIndex={0} aria-label="Sơ đồ hệ thống, có thể cuộn ngang" className="max-w-full overflow-x-auto overscroll-x-contain pb-2">
          <svg viewBox="0 0 1020 190" className="min-w-[860px] w-full">
            {/* Animated Connector Lines */}
            {[170, 365, 560, 755].map((x) => (
              <g key={x}>
                <line
                  x1={x}
                  y1="95"
                  x2={x + 55}
                  y2="95"
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth="4"
                />
                <line
                  x1={x}
                  y1="95"
                  x2={x + 55}
                  y2="95"
                  stroke="#06b6d4"
                  strokeWidth="4"
                  className="animate-packet"
                />
              </g>
            ))}

            {/* 5 Pipeline Nodes */}
            {[
              {
                x: 20,
                title: "1. Nginx / Gateway",
                sub: "Token Bucket Rate Limit",
                metric: `${formatNumber(telemetry.currentRps)} req/s`,
                color: "#ec4899",
              },
              {
                x: 215,
                title: "2. Redis 7 Cluster",
                sub: "Lua Atomic Decrement",
                metric: `${telemetry.redisLuaAvgMs}ms · HTTP 202`,
                color: "#ff3b5c",
              },
              {
                x: 410,
                title: "3. RabbitMQ Queue",
                sub: "Backpressure & 10m TTL",
                metric: `${telemetry.rabbitMqDepth} queued`,
                color: "#ffb800",
              },
              {
                x: 605,
                title: "4. Async Worker",
                sub: "Batch Consume & Idempotency",
                metric: `${telemetry.workerBatchRate} batch/s`,
                color: "#8b5cf6",
              },
              {
                x: 800,
                title: "5. PostgreSQL 16",
                sub: `Circuit: ${telemetry.circuitBreakerState}`,
                metric: `Latency: ${telemetry.dbLatencyMs}ms`,
                color:
                  telemetry.circuitBreakerState === "OPEN" ? "#ef4444" : "#10b981",
              },
            ].map((node) => (
              <g key={node.title} transform={`translate(${node.x}, 25)`}>
                <rect
                  width="155"
                  height="135"
                  rx="18"
                  fill="rgba(255,255,255,0.06)"
                  stroke={node.color}
                  strokeWidth="2"
                />
                <circle cx="24" cy="26" r="6" fill={node.color} />
                <text x="38" y="30" fill="#ffffff" fontSize="12" fontWeight="800">
                  {node.title}
                </text>
                <text x="16" y="62" fill="#cbd5e1" fontSize="10.5">
                  {node.sub}
                </text>
                <rect
                  x="14"
                  y="86"
                  width="127"
                  height="32"
                  rx="9"
                  fill="rgba(0,0,0,0.45)"
                />
                <text
                  x="77"
                  y="106"
                  textAnchor="middle"
                  fill={node.color}
                  fontSize="11.5"
                  fontFamily="monospace"
                  fontWeight="800"
                >
                  {node.metric}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Bottom 2 Columns: Live Redis Inventory Sync & Lua Script Viewer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-line bg-surface/90 p-6 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-black text-fg">
                Tồn Kho Trên RAM Redis Thời Gian Thực
              </h3>
              <p className="text-xs text-muted">
                Vé Concert còn: {totalRedisTicketStock} · Sản phẩm Flash Sale còn:{" "}
                {totalRedisDealStock} · Đơn phát sinh: {orders.length}
              </p>
            </div>
            {qaAvailable && <button
              onClick={prewarmRedisStock}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-success ring-1 ring-emerald-400/30 hover:bg-emerald-500/30"
            >
              <RefreshCw className="size-3.5" />
              Pre-warm Redis
            </button>}
          </div>

          <div className="space-y-3">
            {deals.slice(0, 5).map((d) => {
              const pctLeft = Math.round((d.redisStock / d.initialStock) * 100);
              return (
                <div key={d.id} className="rounded-xl border border-line bg-elevated/40 p-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate pr-2 text-fg">{d.title}</span>
                    <span className="font-mono text-warning">
                      Redis: {d.redisStock} / {d.initialStock}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-card">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-500 transition-all duration-500"
                      style={{ width: `${pctLeft}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Core Redis Lua Atomic Script Showcase (Section 3.1) */}
        <div className="rounded-3xl border border-line on-dark bg-slate-900 p-6 text-white min-w-0 space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-danger">
              <Database className="size-3.5" />
              stock_decrement.lua (Atomic Single-Thread)
            </span>
            <span className="font-mono text-[11px] text-success">SHA1 Cached</span>
          </div>
          <p className="text-xs text-purple-200/80">
            Thực thi nguyên tử trên Redis: Không bao giờ xảy ra Race Condition dù 100.000 người bấm cùng mili-giây!
          </p>
          <pre className="overflow-x-auto rounded-2xl bg-black/55 p-4 font-mono text-[11px] leading-relaxed text-accent ring-1 ring-white/10">
{`-- 1. Chống mua lặp vượt Quota (Set)
if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then
  return -1 -- Mỗi user chỉ được mua theo Quota
end

-- 2. Kiểm tra tồn kho trên RAM
local stock = tonumber(redis.call('GET', KEYS[1]) or "0")
if stock <= 0 then
  return 0 -- HTTP 400: Đã hết hàng (2ms)
end

-- 3. Trừ kho nguyên tử & Ghi nhận User
redis.call('DECR', KEYS[1])
redis.call('SADD', KEYS[2], ARGV[1])
return 1 -- HTTP 202: Đẩy vào RabbitMQ`}
          </pre>
        </div>
      </div>
    </div>
  );
}
