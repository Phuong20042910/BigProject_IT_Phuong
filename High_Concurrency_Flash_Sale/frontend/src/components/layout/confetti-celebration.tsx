"use client";

import { useEffect, useState } from "react";
import { useFlash } from "@/context/flash-context";

const COLORS = [
  "#ff2e55",
  "#ff8a00",
  "#ffb800",
  "#10b981",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
}

export function ConfettiCelebration() {
  const { confettiBurstKey } = useFlash();
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (confettiBurstKey === 0) return;

    const generated: Piece[] = Array.from({ length: 42 }, (_, idx) => ({
      id: idx,
      left: Math.round(Math.random() * 98),
      delay: Number((Math.random() * 0.45).toFixed(2)),
      duration: Number((1.4 + Math.random() * 1.1).toFixed(2)),
      color: COLORS[idx % COLORS.length],
      size: 7 + (idx % 6),
    }));

    setPieces(generated);
    const cleanup = setTimeout(() => setPieces([]), 2800);
    return () => clearTimeout(cleanup);
  }, [confettiBurstKey]);

  if (pieces.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={`${confettiBurstKey}-${p.id}`}
          style={{
            left: `${p.left}%`,
            top: "-16px",
            width: `${p.size}px`,
            height: `${p.size * 1.6}px`,
            backgroundColor: p.color,
            animation: `confetti-fall ${p.duration}s cubic-bezier(0.22, 1, 0.36, 1) ${p.delay}s forwards`,
          }}
          className="absolute rounded-sm shadow-sm"
        />
      ))}
    </div>
  );
}
