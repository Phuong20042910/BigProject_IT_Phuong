"use client";

import { useMockRecord } from "./contest-session";

export type MockEventType = "TAB_SWITCH" | "WINDOW_BLUR" | "FULLSCREEN_EXIT" | "LARGE_PASTE";
export type MockEvent = { id: string; name: string; type: MockEventType; at: number; size?: number };
export type MockAction = { id: string; name: string; type: "WARN" | "WATCH" | "DISQUALIFY"; reason: string; at: number; actor?: string };
type Monitor = { events: MockEvent[]; actions: MockAction[] };

export function useMockMonitor(tenant: string, contestId: string) {
  return useMockRecord<Monitor>(`monitor:${tenant}:${contestId}`, { events: [], actions: [] });
}
