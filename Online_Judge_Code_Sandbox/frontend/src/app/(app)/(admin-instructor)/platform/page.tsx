"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  PauseCircle,
  PlayCircle,
  SlidersHorizontal,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { TenantQuotaModal } from "@/components/admin/tenant-quota-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, StatCard } from "@/components/ui/card";
import { PageHeader, Progress, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import {
  INITIAL_JUDGE_WORKERS,
  type JudgeWorkerNode,
  PLATFORM_TENANTS_INITIAL,
  type PlatformTenantRecord,
} from "@/lib/mock/admin-data";
import { cn, formatNumber } from "@/lib/utils";

const WAVE_OFFSETS = [-3, 2, 4, -2, 3, -4, 1, -1];

const THROUGHPUT_BARS = [
  { time: "14:00", done: 22, pending: 4 },
  { time: "", done: 31, pending: 6 },
  { time: "14:05", done: 28, pending: 4 },
  { time: "", done: 39, pending: 9 },
  { time: "14:10", done: 33, pending: 7 },
  { time: "", done: 44, pending: 12 },
  { time: "14:15", done: 41, pending: 6 },
  { time: "", done: 49, pending: 10 },
  { time: "14:20", done: 37, pending: 5 },
  { time: "", done: 46, pending: 8 },
  { time: "14:25", done: 52, pending: 7 },
  { time: "14:30", done: 43, pending: 6 },
];

const SANDBOX_POLICY_ROWS = [
  { label: "Giới hạn CPU", sub: "Cgroups", value: "1 core" },
  { label: "Bộ nhớ tối đa", sub: "Không sử dụng swap", value: "128 MB" },
  { label: "Thời gian chạy", sub: "Timeout → TLE", value: "1,0 giây" },
  { label: "Số tiến trình", sub: "Ngăn fork bomb", value: "32 PIDs" },
  { label: "Kết nối mạng", sub: "--network=none", value: "Vô hiệu hóa" },
  { label: "Quyền thực thi", sub: "UID 1000:1000", value: "Non-root" },
  { label: "Hệ thống tệp", sub: "Cho phép /tmp qua tmpfs", value: "Chỉ đọc" },
];

const VERDICT_DIST = [
  { label: "AC", count: 1200, color: "#0d8a6a" },
  { label: "WA", count: 210, color: "#d98a6c" },
  { label: "TLE", count: 35, color: "#d8b46a" },
  { label: "MLE", count: 12, color: "#9c82c4" },
  { label: "RE", count: 18, color: "#d15b6a" },
  { label: "CE", count: 25, color: "#7f929b" },
];

const RECENT_EVENTS = [
  { time: "14:32:08", text: "SUB-02481 · Accepted", tone: "text-fg" },
  { time: "14:32:07", text: "Container đã được dọn dẹp", tone: "text-fg" },
  { time: "14:31:52", text: "SUB-02478 · Dừng do TLE", tone: "text-warning" },
];

export default function PlatformAdminPage() {
  return <DemoPage />;
}

function DemoPage() {
  const { toast } = useToast();

  const [workers, setWorkers] = useState<JudgeWorkerNode[]>(INITIAL_JUDGE_WORKERS);
  const [tenants, setTenants] = useState<PlatformTenantRecord[]>(PLATFORM_TENANTS_INITIAL);
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(8);

  const tickRef = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      tickRef.current += 1;
      const t = tickRef.current;

      setWorkers((prev) =>
        prev.map((w, idx) => {
          const delta = WAVE_OFFSETS[(t + idx * 2) % WAVE_OFFSETS.length];
          if (w.status === "DRAINING") {
            const nextContainers = Math.max(0, w.activeContainers - 1);
            return {
              ...w,
              activeContainers: nextContainers,
              cpuPct: nextContainers === 0 ? 5 : Math.max(12, w.cpuPct - 14),
              ramPct: nextContainers === 0 ? 18 : Math.max(24, w.ramPct - 6),
            };
          }
          const baseCpu = [42, 28, 38, 24][idx] ?? 32;
          const baseRam = [30, 20, 28, 18][idx] ?? 24;
          const nextContainers = Math.max(1, Math.min(4, w.activeContainers + (delta > 2 ? 1 : delta < -2 ? -1 : 0)));
          return {
            ...w,
            cpuPct: Math.max(15, Math.min(92, baseCpu + delta * 2)),
            ramPct: Math.max(15, Math.min(85, baseRam + delta)),
            activeContainers: nextContainers,
            judgedToday: w.judgedToday + 1,
          };
        }),
      );

      const qDelta = WAVE_OFFSETS[t % WAVE_OFFSETS.length];
      setPendingCount(Math.max(2, Math.min(18, 8 + qDelta)));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const runningContainers = useMemo(
    () => workers.reduce((sum, w) => sum + w.activeContainers, 0),
    [workers],
  );
  const onlineWorkers = useMemo(
    () => workers.filter((w) => w.status === "ACTIVE").length,
    [workers],
  );

  const totalVerdicts = VERDICT_DIST.reduce((sum, item) => sum + item.count, 0);

  const toggleWorkerDrain = (workerId: string) => {
    const target = workers.find((w) => w.id === workerId);
    if (!target) return;
    const nextStatus = target.status === "ACTIVE" ? "DRAINING" : "ACTIVE";
    setWorkers((prev) =>
      prev.map((w) => (w.id === workerId ? { ...w, status: nextStatus } : w)),
    );
    toast({
      tone: nextStatus === "DRAINING" ? "warning" : "success",
      title: nextStatus === "DRAINING" ? `Đang rút tải ${workerId}` : `Đã kích hoạt lại ${workerId}`,
      description:
        nextStatus === "DRAINING"
          ? "Worker ngừng nhận job mới, chờ các sandbox hiện tại hoàn tất."
          : "Worker đã kết nối lại Redis BullMQ.",
    });
  };

  const editingTenant = tenants.find((t) => t.id === editingTenantId) ?? null;

  return (
    <RoleGuard roles={["SA"]}>
      <div className="space-y-6">
        {/* Header — matches Figma Screen 4/5 */}
        <PageHeader
          eyebrow="VẬN HÀNH HỆ THỐNG"
          title="Docker Sandbox"
          description="Theo dõi hàng đợi, tài nguyên và mức độ cách ly của từng lần chấm."
          actions={
            <>
              <Badge tone="success" dot className="h-9 px-3.5 text-xs font-medium">
                Hệ thống ổn định
              </Badge>
              <div className="inline-flex h-9 items-center rounded-xl border border-line bg-card px-3.5 text-xs font-medium text-fg">
                Hôm nay · 30 phút gần nhất
              </div>
            </>
          }
        />

        {/* 4 KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Tổng bài nộp hôm nay"
            value="1.500"
            hint="↑ 18,6% so với hôm qua"
            tone="success"
          />
          <StatCard
            label="Đang chờ chấm"
            value={String(pendingCount).padStart(2, "0")}
            hint="Độ trễ hàng đợi: 212 ms"
          />
          <StatCard
            label="Worker trực tuyến"
            value={`${onlineWorkers} / ${workers.length}`}
            hint={`${runningContainers} Sandbox đang thực thi`}
          />
          <StatCard
            label="Tỷ lệ Accepted"
            value="80,0%"
            hint="1.200 / 1.500 bài nộp"
          />
        </div>

        {/* Main 2-Column Layout (Charts + Workers + Distribution | Sandbox Policy + Events) */}
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Grouped Bar Chart: Lưu lượng chấm bài */}
            <Card className="p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-fg">Lưu lượng chấm bài</h2>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-primary" />
                    Hoàn tất
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#c7ded6]" />
                    Đang chờ
                  </span>
                  <span className="rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-medium text-fg">
                    30 phút gần nhất
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 items-end gap-2 pt-4">
                {THROUGHPUT_BARS.map((bar, i) => (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <div className="flex h-44 w-full items-end justify-center gap-1">
                      <div
                        className="w-3/5 rounded-t-md bg-primary transition-all duration-500 sm:w-5"
                        style={{ height: `${Math.round((bar.done / 60) * 100)}%` }}
                        title={`Hoàn tất: ${bar.done}`}
                      />
                      <div
                        className="w-2/5 rounded-t-md bg-[#cfe3dc] transition-all duration-500 sm:w-3.5"
                        style={{ height: `${Math.round((bar.pending / 60) * 100)}%` }}
                        title={`Đang chờ: ${bar.pending}`}
                      />
                    </div>
                    <span className="h-4 font-mono text-[10px] text-subtle">{bar.time}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Judge Worker Cluster Table */}
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-[15px] font-bold text-fg">Cụm Judge Worker</h2>
                <Badge tone="success">{onlineWorkers} worker khỏe mạnh</Badge>
              </div>

              <Table>
                <thead>
                  <tr>
                    <th>Worker</th>
                    <th>Trạng thái</th>
                    <th>CPU</th>
                    <th>RAM</th>
                    <th>Sandbox</th>
                    <th className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {workers.map((w) => {
                    const isDraining = w.status === "DRAINING";
                    const ramGb = ((w.ramPct / 100) * 4).toFixed(1).replace(".", ",");
                    return (
                      <tr key={w.id} className="transition-colors hover:bg-primary/[0.03]">
                        <td className="font-mono text-xs font-semibold text-fg">{w.id}</td>
                        <td>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 text-xs font-medium",
                              isDraining ? "text-warning" : "text-primary",
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                isDraining ? "bg-warning" : "bg-primary",
                              )}
                            />
                            {isDraining ? "Đang rút tải" : "Trực tuyến"}
                          </span>
                        </td>
                        <td className="font-mono text-xs text-muted">{w.cpuPct}%</td>
                        <td className="font-mono text-xs text-muted">{ramGb} / 4 GB</td>
                        <td className="text-xs text-muted">{w.activeContainers} đang chạy</td>
                        <td className="text-right">
                          <Button
                            size="sm"
                            variant={isDraining ? "success" : "outline"}
                            onClick={() => toggleWorkerDrain(w.id)}
                          >
                            {isDraining ? <PlayCircle /> : <PauseCircle />}
                            {isDraining ? "Bật lại" : "Drain"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>

              <div className="border-t border-line bg-surface/50 px-5 py-3 text-xs text-muted">
                <span className="mr-1.5 inline-block size-1.5 rounded-full bg-subtle" />
                Redis BullMQ đã kết nối · Đồng bộ mỗi 5 giây
              </div>
            </Card>

            {/* Verdict Distribution Stacked Bar */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-fg">Phân bố kết quả hôm nay</h2>
                <span className="text-xs text-muted">{formatNumber(totalVerdicts)} bài nộp</span>
              </div>

              <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-surface">
                {VERDICT_DIST.map((seg) => (
                  <div
                    key={seg.label}
                    style={{
                      width: `${(seg.count / totalVerdicts) * 100}%`,
                      backgroundColor: seg.color,
                    }}
                    className="h-full border-r border-card last:border-r-0"
                    title={`${seg.label}: ${seg.count}`}
                  />
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
                {VERDICT_DIST.map((seg) => (
                  <span key={seg.label} className="inline-flex items-center gap-1.5 font-mono">
                    <span className="size-2 rounded-full" style={{ backgroundColor: seg.color }} />
                    {seg.label} {seg.count}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Sandbox Policies + Recent Events */}
          <div className="space-y-5">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-fg">Chính sách Sandbox</h2>
                <Badge tone="success">Đang bật</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">Áp dụng cho mỗi container thực thi.</p>

              <div className="mt-4 divide-y divide-line">
                {SANDBOX_POLICY_ROWS.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-fg">{row.label}</div>
                      <div className="font-mono text-[11px] text-subtle">{row.sub}</div>
                    </div>
                    <div className="font-mono font-semibold text-primary">{row.value}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl bg-[#e9f7f0] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#0d8a6a]">
                  <Check className="size-3.5 stroke-[2.5]" />
                  7 lớp bảo vệ đang hoạt động
                </div>
                <div className="mt-0.5 text-[11px] text-[#456c5e]">
                  Container được hủy ngay sau khi chấm.
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-[15px] font-bold text-fg">Sự kiện gần đây</h2>
              <div className="mt-4 space-y-3.5">
                {RECENT_EVENTS.map((ev) => (
                  <div key={ev.time} className="text-xs">
                    <div className="font-mono text-[11px] text-subtle">{ev.time}</div>
                    <div className={cn("mt-0.5 font-medium", ev.tone)}>{ev.text}</div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  toast({
                    title: "Nhật ký hệ thống đã đồng bộ",
                    description: "Đang hiển thị các sự kiện thời gian thực mới nhất từ Judge Cluster.",
                    tone: "info",
                  })
                }
                className="mt-4 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Xem toàn bộ nhật ký
                <ArrowRight className="size-3.5" />
              </button>
            </Card>
          </div>
        </div>

        {/* Multi-Tenant Quota Table (harmonized with Figma card/table style) */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-[15px] font-bold text-fg">Quản lý Tổ chức (Multi-Tenant Quota)</h2>
              <p className="mt-0.5 text-xs text-muted">
                Theo dõi hạn mức lượt chấm, AI Tutor và dung lượng test case theo từng tổ chức.
              </p>
            </div>
            <Badge tone="neutral">{tenants.length} tổ chức</Badge>
          </div>
          <Table>
            <thead>
              <tr>
                <th>Tổ chức</th>
                <th>Gói</th>
                <th>Trạng thái</th>
                <th className="min-w-[180px]">Lượt chấm / tháng</th>
                <th>AI Tutor</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => {
                const isExceeded = t.status === "QUOTA_EXCEEDED";
                const subPct = Math.round((t.submissionsUsed / t.submissionsLimit) * 100);
                return (
                  <tr key={t.id} className="hover:bg-primary/[0.03]">
                    <td>
                      <div className="font-medium text-fg">{t.name}</div>
                      <div className="font-mono text-[11px] text-subtle">{t.slug}.codespace.vn</div>
                    </td>
                    <td>
                      <Badge tone={t.plan === "Enterprise" ? "primary" : "neutral"}>{t.plan}</Badge>
                    </td>
                    <td>
                      <Badge tone={isExceeded ? "danger" : "success"} dot>
                        {isExceeded ? "Vượt hạn mức" : "Hoạt động"}
                      </Badge>
                    </td>
                    <td>
                      <div className="mb-1 flex justify-between font-mono text-[11px]">
                        <span className={isExceeded ? "font-bold text-danger" : "text-fg"}>
                          {formatNumber(t.submissionsUsed)}
                        </span>
                        <span className="text-subtle">/ {formatNumber(t.submissionsLimit)}</span>
                      </div>
                      <Progress
                        value={t.submissionsUsed}
                        max={t.submissionsLimit}
                        tone={subPct >= 100 ? "danger" : subPct >= 80 ? "warning" : "primary"}
                      />
                    </td>
                    <td className="font-mono text-xs text-muted">
                      {formatNumber(t.aiTutorUsed)} / {formatNumber(t.aiTutorLimit)}
                    </td>
                    <td className="text-right">
                      <Button
                        size="sm"
                        variant={isExceeded ? "primary" : "outline"}
                        onClick={() => setEditingTenantId(t.id)}
                      >
                        <SlidersHorizontal />
                        Điều chỉnh
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      </div>

      {editingTenant && (
        <TenantQuotaModal
          key={editingTenant.id}
          tenant={editingTenant}
          onClose={() => setEditingTenantId(null)}
          onSave={(next) => {
            setTenants((prev) =>
              prev.map((item) => {
                if (item.id !== editingTenant.id) return item;
                const stillExceeded =
                  item.submissionsUsed > next.submissionsLimit ||
                  item.aiTutorUsed > next.aiTutorLimit ||
                  item.storageGbUsed > next.storageGbLimit;
                return {
                  ...item,
                  ...next,
                  status: stillExceeded ? "QUOTA_EXCEEDED" : "ACTIVE",
                };
              }),
            );
            toast({
              tone: "success",
              title: `Đã cập nhật Quota cho ${editingTenant.name}`,
              description: `Hạn mức mới: ${formatNumber(next.submissionsLimit)} bài/tháng (${next.plan}).`,
            });
          }}
        />
      )}
    </RoleGuard>
  );
}
