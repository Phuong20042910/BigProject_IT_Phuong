"use client";

import { useCallback, useEffect, useState } from "react";
import { qaAvailable } from "@/lib/environment";
import type { SystemTelemetry } from "@/lib/types";
import type { ToastNotice } from "./flash-context-types";

export function useFlashTelemetry(shouldAnimateTelemetry: boolean, pushToast: (toast: Omit<ToastNotice, "id">) => void) {
  const [telemetry, setTelemetry] = useState<SystemTelemetry>({
    currentRps: 7420,
    p99LatencyMs: 4.3,
    redisLuaAvgMs: 1.9,
    rabbitMqDepth: 640,
    workerBatchRate: 450,
    cpuPercent: 54,
    dbPoolPercent: 42,
    dbLatencyMs: 18,
    oversoldCount: 0,
    blockedBotRequests: 14820,
    waitingRoomCount: 1850,
    leakyBucketRate: 500,
    featureDegradationActive: false,
    circuitBreakerState: "CLOSED",
    trafficMode: "NORMAL",
  });

  // Live background telemetry jitter
  useEffect(() => {
    if (!shouldAnimateTelemetry) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setTelemetry((prev) => {
        const baseRps =
          prev.trafficMode === "NORMAL"
            ? 7400
            : prev.trafficMode === "PEAK_FLASH_OPEN"
            ? 12800
            : 16400;
        const jitter = Math.floor((Math.random() - 0.48) * 620);
        const rps = Math.max(1200, baseRps + jitter);

        const cpu =
          prev.trafficMode === "NORMAL"
            ? Math.min(75, Math.max(42, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 5)))
            : prev.trafficMode === "PEAK_FLASH_OPEN"
            ? Math.min(89, Math.max(76, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 4)))
            : Math.min(98, Math.max(91, prev.cpuPercent + Math.floor((Math.random() - 0.5) * 3)));

        const p99 =
          prev.circuitBreakerState === "OPEN"
            ? 540
            : prev.trafficMode === "NORMAL"
            ? Number((3.8 + Math.random() * 2.1).toFixed(1))
            : Number((8.4 + Math.random() * 5.2).toFixed(1));

        return {
          ...prev,
          currentRps: rps,
          cpuPercent: cpu,
          p99LatencyMs: p99,
          rabbitMqDepth: Math.max(
            120,
            prev.rabbitMqDepth + Math.floor((Math.random() - 0.48) * 140)
          ),
          blockedBotRequests: prev.blockedBotRequests + Math.floor(Math.random() * 19),
          waitingRoomCount:
            prev.trafficMode === "NORMAL"
              ? Math.max(250, prev.waitingRoomCount + Math.floor((Math.random() - 0.5) * 90))
              : Math.max(4800, prev.waitingRoomCount + Math.floor((Math.random() - 0.45) * 350)),
        };
      });
    }, 1600);
    return () => clearInterval(interval);
  }, [shouldAnimateTelemetry]);

  const setTrafficMode = useCallback(
    (mode: SystemTelemetry["trafficMode"]) => {
      if (!qaAvailable) return;
      setTelemetry((prev) => ({
        ...prev,
        trafficMode: mode,
        featureDegradationActive: mode === "EXTREME_OVERLOAD" ? true : prev.featureDegradationActive,
        cpuPercent: mode === "EXTREME_OVERLOAD" ? 93 : mode === "PEAK_FLASH_OPEN" ? 82 : 52,
        dbPoolPercent: mode === "EXTREME_OVERLOAD" ? 88 : mode === "PEAK_FLASH_OPEN" ? 71 : 42,
      }));
      if (mode === "EXTREME_OVERLOAD") {
        pushToast({
          title: "⚡ Tự động kích hoạt Hạ tải chủ động (Graceful Degradation)",
          description:
            "CPU >= 90%: Tạm ẩn Gợi ý sản phẩm & Bình luận để dành 100% tài nguyên cho Checkout & Redis Lua!",
          tone: "warning",
        });
      } else if (mode === "PEAK_FLASH_OPEN") {
        pushToast({
          title: "🔥 Mô phỏng Giờ Vàng Mở Bán (> 12.000 RPS)",
          description:
            "Phòng chờ ảo Virtual Waiting Room (Redis ZSET FIFO) đang điều tiết 500 user/giây.",
          tone: "info",
        });
      }
    },
    [pushToast]
  );

  const toggleFeatureDegradation = useCallback(
    (force?: boolean) => {
      if (!qaAvailable) return;
      setTelemetry((prev) => {
        const nextVal = force !== undefined ? force : !prev.featureDegradationActive;
        pushToast({
          title: nextVal
            ? "🛡️ Đã bật Cắt tỉa tính năng phụ (Feature Degradation)"
            : "✅ Đã khôi phục toàn bộ tính năng phụ",
          description: nextVal
            ? "Đã tắt Reviews, Recommendations & Push Notifications để ưu tiên luồng Thanh toán."
            : "Reviews & Gợi ý cá nhân hóa đã hoạt động trở lại trên Storefront.",
          tone: nextVal ? "warning" : "success",
        });
        return { ...prev, featureDegradationActive: nextVal };
      });
    },
    [pushToast]
  );

  const setCircuitBreakerState = useCallback(
    (state: SystemTelemetry["circuitBreakerState"]) => {
      if (!qaAvailable) return;
      setTelemetry((prev) => ({
        ...prev,
        circuitBreakerState: state,
        dbLatencyMs: state === "OPEN" ? 620 : state === "HALF_OPEN" ? 240 : 18,
      }));
      pushToast({
        title:
          state === "OPEN"
            ? "🚨 Cầu chì Database chuyển sang OPEN!"
            : state === "HALF_OPEN"
            ? "⚠️ Cầu chì Database chuyển sang HALF-OPEN"
            : "🟢 Cầu chì Database CLOSED (Bình thường)",
        description:
          state === "OPEN"
            ? "Độ trễ PostgreSQL > 500ms: API Gateway tạm ngắt nhận đơn mới trong 30s để bảo vệ DB."
            : "Hệ thống tiếp nhận và xử lý đơn hàng bình thường.",
        tone: state === "OPEN" ? "danger" : state === "HALF_OPEN" ? "warning" : "success",
      });
    },
    [pushToast]
  );

  return { telemetry, setTelemetry, setTrafficMode, toggleFeatureDegradation, setCircuitBreakerState };
}
