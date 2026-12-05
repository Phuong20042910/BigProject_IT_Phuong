"use client";

import { TicketZone } from "@/lib/types";
import { cn, formatVND } from "@/lib/utils";

interface InteractiveStadiumMapProps {
  zones: TicketZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
}

export function InteractiveStadiumMap({
  zones,
  selectedZoneId,
  onSelectZone,
}: InteractiveStadiumMapProps) {
  const findByRegion = (region: TicketZone["mapRegion"]) =>
    zones.find((z) => z.mapRegion === region);

  const svip = findByRegion("SVIP_PIT");
  const vipL = findByRegion("VIP_LEFT");
  const vipR = findByRegion("VIP_RIGHT");
  const fanzone = findByRegion("FANZONE");
  const cat1 = findByRegion("CAT1_ARC");
  const cat2 = findByRegion("CAT2_OUTER");

  const getZoneOpacity = (zone?: TicketZone) => {
    if (!zone) return 0.15;
    if (zone.redisStock <= 0) return 0.25;
    return selectedZoneId === zone.id ? 0.95 : 0.68;
  };

  const renderZoneLabel = (zone: TicketZone | undefined, x: number, y: number) => {
    if (!zone) return null;
    const soldOut = zone.redisStock <= 0;
    const isSelected = selectedZoneId === zone.id;
    return (
      <g
        onClick={() => onSelectZone(zone.id)}
        className="cursor-pointer select-none"
      >
        <text
          x={x}
          y={y - 6}
          textAnchor="middle"
          fill="#ffffff"
          fontSize={isSelected ? "13" : "11.5"}
          fontWeight="800"
          style={{ textShadow: "0 2px 6px rgba(0,0,0,0.85)" }}
        >
          {zone.code}
        </text>
        <text
          x={x}
          y={y + 10}
          textAnchor="middle"
          fill={soldOut ? "#fda4af" : "#fef08a"}
          fontSize="10"
          fontFamily="monospace"
          fontWeight="700"
        >
          {soldOut ? "HẾT VÉ (0)" : `Còn ${zone.redisStock} vé`}
        </text>
      </g>
    );
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-gradient-to-b from-[#140a2e] via-[#100826] to-[#090516] p-4 sm:p-6 shadow-2xl">
      {/* Ambient Stage Laser Beams */}
      <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-gradient-to-b from-fuchsia-500/35 via-rose-500/20 to-transparent blur-3xl" />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-bold text-white">
            SƠ ĐỒ SÂN VẬN ĐỘNG 360° TƯƠNG TÁC TRỰC TIẾP (LIVE REDIS STOCK)
          </span>
        </div>
        <span className="font-mono text-[11px] text-purple-200/80">
          Bấm vào từng phân khu trên sân để chọn hạng vé
        </span>
      </div>

      <svg
        viewBox="0 0 680 430"
        className="mx-auto w-full max-w-2xl drop-shadow-[0_12px_30px_rgba(236,72,153,0.2)]"
      >
        <defs>
          <linearGradient id="stageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff2e55" />
            <stop offset="50%" stopColor="#ffb800" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
          <pattern
            id="soldOutHatch"
            width="8"
            height="8"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="8" stroke="#f43f5e" strokeWidth="2" opacity="0.45" />
          </pattern>
        </defs>

        {/* Outer Stadium Bowl Ring */}
        <ellipse
          cx="340"
          cy="225"
          rx="320"
          ry="190"
          fill="none"
          stroke="rgba(167,139,250,0.22)"
          strokeWidth="2"
          strokeDasharray="6 6"
        />

        {/* MAIN STAGE + T-SHAPED EXTENDED CATWALK */}
        <g>
          <path
            d="M 195 36 L 485 36 L 465 86 L 366 86 L 366 155 L 314 155 L 314 86 L 215 86 Z"
            fill="url(#stageGrad)"
            stroke="#ffffff"
            strokeWidth="2"
          />
          <text
            x="340"
            y="66"
            textAnchor="middle"
            fill="#0b061a"
            fontSize="14"
            fontWeight="900"
            letterSpacing="2"
          >
            ★ MAIN STAGE 360° ★
          </text>
          <text
            x="340"
            y="128"
            textAnchor="middle"
            fill="#0b061a"
            fontSize="9.5"
            fontWeight="900"
          >
            CATWALK
          </text>
        </g>

        {/* SVIP SOUNDCHECK PIT (Surrounding Catwalk) */}
        {svip && (
          <g onClick={() => onSelectZone(svip.id)} className="cursor-pointer transition-all">
            <path
              d="M 220 98 L 304 98 L 304 166 L 376 166 L 376 98 L 460 98 L 445 198 L 235 198 Z"
              fill={svip.redisStock <= 0 ? "url(#soldOutHatch)" : svip.color}
              fillOpacity={getZoneOpacity(svip)}
              stroke={selectedZoneId === svip.id ? "#ffffff" : svip.color}
              strokeWidth={selectedZoneId === svip.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(svip, 340, 184)}
          </g>
        )}

        {/* VIP LEFT WING */}
        {vipL && (
          <g onClick={() => onSelectZone(vipL.id)} className="cursor-pointer transition-all">
            <path
              d="M 118 106 L 208 98 L 224 198 L 136 225 Z"
              fill={vipL.redisStock <= 0 ? "url(#soldOutHatch)" : vipL.color}
              fillOpacity={getZoneOpacity(vipL)}
              stroke={selectedZoneId === vipL.id ? "#ffffff" : vipL.color}
              strokeWidth={selectedZoneId === vipL.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(vipL, 172, 160)}
          </g>
        )}

        {/* VIP RIGHT WING */}
        {vipR && (
          <g onClick={() => onSelectZone(vipR.id)} className="cursor-pointer transition-all">
            <path
              d="M 472 98 L 562 106 L 544 225 L 456 198 Z"
              fill={vipR.redisStock <= 0 ? "url(#soldOutHatch)" : vipR.color}
              fillOpacity={getZoneOpacity(vipR)}
              stroke={selectedZoneId === vipR.id ? "#ffffff" : vipR.color}
              strokeWidth={selectedZoneId === vipR.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(vipR, 508, 160)}
          </g>
        )}

        {/* STANDING FANZONE CENTER */}
        {fanzone && (
          <g onClick={() => onSelectZone(fanzone.id)} className="cursor-pointer transition-all">
            <path
              d="M 150 236 L 235 210 L 445 210 L 530 236 L 495 298 L 185 298 Z"
              fill={fanzone.redisStock <= 0 ? "url(#soldOutHatch)" : fanzone.color}
              fillOpacity={getZoneOpacity(fanzone)}
              stroke={selectedZoneId === fanzone.id ? "#ffffff" : fanzone.color}
              strokeWidth={selectedZoneId === fanzone.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(fanzone, 340, 256)}
          </g>
        )}

        {/* CAT 1 CURVED GRANDSTAND */}
        {cat1 && (
          <g onClick={() => onSelectZone(cat1.id)} className="cursor-pointer transition-all">
            <path
              d="M 88 250 Q 340 345 592 250 L 562 325 Q 340 402 118 325 Z"
              fill={cat1.redisStock <= 0 ? "url(#soldOutHatch)" : cat1.color}
              fillOpacity={getZoneOpacity(cat1)}
              stroke={selectedZoneId === cat1.id ? "#ffffff" : cat1.color}
              strokeWidth={selectedZoneId === cat1.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(cat1, 340, 336)}
          </g>
        )}

        {/* CAT 2 OUTER PANORAMA BOWL */}
        {cat2 && (
          <g onClick={() => onSelectZone(cat2.id)} className="cursor-pointer transition-all">
            <path
              d="M 56 322 Q 340 425 624 322 L 598 372 Q 340 455 82 372 Z"
              fill={cat2.redisStock <= 0 ? "url(#soldOutHatch)" : cat2.color}
              fillOpacity={getZoneOpacity(cat2)}
              stroke={selectedZoneId === cat2.id ? "#ffffff" : cat2.color}
              strokeWidth={selectedZoneId === cat2.id ? 3.5 : 1.5}
            />
            {renderZoneLabel(cat2, 340, 392)}
          </g>
        )}
      </svg>

      {/* Zone Quick Legend Pills */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {zones.map((z) => {
          const active = selectedZoneId === z.id;
          const soldOut = z.redisStock <= 0;
          return (
            <button
              key={z.id}
              onClick={() => onSelectZone(z.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition",
                active
                  ? "border-white bg-white/15 text-white scale-105 shadow-lg"
                  : "border-white/15 bg-white/5 text-purple-200 hover:bg-white/10",
                soldOut && "opacity-60"
              )}
            >
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: z.color }}
              />
              <span>{z.code}</span>
              <span className="font-mono text-[11px] text-amber-300">
                {formatVND(z.price)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
