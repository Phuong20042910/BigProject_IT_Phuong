"use client";

import { demoOnly } from "@/lib/backend-api";

import { qaAvailable } from "@/lib/environment";

import {
  Bot,
  Cpu,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatNumber, formatVND } from "@/lib/utils";

import { VoucherManager } from "@/features/vouchers/voucher-manager";

const BLOCKED_IPS = [
  {
    ip: "103.221.220.44",
    asn: "ASN-131429 Datacenter Proxy",
    rate: "148 req/s",
    clickMs: "9 ms",
    action: "BLACKLIST 24H",
  },
  {
    ip: "18.141.192.108",
    asn: "AWS ap-southeast-1 Bot Cluster",
    rate: "310 req/s",
    clickMs: "6 ms",
    action: "BLACKLIST 24H",
  },
  {
    ip: "45.76.182.19",
    asn: "Vultr Headless Chromium Farm",
    rate: "84 req/s",
    clickMs: "14 ms",
    action: "HTTP 403 REJECT",
  },
  {
    ip: "14.161.22.190",
    asn: "VNPT Residential (Suspicious)",
    rate: "12 req/s",
    clickMs: "420 ms",
    action: "REQUIRE MCAPTCHA",
  },
];

export default function AdminCampaignsAndResiliencePage() {
  return demoOnly ? <DemoCampaigns /> : <VoucherManager />;
}

function DemoCampaigns() {
  const {
    events,
    telemetry,
    prewarmRedisStock,
    toggleFeatureDegradation,
    setCircuitBreakerState,
  } = useFlash();

  return (
    <div className="space-y-8">
      <VoucherManager />
      {/* SECTION 5.7: GRACEFUL DEGRADATION & CIRCUIT BREAKER */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 via-surface to-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 font-mono text-xs font-bold text-warning">
              <Cpu className="size-3.5" />
              MỤC 5.7 · FEATURE DEGRADATION
            </span>
            <span className="font-mono text-xs font-bold text-fg">
              CPU Hiện tại: {telemetry.cpuPercent}%
            </span>
          </div>

          <h2 className="font-display text-xl font-black text-fg">
            Chính Sách Hạ Tải Chủ Động (Cắt Tỉa Tính Năng Phụ)
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            Khi CPU &ge; 90% hoặc Connection Pool &ge; 85%, hệ thống tự tắt{" "}
            <strong>Recommendation</strong>, <strong>Reviews/Bình luận</strong> và{" "}
            <strong>Push Notifications</strong> để dồn 100% tài nguyên cho Checkout!
          </p>

          <div className="space-y-2 text-xs">
            {[
              { svc: "Checkout & Redis Lua Engine", essential: true },
              { svc: "Product Reviews & Comments", essential: false },
              { svc: "AI Personalized Recommendations", essential: false },
              { svc: "Marketing Push Notifications", essential: false },
            ].map((item) => (
              <div
                key={item.svc}
                className="flex items-center justify-between rounded-xl border border-line bg-elevated/50 px-3.5 py-2.5"
              >
                <span className="font-semibold text-fg">{item.svc}</span>
                {item.essential ? (
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-success">
                    100% PRIORITY
                  </span>
                ) : (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold",
                      telemetry.featureDegradationActive
                        ? "bg-amber-500/25 text-warning"
                        : "bg-cyan-500/20 text-accent"
                    )}
                  >
                    {telemetry.featureDegradationActive ? "PAUSED (SHED LOAD)" : "RUNNING"}
                  </span>
                )}
              </div>
            ))}
          </div>

          {qaAvailable && <button
            onClick={() => toggleFeatureDegradation()}
            className={cn(
              "w-full rounded-2xl py-3 text-xs font-black transition",
              telemetry.featureDegradationActive
                ? "bg-emerald-500 text-slate-950"
                : "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950"
            )}
          >
            {telemetry.featureDegradationActive
              ? "Khôi phục toàn bộ dịch vụ phụ (Normal Mode)"
              : "⚡ Kích Hoạt Hạ Tải Chủ Động Ngay (Kiểm chứng trên Trang Chủ)"}
          </button>}
        </div>

        {/* Database Circuit Breaker */}
        <div className="rounded-3xl border border-rose-400/35 bg-gradient-to-br from-rose-500/15 via-surface to-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 font-mono text-xs font-bold text-danger">
              <Database className="size-3.5" />
              MỤC 5.7 · DATABASE CIRCUIT BREAKER
            </span>
            <span className="font-mono text-xs font-bold text-danger">
              DB Latency: {telemetry.dbLatencyMs} ms
            </span>
          </div>

          <h2 className="font-display text-xl font-black text-fg">
            Cầu Chì Tự Ngắt Bảo Vệ PostgreSQL ACID
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            Nếu độ trễ PostgreSQL vượt quá <strong>500ms trong 30 giây liên tục</strong>, API
            Gateway chuyển sang trạng thái <code>OPEN</code>, từ chối nhận đơn mới để cứu Database
            khỏi sập dây chuyền.
          </p>

          <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-3 sm:gap-3">
            {(
              [
                {
                  st: "CLOSED",
                  desc: "Bình thường (< 50ms)",
                  activeClass: "border-emerald-400 bg-emerald-500/25 text-success",
                },
                {
                  st: "HALF_OPEN",
                  desc: "Thăm dò phục hồi (10% tải)",
                  activeClass: "border-amber-400 bg-amber-500/25 text-warning",
                },
                {
                  st: "OPEN",
                  desc: "Ngắt mạch bảo vệ DB (>500ms)",
                  activeClass: "border-rose-500 bg-rose-500/30 text-danger",
                },
              ] as const
            ).map((c) => (
              <button
                key={c.st}
                disabled={!qaAvailable}
                onClick={() => setCircuitBreakerState(c.st)}
                className={cn(
                  "rounded-2xl border p-3.5 text-left transition",
                  telemetry.circuitBreakerState === c.st
                    ? c.activeClass
                    : "border-line bg-elevated/40 text-muted hover:text-fg"
                )}
              >
                <div className="font-mono text-sm font-black">{c.st}</div>
                <div className="mt-1 text-[11px] opacity-85">{c.desc}</div>
              </button>
            ))}
          </div>

          {qaAvailable && <div className="rounded-2xl border border-line bg-elevated/40 p-3.5 text-xs text-muted">
            💡 <strong>Mẹo Demo:</strong> Hãy chuyển cầu chì sang <code>OPEN</code> rồi bấm{" "}
            <em>&ldquo;Săn Ngay&rdquo;</em> ở trang khách hàng để thấy API Gateway trả về{" "}
            <code>HTTP 503</code> tức thì!
          </div>}
        </div>
      </div>

      {/* SECTION 5.5: ANTI-SCALPING ENGINE LIVE LOG */}
      <div className="rounded-3xl border border-line bg-surface/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
              <Bot className="size-4" />
              MỤC 5.5 · ANTI-SCALPING & BOT FIREWALL RADAR
            </span>
            <h3 className="font-display text-xl font-black text-fg">
              Nhật Ký Chặn Bot Gom Vé Chợ Đen ({formatNumber(telemetry.blockedBotRequests)} bị chặn)
            </h3>
          </div>
          {qaAvailable && <button
            onClick={prewarmRedisStock}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-black text-white"
          >
            <RefreshCw className="size-3.5" />
            Pre-warm Toàn Bộ Kho Sự Kiện
          </button>}
        </div>

        <div tabIndex={0} aria-label="Bảng nhật ký chống bot, có thể cuộn ngang" className="max-w-full overflow-x-auto overscroll-x-contain">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2.5 pr-4">Địa chỉ IP Nguồn</th>
                <th className="py-2.5 pr-4">Nhận Diện Mạng / Vân Tay</th>
                <th className="py-2.5 pr-4">IP Velocity</th>
                <th className="py-2.5 pr-4">Time-to-Click</th>
                <th className="py-2.5">Hành Động WAF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {BLOCKED_IPS.map((row) => (
                <tr key={row.ip}>
                  <td className="py-3 pr-4 font-mono font-bold text-fg">{row.ip}</td>
                  <td className="py-3 pr-4 text-muted">{row.asn}</td>
                  <td className="py-3 pr-4 font-mono text-danger">{row.rate}</td>
                  <td className="py-3 pr-4 font-mono text-warning">{row.clickMs}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-danger">
                      {row.action}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* EVENT CAMPAIGN CONFIG SUMMARY */}
      <div className="grid gap-4 md:grid-cols-2">
        {events.map((evt) => {
          const totalInit = evt.zones.reduce((s, z) => s + z.initialStock, 0);
          const totalRem = evt.zones.reduce((s, z) => s + z.redisStock, 0);
          return (
            <div key={evt.id} className="festival-card rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-accent">{evt.categoryLabel}</div>
                <h4 className="font-display text-base font-black text-fg">{evt.title}</h4>
                <div className="text-xs text-muted">
                  Quota: {evt.maxQuotaPerUser} vé/SĐT · Tồn kho Redis: {totalRem}/{totalInit} · Giá từ{" "}
                  {formatVND(Math.min(...evt.zones.map((z) => z.price)))}
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-emerald-500/15 px-3 py-1.5 font-mono text-xs font-bold text-success">
                <ShieldCheck className="mr-1 inline size-3.5" />
                SYNCED
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
