"use client";

import { Check, Lock, Minus } from "lucide-react";
import { TicketZone } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SeatPickerMatrixProps {
  zone: TicketZone;
  maxPick: number;
  selectedSeats: string[];
  onToggleSeat: (seatLabel: string) => void;
}

const ROWS = ["A", "B", "C", "D", "E"];
const COLS = Array.from({ length: 10 }, (_, i) => i + 1);

export function SeatPickerMatrix({
  zone,
  maxPick,
  selectedSeats,
  onToggleSeat,
}: SeatPickerMatrixProps) {
  const soldOutAll = zone.redisStock <= 0;

  // Deterministic pseudo-status per zone + row + col so map feels lively & consistent
  const getSeatState = (rIdx: number, col: number): "SOLD" | "TTL_HOLD" | "AVAILABLE" => {
    if (soldOutAll) return "SOLD";
    const hash = (zone.id.charCodeAt(zone.id.length - 1) * 13 + rIdx * 17 + col * 7) % 19;
    if (hash < 5) return "SOLD";
    if (hash === 6 || hash === 12) return "TTL_HOLD";
    return "AVAILABLE";
  };

  return (
    <div className="rounded-3xl border border-line-strong bg-[#110829] p-5 text-white shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] font-bold text-cyan-300">
            REALTIME REDIS SEAT BITMAP · {zone.code}
          </span>
          <h3 className="font-display text-base font-black">
            Chọn Ghế Ngồi Cụ Thể Trong Khu Vực {zone.name}
          </h3>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
          Đã chọn: {selectedSeats.length}/{maxPick} ghế
        </span>
      </div>

      {/* Curved Stage Direction Indicator */}
      <div className="mx-auto max-w-md">
        <div className="h-3 w-full rounded-t-full bg-gradient-to-r from-[#ff2e55] via-[#ffb800] to-[#8b5cf6] opacity-90 shadow-[0_6px_20px_rgba(255,46,85,0.45)]" />
        <div className="mt-1 text-center font-mono text-[10px] tracking-[0.28em] text-purple-200/80">
          ▲ HƯỚNG NHÌN TRỰC DIỆN SÂN KHẤU CHÍNH ▲
        </div>
      </div>

      {/* Seat Rows */}
      <div className="overflow-x-auto py-2">
        <div className="mx-auto min-w-[440px] max-w-lg space-y-2">
          {ROWS.map((row, rIdx) => (
            <div key={row} className="flex items-center justify-center gap-2">
              <span className="w-6 font-mono text-xs font-black text-purple-300">
                {row}
              </span>
              <div className="flex items-center gap-1.5">
                {COLS.map((col) => {
                  const numStr = String(col).padStart(2, "0");
                  const seatLabel = `${zone.code} · Hàng ${row}-${numStr}`;
                  const isPicked = selectedSeats.includes(seatLabel);
                  const state = getSeatState(rIdx, col);
                  let seatDescription = seatLabel;
                  if (!isPicked && state === "SOLD") {
                    seatDescription = `${seatLabel} (Đã bán)`;
                  }
                  if (!isPicked && state === "TTL_HOLD") {
                    seatDescription = `${seatLabel} (Đang có người giữ chỗ 10p)`;
                  }

                  return (
                    <button
                      key={seatLabel}
                      type="button"
                      disabled={state !== "AVAILABLE" && !isPicked}
                      aria-pressed={state === "AVAILABLE" || isPicked ? isPicked : undefined}
                      aria-label={seatDescription}
                      onClick={() => onToggleSeat(seatLabel)}
                      title={seatDescription}
                      className={cn(
                        "relative flex size-8 items-center justify-center rounded-t-xl rounded-b-md font-mono text-[10px] font-bold transition-all",
                        col === 5 && "mr-3",
                        isPicked
                          ? "scale-110 bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/40 ring-2 ring-white"
                          : state === "SOLD"
                          ? "cursor-not-allowed bg-rose-950/60 text-rose-200 ring-1 ring-rose-500/30"
                          : state === "TTL_HOLD"
                          ? "cursor-not-allowed bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/40 animate-pulse"
                          : "bg-white/12 text-white hover:scale-105 hover:bg-fuchsia-500/45 ring-1 ring-white/20"
                      )}
                    >
                      {isPicked ? (
                        <Check aria-hidden="true" className="size-3.5" />
                      ) : state === "SOLD" ? (
                        <Minus aria-hidden="true" className="size-3.5" />
                      ) : state === "TTL_HOLD" ? (
                        <Lock aria-hidden="true" className="size-3" />
                      ) : (
                        numStr
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="w-6 text-right font-mono text-xs font-black text-purple-300">
                {row}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 border-t border-white/10 pt-3 text-[11px] text-purple-100/85">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-white/15 ring-1 ring-white/30" />
          Ghế trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check aria-hidden="true" className="size-3 rounded-sm bg-emerald-400 text-slate-950" />
          Đang chọn
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock aria-hidden="true" className="size-3 rounded-sm bg-amber-500/25 text-amber-300" />
          Khách khác đang giữ 10p (TTL)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Minus aria-hidden="true" className="size-3 rounded-sm bg-rose-950/80 text-rose-200" />
          Đã bán
        </span>
      </div>
    </div>
  );
}
