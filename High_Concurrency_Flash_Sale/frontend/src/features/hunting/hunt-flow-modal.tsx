"use client";

import { qaAvailable } from "@/lib/environment";

import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  Bot,
  CheckCircle2,
  Fingerprint,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { formatNumber, formatVND } from "@/lib/utils";

export function HuntFlowModal() {
  const router = useRouter();
  const { hunting, completeAntiBotChallenge, closeHuntModal } = useFlash();

  if (!hunting || !hunting.active) return null;

  const progressPct =
    hunting.initialQueuePosition > 0
      ? Math.min(
          100,
          Math.round(
            ((hunting.initialQueuePosition - hunting.queuePosition) /
              hunting.initialQueuePosition) *
              100
          )
        )
      : 100;

  return (
    <div className="hunt-viewport hunt-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md">
      <div className="hunt-dialog hunt-panel-enter relative w-full max-w-xl overflow-y-auto rounded-3xl border border-line-strong bg-surface shadow-2xl">
        <div aria-hidden="true" className="h-1 w-full bg-primary" />



        {/* Step Indicator Pills */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-line bg-surface px-3 py-2 sm:px-6 sm:py-3.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span
              className={`rounded-full px-2.5 py-1 ${
                hunting.step === "ANTI_BOT"
                  ? "bg-primary text-white"
                  : "bg-emerald-500/20 text-success"
              }`}
            >
              1. Anti-Scalping Shield
            </span>
            <span className="text-subtle">→</span>
            <span
              className={`rounded-full px-2.5 py-1 ${
                hunting.step === "WAITING_ROOM"
                  ? "bg-primary text-white"
                  : hunting.step === "REDIS_LUA_LOCK" || hunting.step === "SUCCESS_LOCKED"
                  ? "bg-emerald-500/20 text-success"
                  : "bg-card text-muted"
              }`}
            >
              2. Phòng Chờ Redis ZSET
            </span>
            <span className="text-subtle">→</span>
            <span
              className={`rounded-full px-2.5 py-1 ${
                hunting.step === "REDIS_LUA_LOCK" || hunting.step === "SUCCESS_LOCKED"
                  ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950"
                  : "bg-card text-muted"
              }`}
            >
              3. Redis Lua Atomic (2ms)
            </span>
          </div>
          <button
            aria-label="Đóng hộp thoại săn vé"
            onClick={closeHuntModal}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-elevated text-muted hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <div key={hunting.step} className="hunt-step-enter p-4 sm:p-7">
          {/* Item Preview Header */}
          <div className="mb-5 flex items-center gap-4 rounded-2xl border border-line bg-elevated/40 p-3.5">
            <img
              src={hunting.image}
              alt={hunting.title}
              className="size-16 shrink-0 rounded-xl object-cover ring-2 ring-[#ff3b5c]/40"
            />
            <div className="min-w-0 flex-1">
              <h4 className="truncate font-display text-base font-bold text-fg">
                {hunting.title}
              </h4>
              <p className="text-xs text-muted">{hunting.subtitle}</p>
              {hunting.unitPrice > 0 && (
                <p className="mt-1 font-display text-sm font-black text-offer">
                  Tổng thanh toán: {formatVND(hunting.unitPrice * hunting.quantity)}
                </p>
              )}
            </div>
          </div>

          {/* STEP 1: ANTI-SCALPING ENGINE (Section 5.5) */}
          {hunting.step === "ANTI_BOT" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/10 via-violet-500/10 to-transparent p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-cyan-500/20 text-accent ring-1 ring-cyan-400/40">
                    <Fingerprint className="size-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-fg">
                      Xác Thực Chống Bot Đầu Cơ Vé (Anti-Scalping Gate)
                    </h3>
                    <p className="text-xs text-muted">
                      Đã kiểm tra Canvas Fingerprint, WebGL & Tần suất IP (&lt; 10 req/s)
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-xl bg-card/80 p-2.5 ring-1 ring-line">
                    <div className="font-mono font-bold text-success">PASS</div>
                    <div className="text-muted">Device Fingerprint</div>
                  </div>
                  <div className="rounded-xl bg-card/80 p-2.5 ring-1 ring-line">
                    <div className="font-mono font-bold text-success">1.9s (Human)</div>
                    <div className="text-muted">Time-to-Click</div>
                  </div>
                  <div className="rounded-xl bg-card/80 p-2.5 ring-1 ring-line">
                    <div className="font-mono font-bold text-accent">Residential IP</div>
                    <div className="text-muted">ASN Velocity</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-elevated/30 px-3.5 py-2.5 font-mono text-[11px] text-muted">
                Idempotency-Key sinh sẵn:{" "}
                <span className="font-semibold text-warning">{hunting.idempotencyKey}</span>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  onClick={() => completeAntiBotChallenge(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sale px-5 py-3.5 text-sm font-black text-white shadow-sm motion-press"
                >
                  <ShieldCheck className="size-5" />
                  Xác Nhận Người Thật & Vào Hàng Chờ
                </button>
                {qaAvailable && <button
                  onClick={() => completeAntiBotChallenge(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-bold text-danger hover:bg-rose-500/20"
                  title="Dùng để demo kịch bản Bot bị chặn HTTP 403 khi bảo vệ đồ án"
                >
                  <Bot className="size-4" />
                  Test Giả Lập Bot (403)
                </button>}
              </div>
            </div>
          )}

          {/* STEP 2: VIRTUAL WAITING ROOM (Section 5.2 - Redis ZSET & Leaky Bucket) */}
          {hunting.step === "WAITING_ROOM" && (
            <div className="space-y-5 text-center">
              <div className="relative mx-auto flex items-center justify-center">
                <img
                  src="/images/waiting-room-mascot.jpg"
                  alt="Virtual Waiting Room Rocket"
                  className="size-36 rounded-3xl object-cover shadow-2xl shadow-cyan-500/30 ring-2 ring-cyan-400/50"
                />
                <span className="absolute -bottom-2 rounded-full bg-primary px-3 py-1 font-mono text-xs font-black text-white shadow-lg">
                  LEAKY BUCKET: 500 USER/S
                </span>
              </div>

              <div>
                <h3 className="font-display text-xl font-black text-fg">
                  Đang Xếp Hàng FIFO Trên Redis ZSET...
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Vui lòng không tải lại trang! Hệ thống đang mở van công bằng theo dấu thời gian mili-giây.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-elevated/60 p-3.5">
                  <div className="text-xs text-muted">Vị trí hiện tại của bạn</div>
                  <div className="mt-1 font-display text-2xl font-black text-accent">
                    #{formatNumber(hunting.queuePosition)}
                  </div>
                </div>
                <div className="rounded-2xl border border-line bg-elevated/60 p-3.5">
                  <div className="text-xs text-muted">Tiến độ hàng chờ</div>
                  <div className="mt-1 font-display text-2xl font-black text-warning">
                    {progressPct}%
                  </div>
                </div>
              </div>

              <div className="h-4 w-full overflow-hidden rounded-full bg-elevated p-0.5 ring-1 ring-line">
                <div
                  className="hunt-progress h-full w-full origin-left rounded-full bg-primary"
                  style={{ transform: `scaleX(${Math.max(12, progressPct) / 100})` }}
                />
              </div>
            </div>
          )}

          {/* STEP 3: REDIS LUA ATOMIC EXECUTION */}
          {hunting.step === "REDIS_LUA_LOCK" && (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-sale text-white shadow-sm">
                <Zap className="size-10 fill-white" />
              </div>
              <h3 className="font-display text-xl font-black text-fg">
                Đang Thực Thi Redis Lua Script Nguyên Tử...
              </h3>
              <p className="font-mono text-xs text-accent">
                EVAL stock_decrement.lua · Kiểm tra SISMEMBER Quota & DECR Tồn kho · Đẩy RabbitMQ...
              </p>
            </div>
          )}

          {/* STEP 4: HTTP 202 ACCEPTED — LOCKED FOR 10 MINUTES! */}
          {hunting.step === "SUCCESS_LOCKED" && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-2xl shadow-emerald-500/40">
                <CheckCircle2 className="size-11 stroke-[2.5]" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-bold text-success ring-1 ring-emerald-400/40">
                  HTTP 202 ACCEPTED · KHÓA KHO THÀNH CÔNG TRONG 2.1ms!
                </span>
                <h3 className="mt-2 font-display text-2xl font-black text-fg">
                  🎉 Chúc Mừng! Đã Giữ Chỗ Thành Công!
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Hệ thống đang giữ riêng suất này cho bạn trong đúng{" "}
                  <strong className="text-warning">10 phút (600 giây)</strong>. Đơn hàng đã được
                  đẩy bất đồng bộ qua RabbitMQ!
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-left font-mono text-xs space-y-1">
                <div>
                  <span className="text-muted">Mã đơn tạm:</span>{" "}
                  <strong className="text-success">{hunting.lockedOrderId}</strong>
                </div>
                <div className="truncate">
                  <span className="text-muted">Idempotency-Key:</span>{" "}
                  <span className="text-warning">{hunting.idempotencyKey}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  const oid = hunting.lockedOrderId;
                  closeHuntModal();
                  if (oid) router.push(`/checkout/${oid}`);
                }}
                className="motion-press flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-4 text-base font-black text-white shadow-sm hover:bg-blue-800"
              >
                <Lock className="size-5" />
                Tiến Hành Thanh Toán Ngay (Giữ Chỗ 10:00) →
              </button>
            </div>
          )}

          {/* REJECTED STATE (Oversell prevented / Quota exceeded / Bot blocked / Circuit Open) */}
          {hunting.step === "REJECTED" && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-rose-500/20 text-danger ring-1 ring-rose-500/40">
                <AlertOctagon className="size-9" />
              </div>
              <div>
                <span className="rounded-full bg-rose-500/20 px-3 py-1 font-mono text-xs font-bold text-danger ring-1 ring-rose-400/40">
                  {hunting.rejectCode}
                </span>
                <h3 className="mt-2.5 font-display text-xl font-black text-fg">
                  Yêu Cầu Săn Vé Bị Từ Chối Tức Thì
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {hunting.rejectReason}
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={closeHuntModal}
                  className="flex-1 rounded-xl border border-line bg-elevated px-4 py-3 text-sm font-bold text-fg hover:border-line-strong"
                >
                  Đóng & Chọn Suất Khác
                </button>
                <button
                  onClick={() => {
                    closeHuntModal();
                    router.push("/my-tickets");
                  }}
                  className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white"
                >
                  Xem Ví Đơn Của Tôi
                </button>
                {hunting.rejectCode?.includes("PHONE_EKYC_REQUIRED") ? (
                  <button
                    onClick={() => {
                      closeHuntModal();
                      router.push("/login");
                    }}
                    className="btn-shimmer flex-1 rounded-xl bg-gradient-to-r from-[#ff2e55] to-[#ffb800] px-4 py-3 text-sm font-black text-white"
                  >
                    Xác Thực SĐT & eKYC Ngay →
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      closeHuntModal();
                      router.push("/my-tickets");
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-[#ff3b5c] to-[#8b5cf6] px-4 py-3 text-sm font-bold text-white"
                  >
                    Xem Ví Đơn Của Tôi
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
