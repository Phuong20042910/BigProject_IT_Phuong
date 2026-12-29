"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Fingerprint,
  Gauge,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { cn, formatNumber } from "@/lib/utils";

export default function WaitingRoomPage() {
  const { events, telemetry, startHuntFlow } = useFlash();
  const [simulating, setSimulating] = useState(true);
  const [myPosition, setMyPosition] = useState(3420);
  const initialPos = 4500;
  const queueMoving = simulating && myPosition > 0;

  useEffect(() => {
    if (!queueMoving) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      setMyPosition((prev) => {
        if (prev <= 0) return 0;
        return Math.max(0, prev - Math.floor(210 + Math.random() * 160));
      });
    }, 800);
    return () => clearInterval(t);
  }, [queueMoving]);

  const progress = Math.min(100, Math.round(((initialPos - myPosition) / initialPos) * 100));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Hero Waiting Room Visualizer */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-400/35 on-dark bg-slate-900 p-6 sm:p-10 text-white shadow-2xl">
        <div className="pointer-events-none absolute -top-24 right-10 size-80 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 size-80 rounded-full bg-fuchsia-500/20 blur-3xl" />

        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
          {/* Left: Rocket Mascot Illustration */}
          <div className="lg:col-span-5 text-center">
            <div className="relative mx-auto inline-block">
              <img
                src="/images/waiting-room-mascot.jpg"
                alt="Virtual Waiting Room Mascot"
                className={cn("h-72 w-72 rounded-3xl object-cover shadow-2xl shadow-cyan-500/30 ring-2 ring-cyan-400/50 sm:h-80 sm:w-80", queueMoving && "animate-float")}
              />
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-1.5 font-mono text-xs font-black text-slate-950 shadow-xl">
                REDIS ZSET SCORE = {Date.now()}
              </div>
            </div>
          </div>

          {/* Right: Live Queue Track & Leaky Bucket Telemetry */}
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/20 px-3.5 py-1 text-xs font-extrabold text-accent ring-1 ring-cyan-400/40">
              <Users className="size-4" />
              PHÒNG CHỜ ẢO ĐIỀU TIẾT TẢI CAO (VIRTUAL WAITING ROOM · MỤC 5.2)
            </div>

            <h1 className="font-display text-3xl font-black leading-tight sm:text-4xl">
              {myPosition === 0
                ? "🎉 Đã Đến Lượt Của Bạn! Cổng Mua Vé Đã Mở!"
                : "Đang Xếp Hàng FIFO Chuẩn Mili-Giây — Bảo Vệ Hệ Thống Khỏi Sập"}
            </h1>

            <p className="text-sm text-purple-100/85 leading-relaxed">
              Khi lưu lượng vượt ngưỡng <strong>10.000 RPS</strong>, API Gateway tự động đưa khách
              mới vào <strong>Redis Sorted Set (ZSET)</strong>. Cơ chế{" "}
              <strong>Leaky Bucket</strong> mở van cho đúng{" "}
              <strong className="text-warning">500 người dùng/giây</strong> tiến vào trang khóa
              kho để PostgreSQL & cổng thanh toán luôn mượt mà.
            </p>

            {/* Queue Track Visual */}
            <div className="rounded-2xl border border-white/15 bg-black/35 p-5 backdrop-blur-xl space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="text-[11px] text-purple-200/70">Số thứ tự của bạn</div>
                  <div className="mt-1 font-display text-2xl font-black text-accent">
                    #{formatNumber(myPosition)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="text-[11px] text-purple-200/70">Tốc độ mở van</div>
                  <div className="mt-1 font-display text-2xl font-black text-warning">
                    {telemetry.leakyBucketRate}/s
                  </div>
                </div>
                <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="text-[11px] text-purple-200/70">Ước tính chờ</div>
                  <div className="mt-1 font-display text-2xl font-black text-success">
                    {Math.ceil(myPosition / 500)} giây
                  </div>
                </div>
              </div>

              {/* Animated Runner Progress Track */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-accent">Cổng Xếp Hàng ZSET</span>
                  <span className="text-warning">{progress}% hoàn thành</span>
                  <span className="text-success">Cổng Khóa Vé Redis</span>
                </div>
                <div className="relative h-5 w-full overflow-hidden rounded-full bg-white/10 p-0.5 ring-1 ring-white/20">
                  <div
                    className="stock-bar-hot h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(8, progress)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {myPosition === 0 ? (
                  <button
                    onClick={() =>
                      startHuntFlow({
                        itemType: "CONCERT_TICKET",
                        targetId: events[0].id,
                        zoneId: events[0].zones[0].id,
                        quantity: 1,
                      })
                    }
                    className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-3 text-sm font-black text-slate-950 shadow-lg"
                  >
                    <Ticket className="size-4" />
                    Vào Khóa Vé SVIP Anh Trai Say Hi Ngay!
                  </button>
                ) : (
                  <button
                    onClick={() => setSimulating((s) => !s)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25"
                  >
                    <Play className="size-3.5" />
                    {simulating ? "Tạm dừng mô phỏng hàng chờ" : "Tiếp tục dịch chuyển"}
                  </button>
                )}

                <button
                  onClick={() => {
                    setMyPosition(4500);
                    setSimulating(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white/85 hover:bg-white/10"
                >
                  <RotateCcw className="size-3.5" />
                  Đặt lại vị trí #4,500
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anti-Scalping Multi-Layer Defense Breakdown (Section 5.5) */}
      <div className="grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Fingerprint,
            badge: "LỚP 1 · FINGERPRINT & IP VELOCITY",
            title: "Nhận Diện Vân Tay Thiết Bị",
            desc: "Phân tích Canvas Fingerprint, WebGL Renderer & dải IP Datacenter (AWS/GCP/Proxy). Chặn ngay vào Blacklist 24h nếu vượt 10 req/giây.",
            stat: `${formatNumber(telemetry.blockedBotRequests)} request Bot đã chặn`,
            tone: "border-cyan-400/30 bg-cyan-500/10 text-accent",
          },
          {
            icon: Bot,
            badge: "LỚP 2 · BEHAVIORAL TIME-TO-CLICK",
            title: "Phát Hiện Script Click Tự Động",
            desc: "Người thật mất tối thiểu 1.5 – 3 giây để nhìn và bấm nút mua; các tool auto-click bắn API chỉ sau 10ms kể từ giây 00:00 sẽ bị đòi giải mCaptcha.",
            stat: "Ngưỡng an toàn: >= 1.500ms",
            tone: "border-fuchsia-400/30 bg-fuchsia-500/10 text-accent",
          },
          {
            icon: ShieldCheck,
            badge: "LỚP 3 · TURNSTILE / MCAPTCHA",
            title: "Xác Thực Không Làm Phiền Khách Thật",
            desc: "Chỉ kích hoạt thử thách giải đố khi điểm rủi ro hành vi cao, giúp 95% fan chân chính đi thẳng vào phòng chờ mượt mà.",
            stat: "Tỉ lệ nhận diện đúng: 99.8%",
            tone: "border-emerald-400/30 bg-emerald-500/10 text-success",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="festival-card rounded-3xl p-6 space-y-3">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold",
                  card.tone
                )}
              >
                <Icon className="size-3.5" />
                {card.badge}
              </span>
              <h3 className="font-display text-lg font-black text-fg">{card.title}</h3>
              <p className="text-xs leading-relaxed text-muted">{card.desc}</p>
              <div className="pt-2 font-mono text-xs font-bold text-warning">
                ⚡ {card.stat}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
