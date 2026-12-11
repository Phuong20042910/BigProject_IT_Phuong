"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import { MockLiveMonitor } from "@/components/proctor/mock-live-monitor";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ClipboardPaste,
  FileWarning,
  Pause,
  Play,
  Radio,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui/card";
import { Avatar, PageHeader, Progress, Table } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/context/app-context";
import { CandidateInspector } from "@/components/proctor/candidate-inspector";
import {
  INITIAL_LIVE_ALERTS,
  type LiveProctorAlert,
  PROCTOR_CANDIDATES,
  PROCTOR_STATUS_LABEL,
  type ProctorCandidate,
  SIMULATED_WS_ALERTS,
  VIOLATION_META,
} from "@/lib/mock/admin-data";
import { useMockContests } from "@/lib/mock/contest-session";
import { useMockMonitor } from "@/lib/mock/proctor-session";
import { cn } from "@/lib/utils";

type FilterMode = "ALL" | "RED" | "DUP_IP" | "DISQUALIFIED";

interface ProctorAuditItem {
  id: string;
  time: string;
  actor: string;
  action: "WARN" | "DISQUALIFY";
  target: string;
  note: string;
}

function statusBadgeTone(status: ProctorCandidate["status"]): Tone {
  if (status === "DISQUALIFIED") return "danger";
  if (status === "WARNED") return "warning";
  return "success";
}

export default function ProctorPage() {
  return <DemoPage />;
}

function DemoPage() {
  const { userName, tenant } = useApp();
  const { toast } = useToast();

  const fixtureId = "icpc-mock-2026";
  const { contests } = useMockContests(tenant.slug, fixtureId);
  const finalized = contests.find((contest) => contest.id === fixtureId)?.status === "FINALIZED";
  const [monitor, saveMonitor] = useMockMonitor(tenant.slug, fixtureId);
  const candidates = useMemo(() => PROCTOR_CANDIDATES.map((candidate): ProctorCandidate => {
    const actions = monitor.actions.filter((action) => action.name === candidate.name);
    const disqualified = actions.find((action) => action.type === "DISQUALIFY");
    const warnings = actions.filter((action) => action.type === "WARN").length;
    if (disqualified) return { ...candidate, status: "DISQUALIFIED", disqualifyReason: disqualified.reason };
    return warnings && candidate.status !== "DISQUALIFIED"
      ? { ...candidate, status: "WARNED", warningCount: candidate.warningCount + warnings } : candidate;
  }), [monitor.actions]);
  const [selectedId, setSelectedId] = useState<string>(PROCTOR_CANDIDATES[0].id);
  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [query, setQuery] = useState("");
  const [liveAlerts, setLiveAlerts] = useState<LiveProctorAlert[]>(INITIAL_LIVE_ALERTS);
  const [streamRunning, setStreamRunning] = useState(true);
  const auditLogs: ProctorAuditItem[] = [
    ...[...monitor.actions].reverse().flatMap((action): ProctorAuditItem[] => action.type === "WATCH" ? [] : [{
      id: action.id,
      time: new Date(action.at).toLocaleTimeString("vi-VN"),
      actor: action.actor ?? "Giám thị",
      action: action.type,
      target: action.name,
      note: action.reason,
    }]),
    {
      id: "aud_1",
      time: "09:05:12",
      actor: "ThS. Lê Hoa",
      action: "DISQUALIFY",
      target: "Vũ Đình Khôi (20224803)",
      note: "Dán nguyên mẫu lời giải từ công cụ AI bên ngoài 4 lần dù đã cảnh cáo 2 lần.",
    },
    {
      id: "aud_2",
      time: "09:08:00",
      actor: "ThS. Lê Hoa",
      action: "WARN",
      target: "Trần Quốc Bảo (20224912)",
      note: "Gửi popup cảnh báo rời cửa sổ thi quá thời gian quy định.",
    },
  ];

  const wsCursorRef = useRef(0);
  const seqRef = useRef(100);

  // Mô phỏng WebSocket proctoring:new_alert mỗi 2.8s (deterministic, cleanup đầy đủ)
  useEffect(() => {
    if (!streamRunning) return;
    const interval = setInterval(() => {
      const template = SIMULATED_WS_ALERTS[wsCursorRef.current % SIMULATED_WS_ALERTS.length];
      wsCursorRef.current += 1;
      seqRef.current += 1;
      const tickMin = 30 + Math.floor(wsCursorRef.current / 4);
      const tickSec = (wsCursorRef.current * 13) % 60;
      const formattedTime = `09:${String(tickMin % 60).padStart(2, "0")}:${String(tickSec).padStart(2, "0")}`;

      const nextAlert: LiveProctorAlert = {
        ...template,
        id: `ws_${seqRef.current}`,
        time: formattedTime,
      };
      setLiveAlerts((prev) => [nextAlert, ...prev.slice(0, 8)]);
    }, 2800);

    return () => clearInterval(interval);
  }, [streamRunning]);

  // Bản đồ đếm số lượng thí sinh trên mỗi địa chỉ IP để phát hiện trùng IP (10.0.3.44)
  const ipPeersMap = useMemo(() => {
    const map: Record<string, ProctorCandidate[]> = {};
    for (const c of candidates) {
      (map[c.ip] ||= []).push(c);
    }
    return map;
  }, [candidates]);

  const redCount = useMemo(
    () => candidates.filter((c) => c.riskScore >= 80 && c.status !== "DISQUALIFIED").length,
    [candidates],
  );
  const orangeCount = useMemo(
    () => candidates.filter((c) => c.riskScore >= 50 && c.riskScore <= 79 && c.status !== "DISQUALIFIED").length,
    [candidates],
  );
  const disqualifiedCount = useMemo(
    () => candidates.filter((c) => c.status === "DISQUALIFIED").length,
    [candidates],
  );

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((c) => {
      if (filter === "RED" && c.riskScore < 80) return false;
      if (filter === "DUP_IP" && (ipPeersMap[c.ip]?.length ?? 0) < 2) return false;
      if (filter === "DISQUALIFIED" && c.status !== "DISQUALIFIED") return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.studentId.toLowerCase().includes(q) ||
        c.ip.toLowerCase().includes(q)
      );
    });
  }, [candidates, filter, ipPeersMap, query]);

  const selectedCandidate =
    candidates.find((c) => c.id === selectedId) ?? candidates[0];

  const handleWarn = (candidateId: string) => {
    const target = candidates.find((c) => c.id === candidateId);
    if (!target || finalized || target.status === "DISQUALIFIED") return;

    saveMonitor((current) => current.actions.some((action) => action.name === target.name && action.type === "DISQUALIFY")
      ? current : { ...current, actions: [...current.actions,
        { id: crypto.randomUUID(), name: target.name, type: "WARN", reason: "Cảnh báo từ giám thị.", at: Date.now(), actor: userName }] });

    toast({
      tone: "warning",
      title: `Đã gửi cảnh cáo tới ${target.name}`,
      description: `WS proctoring:warn_candidate → MSSV ${target.studentId} nhận popup cảnh báo tức thì.`,
    });
  };

  const handleDisqualify = (candidateId: string, reason: string) => {
    const target = candidates.find((c) => c.id === candidateId);
    if (!target || finalized || !reason.trim() || target.status === "DISQUALIFIED") return;

    saveMonitor((current) => current.actions.some((action) => action.name === target.name && action.type === "DISQUALIFY")
      ? current : { ...current, actions: [...current.actions,
        { id: crypto.randomUUID(), name: target.name, type: "DISQUALIFY", reason: reason.trim(), at: Date.now(), actor: userName }] });

    toast({
      tone: "danger",
      title: `Đã hủy bài thi của ${target.name}`,
      description: "Đã khóa nộp bài và lưu lý do trong phiên mock.",
    });
  };

  const selectedDuplicates = (ipPeersMap[selectedCandidate.ip] ?? [])
    .filter((p) => p.id !== selectedCandidate.id)
    .map((p) => `${p.name} (${p.studentId})`);

  return (
    <RoleGuard roles={["PR", "TA"]}>
      <MockLiveMonitor />
      <PageHeader
        eyebrow="Real-time Telemetry · Anti-Cheat"
        title="Giám sát phòng thi — ICPC Mock Contest 2026"
        description="Thu thập sự kiện trình duyệt qua WebSocket (rời tab, dán mã lớn, vân tay thiết bị, đối chiếu trùng IP phòng máy) và xử lý vi phạm trực tiếp."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="warning" dot className="py-1 font-mono">
              FROZEN · Phút 145 / 180
            </Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setStreamRunning((s) => !s)}
            >
              {streamRunning ? <Pause /> : <Play />}
              {streamRunning ? "Tạm dừng luồng" : "Tiếp tục luồng"}
            </Button>
          </div>
        }
      />

      {/* 4 Thẻ thống kê */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Thí sinh đang thi"
          value={248}
          hint="242 kết nối WebSocket ổn định · 6 đang reconnect"
          icon={<Users />}
          tone="info"
        />
        <StatCard
          label="Cảnh báo đỏ"
          value={redCount}
          hint="Risk Score ≥ 80 · Cần giám thị kiểm tra ngay"
          icon={<AlertOctagon />}
          tone="danger"
        />
        <StatCard
          label="Cảnh báo cam"
          value={orangeCount}
          hint="Risk Score 50–79 · Theo dõi hành vi tiếp theo"
          icon={<AlertTriangle />}
          tone="warning"
        />
        <StatCard
          label="Đã hủy bài"
          value={disqualifiedCount}
          hint="Đã khóa quyền nộp bài & lưu biên bản điện tử"
          icon={<ShieldAlert />}
          tone="default"
        />
      </div>

      {/* Bố cục chính: Cột trái (Bảng Telemetry + Live Stream + Audit) & Cột phải (Inspector) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          {/* Bảng giám sát thí sinh */}
          <Card>
            <CardHeader
              icon={<Activity />}
              title="Bảng điểm rủi ro & Telemetry thí sinh"
              description="Nhấp vào một thí sinh để mở hồ sơ vi phạm & đoạn mã dán bên phải"
              action={
                <Segmented<FilterMode>
                  size="sm"
                  value={filter}
                  onChange={setFilter}
                  items={[
                    { value: "ALL", label: "Tất cả" },
                    { value: "RED", label: "Đỏ (≥80)" },
                    { value: "DUP_IP", label: "Trùng IP" },
                    { value: "DISQUALIFIED", label: "Đã hủy" },
                  ]}
                />
              }
            />

            <div className="border-b border-line px-4 py-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-subtle" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo họ tên, MSSV hoặc địa chỉ IP (vd: 10.0.3.44)..."
                  className="input pl-9 text-xs"
                />
              </div>
            </div>

            <Table>
              <thead>
                <tr>
                  <th>Thí sinh</th>
                  <th>Địa chỉ IP</th>
                  <th>Chuyển tab</th>
                  <th>Paste lớn</th>
                  <th className="min-w-[140px]">Điểm rủi ro</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((c) => {
                  const isDupIp = (ipPeersMap[c.ip]?.length ?? 0) > 1;
                  const isSelected = c.id === selectedCandidate.id;
                  const rTone =
                    c.riskScore >= 80 ? "danger" : c.riskScore >= 50 ? "warning" : "success";

                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-elevated/60",
                        isSelected && "bg-primary/10 hover:bg-primary/12",
                      )}
                    >
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={c.name} className="size-7 text-[11px]" />
                          <div>
                            <div className="font-medium text-fg">{c.name}</div>
                            <div className="font-mono text-[11px] text-muted">{c.studentId}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={cn(
                              "font-mono text-xs",
                              isDupIp
                                ? "rounded-md border border-danger/35 bg-danger/12 px-1.5 py-0.5 font-semibold text-danger"
                                : "text-muted",
                            )}
                          >
                            {c.ip}
                          </span>
                          {isDupIp && (
                            <span className="text-[10px] font-medium text-danger">
                              ⚡ Trùng IP ({ipPeersMap[c.ip].length} máy)
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="font-mono text-xs font-medium">{c.tabSwitches} lần</div>
                        <div className="text-[11px] text-subtle">{c.windowBlurs} blur</div>
                      </td>
                      <td>
                        {c.largePastes > 0 ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-danger">
                            <ClipboardPaste className="size-3.5" />
                            {c.largePastes}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-subtle">0</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Progress value={c.riskScore} tone={rTone} className="w-20" />
                          <span
                            className={cn(
                              "font-mono text-xs font-bold tabular-nums",
                              rTone === "danger"
                                ? "text-danger"
                                : rTone === "warning"
                                  ? "text-warning"
                                  : "text-success",
                            )}
                          >
                            {c.riskScore}
                          </span>
                        </div>
                      </td>
                      <td>
                        <Badge tone={statusBadgeTone(c.status)} dot>
                          {PROCTOR_STATUS_LABEL[c.status]}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card>

          {/* Luồng sự kiện trực tiếp WebSocket */}
          <Card>
            <CardHeader
              icon={<Radio />}
              title={
                <div className="flex items-center gap-2">
                  <span>Luồng sự kiện trực tiếp</span>
                  <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] font-normal text-info">
                    WebSocket proctoring:new_alert
                  </span>
                </div>
              }
              description="Tự động đẩy cảnh báo mới từ agent trình duyệt về bàn giám thị"
              action={
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-success">
                  <span
                    className={cn(
                      "size-2 rounded-full bg-success",
                      streamRunning && "animate-pulse-soft",
                    )}
                  />
                  {streamRunning ? "LIVE" : "PAUSED"}
                </span>
              }
            />
            <CardBody className="space-y-2">
              {liveAlerts.map((ev, idx) => {
                const meta = VIOLATION_META[ev.type];
                const matchCand = candidates.find((c) => c.studentId === ev.studentId);
                return (
                  <div
                    key={ev.id}
                    onClick={() => matchCand && setSelectedId(matchCand.id)}
                    className={cn(
                      "flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs transition-colors hover:border-line-strong",
                      idx === 0 && "animate-fade-in border-primary/35 bg-primary/5",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-[11px] text-subtle">{ev.time}</span>
                      <Badge tone={meta.tone} className="font-mono text-[10px]">
                        {meta.label}
                      </Badge>
                      <span className="font-medium text-fg">{ev.studentName}</span>
                      <span className="truncate text-muted">— {ev.message}</span>
                    </div>
                    <span className="font-mono text-[11px] text-subtle">{ev.studentId}</span>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          {/* Nhật ký biên bản xử lý (Audit Log) */}
          <Card>
            <CardHeader
              icon={<FileWarning />}
              title="Nhật ký xử lý kỷ luật phòng thi (Audit Trail)"
              description="Mọi quyết định cảnh cáo hoặc hủy bài đều được bất biến hóa kèm người thực hiện"
            />
            <CardBody className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={log.action === "DISQUALIFY" ? "danger" : "warning"}>
                        {log.action === "DISQUALIFY" ? "HỦY BÀI THI" : "CẢNH CÁO"}
                      </Badge>
                      <span className="font-semibold text-fg">{log.target}</span>
                      <span className="text-subtle">bởi {log.actor}</span>
                    </div>
                    <div className="mt-1 text-muted">{log.note}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-subtle">{log.time}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        {/* Cột phải: Inspector chi tiết */}
        <div className="xl:sticky xl:top-20 xl:col-span-5">
          <CandidateInspector
            key={selectedCandidate.id}
            candidate={selectedCandidate}
            isDuplicateIp={selectedDuplicates.length > 0}
            duplicatePeerNames={selectedDuplicates}
            actionsDisabled={finalized}
            onWarn={handleWarn}
            onDisqualify={handleDisqualify}
          />
        </div>
      </div>
    </RoleGuard>
  );
}
