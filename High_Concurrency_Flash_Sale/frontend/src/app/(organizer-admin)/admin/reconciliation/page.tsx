"use client";

import { demoOnly } from "@/lib/backend-api";
import { notFound } from "next/navigation";

import {
  AlertTriangle,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  Scale,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatVND } from "@/lib/utils";

export default function ReconciliationPage() {
  if (!demoOnly) notFound();
  return <DemoPage />;
}

function DemoPage() {
  const { orphans, reconcileOrphanTransactions } = useFlash();

  const unresolvedCount = orphans.filter(
    (o) => o.reconcileStatus === "UNRESOLVED_ORPHAN"
  ).length;

  return (
    <div className="space-y-8">
      {/* Section 5.6 Formula & Status Banner */}
      <div className="rounded-3xl border border-line-strong on-dark bg-slate-900 p-6 sm:p-8 text-white shadow-2xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 font-mono text-xs font-bold text-accent">
              <Scale className="size-3.5" />
              MỤC 5.6 · END-OF-SALE 3-WAY RECONCILIATION
            </span>
            <h2 className="font-display text-2xl font-black sm:text-3xl">
              Đối Soát Tồn Kho & Dòng Tiền 3 Bên Tự Động (Auto-Refund 3 Phút)
            </h2>
            <p className="text-sm text-white/85">
              Rà soát chênh lệch giữa <strong>Tồn kho ban đầu</strong>,{" "}
              <strong>Đơn PAID trong PostgreSQL</strong> và{" "}
              <strong>Tồn kho còn dư trên Redis</strong> để phát hiện Giao dịch mồ côi (khách đã bị
              trừ tiền VNPay/MoMo nhưng rớt mạng Webhook IPN).
            </p>
          </div>

          <button
            onClick={reconcileOrphanTransactions}
            disabled={unresolvedCount === 0}
            className={cn(
              "inline-flex items-center gap-2 rounded-2xl px-6 py-4 font-display text-sm font-black transition shadow-xl",
              unresolvedCount > 0
                ? "bg-primary text-white"
                : "bg-emerald-500/25 text-success ring-1 ring-emerald-400/40"
            )}
          >
            {unresolvedCount > 0 ? (
              <>
                <SearchCheck className="size-5" />
                Chạy Đối Soát Query DR & Auto-Refund ({unresolvedCount} đơn lệch)
              </>
            ) : (
              <>
                <CheckCircle2 className="size-5" />
                Đã Khớp 100% Số Liệu (Δ Stock = 0)
              </>
            )}
          </button>
        </div>

        {/* Reconciliation Formula Box */}
        <div className="grid gap-4 rounded-2xl border border-white/15 bg-black/35 p-4 sm:grid-cols-4 font-mono text-xs">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-white/65">Tồn kho ban đầu</div>
            <div className="mt-1 text-lg font-black text-white">10.000 suất</div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-white/65">Σ Đơn PAID + Giữ chỗ</div>
            <div className="mt-1 text-lg font-black text-success">
              {unresolvedCount > 0 ? "8.417 suất" : "8.418 suất"}
            </div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-white/65">Tồn kho dư trên Redis</div>
            <div className="mt-1 text-lg font-black text-accent">1.582 suất</div>
          </div>
          <div
            className={cn(
              "rounded-xl p-3 ring-1",
              unresolvedCount > 0
                ? "bg-rose-500/20 ring-rose-400/50 text-danger"
                : "bg-emerald-500/20 ring-emerald-400/50 text-success"
            )}
          >
            <div>Chênh lệch Δ Stock</div>
            <div className="mt-1 text-lg font-black">
              {unresolvedCount > 0 ? `Δ = +1 (${unresolvedCount} Orphan TX)` : "Δ = 0 (CÂN BẰNG)"}
            </div>
          </div>
        </div>
      </div>

      {/* Orphan Transactions List */}
      <div className="space-y-4">
        <h3 className="font-display text-xl font-black text-fg">
          Danh Sách Giao Dịch Mồ Côi Phát Hiện Qua Cổng Thanh Toán ({orphans.length})
        </h3>

        <div className="space-y-4">
          {orphans.map((orp) => {
            const unresolved = orp.reconcileStatus === "UNRESOLVED_ORPHAN";
            const refunded = orp.reconcileStatus === "AUTO_REFUNDED_3M";

            return (
              <div
                key={orp.id}
                className="festival-card rounded-3xl p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-elevated px-2.5 py-1 font-mono text-xs font-bold text-fg">
                      {orp.gateway}: {orp.gatewayRef}
                    </span>
                    <span className="font-mono text-xs text-muted">{orp.orderId}</span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold",
                        unresolved
                          ? "bg-amber-500/20 text-warning ring-1 ring-amber-400/40"
                          : refunded
                          ? "bg-cyan-500/20 text-accent ring-1 ring-cyan-400/40"
                          : "bg-emerald-500/20 text-success ring-1 ring-emerald-400/40"
                      )}
                    >
                      {unresolved ? (
                        <>
                          <AlertTriangle className="size-3.5" />
                          CHỜ ĐỐI SOÁT QUERY DR
                        </>
                      ) : refunded ? (
                        <>
                          <RefreshCw className="size-3.5" />
                          ĐÃ AUTO-REFUND TRONG 3 PHÚT
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="size-3.5" />
                          ĐÃ CẤP VÉ BÙ THÀNH CÔNG
                        </>
                      )}
                    </span>
                  </div>

                  <div className="font-display text-xl font-black text-offer">
                    {formatVND(orp.amount)}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-xs">
                  <div>
                    <div className="font-bold text-sm text-fg">{orp.itemTitle}</div>
                    <div className="mt-0.5 text-muted">
                      Khách hàng: <strong>{orp.userId}</strong> ({orp.userEmail})
                    </div>
                  </div>
                  <div className="sm:text-right text-muted">
                    <div>Thời điểm trừ tiền cổng {orp.gateway}:</div>
                    <div className="font-mono font-semibold text-warning">
                      {orp.paidAtGatewayTime}
                    </div>
                  </div>
                </div>

                {orp.resolutionNote && (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs text-success">
                    <MailCheck className="size-4 shrink-0 text-success" />
                    <span>{orp.resolutionNote}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
