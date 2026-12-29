"use client";

import { demoOnly } from "@/lib/backend-api";
import { notFound } from "next/navigation";

import { useState } from "react";
import {
  Ban,
  CheckCircle2,
  Database,
  FileJson,
  Plus,
  RotateCw,
  Server,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatVND } from "@/lib/utils";

const CLUSTER_NODES = [
  {
    name: "redis-shard-01 (Master Stock & Lua)",
    role: "Redis 7.4 In-Memory",
    metric: "14,820 ops/s · RAM 1.8GB / 8GB",
    latency: "0.3 ms",
    status: "HEALTHY",
  },
  {
    name: "redis-shard-02 (ZSET Waiting Room)",
    role: "Redis 7.4 Sorted Set",
    metric: "9,410 ops/s · 28k ZSET members",
    latency: "0.4 ms",
    status: "HEALTHY",
  },
  {
    name: "rabbitmq-broker-01 (Order & Delayed Exchange)",
    role: "RabbitMQ 3.13 Quorum Queue",
    metric: "450 msg/s ack · x-delayed-message 600s",
    latency: "1.9 ms",
    status: "HEALTHY",
  },
  {
    name: "postgres-primary-01 (Orders & Ledger ACID)",
    role: "PostgreSQL 16 NVMe",
    metric: "Pool 42/100 · WAL Sync ON",
    latency: "14.2 ms",
    status: "HEALTHY",
  },
];

export default function AdminWebhooksAndClusterPage() {
  if (!demoOnly) notFound();
  return <DemoPage />;
}

function DemoPage() {
  const {
    webhookLogs,
    replayWebhookLog,
    blacklistedIps,
    banIpAddress,
    unbanIpAddress,
  } = useFlash();

  const [selectedWhId, setSelectedWhId] = useState<string>(webhookLogs[0]?.id || "");
  const [newIp, setNewIp] = useState("");
  const [newReason, setNewReason] = useState("Nghi vấn Tool Auto-Click bắn API > 25 req/s");

  const selectedLog =
    webhookLogs.find((w) => w.id === selectedWhId) || webhookLogs[0];

  return (
    <div className="space-y-8">
      {/* 1. CLUSTER INFRASTRUCTURE HEALTH CARDS */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-black text-fg">
          1. Trạng Thái Cụm Hạ Tầng Phân Tán (Redis Shards · RabbitMQ · PostgreSQL)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CLUSTER_NODES.map((n) => (
            <div key={n.name} className="festival-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <Server className="size-4 text-cyan-400" />
                <span className="rounded-full bg-success/10 px-2 py-0.5 font-mono text-[10px] font-bold text-success">
                  {n.status} · {n.latency}
                </span>
              </div>
              <div className="font-display text-sm font-black text-fg">{n.name}</div>
              <div className="text-[11px] font-semibold text-muted">{n.role}</div>
              <div className="font-mono text-[11px] text-muted">{n.metric}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. WEBHOOK IPN INSPECTOR & IDEMPOTENT REPLAY TESTER */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-line bg-surface/90 p-6 space-y-4 lg:col-span-7">
          <div>
            <span className="font-mono text-xs font-bold text-amber-400">
              PAYMENT GATEWAY IPN CALLBACKS · HMAC-SHA512 & IDEMPOTENCY
            </span>
            <h2 className="font-display text-xl font-black text-fg">
              2. Nhật Ký Nhận Webhook IPN Từ VNPay / MoMo ({webhookLogs.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {webhookLogs.map((log) => {
              const active = selectedLog?.id === log.id;
              return (
                <div
                  key={log.id}
                  onClick={() => setSelectedWhId(log.id)}
                  className={cn(
                    "cursor-pointer rounded-2xl border p-4 transition-all",
                    active
                      ? "border-[#ff3b5c] bg-[#ff3b5c]/10"
                      : "border-line bg-elevated/40 hover:border-line-strong"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-card px-2 py-0.5 font-mono font-bold text-fg">
                        {log.gateway}
                      </span>
                      <span className="font-mono font-bold text-cyan-400">{log.orderId}</span>
                      <span className="text-muted">· {log.receivedAt}</span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold",
                        log.httpStatus === 200
                          ? "bg-emerald-500/20 text-emerald-300"
                          : log.httpStatus === 409
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-rose-500/20 text-rose-300"
                      )}
                    >
                      HTTP {log.httpStatus} ({log.processingMs}ms)
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted">{log.resultNote}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Raw JSON Payload & Replay Button */}
        <div className="rounded-3xl border border-line bg-[#0c071e] p-6 text-white space-y-4 lg:col-span-5">
          {selectedLog && (
            <>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300">
                  <FileJson className="size-4" />
                  RAW WEBHOOK PAYLOAD ({selectedLog.gateway})
                </span>
                {selectedLog.hmacVerified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    HMAC Valid
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                    <ShieldAlert className="size-3.5" />
                    Spoofed Hash!
                  </span>
                )}
              </div>

              <div className="text-xs text-purple-200/80">
                Giá trị giao dịch: <strong className="text-amber-300">{formatVND(selectedLog.amount)}</strong> ·
                Số lần cổng thanh toán bắn lặp (Replay): <strong>{selectedLog.replayCount}</strong>
              </div>

              <pre className="overflow-x-auto rounded-2xl bg-black/60 p-4 font-mono text-xs leading-relaxed text-emerald-300 ring-1 ring-white/10">
                {JSON.stringify(selectedLog.rawPayload, null, 2)}
              </pre>

              <button
                disabled={!selectedLog.hmacVerified}
                onClick={() => replayWebhookLog(selectedLog.id)}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-black transition",
                  selectedLog.hmacVerified
                    ? "bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-lg"
                    : "cursor-not-allowed bg-white/10 text-white/40"
                )}
              >
                <RotateCw className="size-4" />
                🔁 Giả Lập Cổng Thanh Toán Bắn Lặp Webhook (Test Idempotency)
              </button>
            </>
          )}
        </div>
      </section>

      {/* 3. INTERACTIVE WAF IP BLACKLIST MANAGEMENT */}
      <section className="rounded-3xl border border-line bg-surface/90 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-black text-fg">
              3. Quản Lý Danh Sách Đen WAF IP Blacklist 24h ({blacklistedIps.length} IP đang chặn)
            </h2>
            <p className="text-xs text-muted">
              Thêm thủ công hoặc gỡ chặn các dải IP Bot / Proxy ngay tại tầng API Gateway.
            </p>
          </div>
        </div>

        {/* Add IP Form */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={newIp}
            onChange={(e) => setNewIp(e.target.value)}
            placeholder="Nhập IP cần chặn (VD: 113.190.44.21)..."
            className="rounded-xl border border-line bg-elevated/70 px-3.5 py-2.5 font-mono text-xs text-fg outline-none focus:border-rose-500 sm:w-64"
          />
          <input
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
            placeholder="Lý do chặn..."
            className="flex-1 rounded-xl border border-line bg-elevated/70 px-3.5 py-2.5 text-xs text-fg outline-none focus:border-rose-500"
          />
          <button
            onClick={() => {
              banIpAddress(newIp, newReason);
              setNewIp("");
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-black text-white hover:bg-rose-600"
          >
            <Ban className="size-4" />
            Chặn IP 24h
          </button>
        </div>

        {/* Blacklist Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2.5 pr-4">Địa Chỉ IP</th>
                <th className="py-2.5 pr-4">Mạng / ASN</th>
                <th className="py-2.5 pr-4">Lý Do Chặn</th>
                <th className="py-2.5 pr-4">Thời Điểm</th>
                <th className="py-2.5 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {blacklistedIps.map((item) => (
                <tr key={item.ip}>
                  <td className="py-3 pr-4 font-mono font-bold text-rose-400">{item.ip}</td>
                  <td className="py-3 pr-4 text-muted">{item.asn}</td>
                  <td className="py-3 pr-4 text-fg">{item.reason}</td>
                  <td className="py-3 pr-4 font-mono text-muted">{item.blockedAt}</td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => unbanIpAddress(item.ip)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-elevated px-2.5 py-1 text-[11px] font-semibold text-muted hover:border-emerald-400 hover:text-emerald-400"
                    >
                      <Trash2 className="size-3" />
                      Gỡ chặn
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
