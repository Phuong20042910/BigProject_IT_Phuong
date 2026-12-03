"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Boxes,
  Building2,
  Cpu,
  Flame,
  Layers,
  Lock,
  PauseCircle,
  PlayCircle,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { AreaChart } from "@/components/charts/charts";
import { TenantQuotaModal } from "@/components/admin/tenant-quota-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui/card";
import { Callout, PageHeader, Progress, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import {
  DOCKER_SANDBOX_POLICIES,
  INITIAL_JUDGE_WORKERS,
  type JudgeWorkerNode,
  PLATFORM_TENANTS_INITIAL,
  type PlatformTenantRecord,
  SUBMISSIONS_PER_MIN_30M,
} from "@/lib/mock/admin-data";
import { cn, formatNumber } from "@/lib/utils";

const WAVE_OFFSETS = [-3, 2, 4, -2, 3, -4, 1, -1];

const DOCKER_RUN_PREVIEW = `docker run --rm --init \\
  --network=none \\
  --memory=128m --memory-swap=128m \\
  --cpus="1.0" --pids-limit=32 \\
  --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m \\
  --user 1000:1000 --cap-drop=ALL --security-opt=no-new-privileges \\
  --security-opt seccomp=/etc/codejudge/seccomp-judge.json \\
  codejudge/runner-cpp20:gcc12 timeout --signal=SIGKILL 1.0s /sandbox/solution`;

export default function PlatformAdminPage() {
  const { toast } = useToast();

  const [workers, setWorkers] = useState<JudgeWorkerNode[]>(INITIAL_JUDGE_WORKERS);
  const [tenants, setTenants] = useState<PlatformTenantRecord[]>(PLATFORM_TENANTS_INITIAL);
  const [editingTenantId, setEditingTenantId] = useState<string | null>(null);
  const [highQueue, setHighQueue] = useState(14);
  const [lowQueue, setLowQueue] = useState(186);
  const [throughput, setThroughput] = useState(342);

  const tickRef = useRef(0);

  // Mô phỏng biến động nhẹ tài nguyên cụm Judge Worker mỗi 2.5s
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
          const baseCpu = [78, 72, 65, 58][idx] ?? 65;
          const baseRam = [64, 59, 54, 49][idx] ?? 55;
          const nextContainers = Math.max(
            3,
            Math.min(w.maxContainers, w.activeContainers + (delta > 2 ? 1 : delta < -2 ? -1 : 0)),
          );
          return {
            ...w,
            cpuPct: Math.max(25, Math.min(96, baseCpu + delta * 2)),
            ramPct: Math.max(30, Math.min(88, baseRam + delta)),
            activeContainers: nextContainers,
            judgedToday: w.judgedToday + nextContainers,
          };
        }),
      );

      const qDelta = WAVE_OFFSETS[t % WAVE_OFFSETS.length];
      setHighQueue(Math.max(4, Math.min(29, 14 + qDelta)));
      setLowQueue((q) => Math.max(120, q - 2 + (qDelta > 0 ? 1 : 0)));
      setThroughput(342 + qDelta * 4);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const runningContainers = useMemo(
    () => workers.reduce((sum, w) => sum + w.activeContainers, 0),
    [workers],
  );
  const totalContainerSlots = useMemo(
    () => workers.reduce((sum, w) => sum + w.maxContainers, 0),
    [workers],
  );
  const exceededCount = useMemo(
    () => tenants.filter((t) => t.status === "QUOTA_EXCEEDED").length,
    [tenants],
  );

  const toggleWorkerDrain = (workerId: string) => {
    const target = workers.find((w) => w.id === workerId);
    if (!target) return;

    const nextStatus = target.status === "ACTIVE" ? "DRAINING" : "ACTIVE";
    setWorkers((prev) =>
      prev.map((w) =>
        w.id === workerId
          ? {
              ...w,
              status: nextStatus,
              activeContainers: nextStatus === "ACTIVE" ? Math.max(4, w.activeContainers) : w.activeContainers,
              cpuPct: nextStatus === "ACTIVE" ? Math.max(52, w.cpuPct) : w.cpuPct,
            }
          : w,
      ),
    );

    toast({
      tone: nextStatus === "DRAINING" ? "warning" : "success",
      title:
        nextStatus === "DRAINING"
          ? `Đang rút tải (Drain) ${workerId}`
          : `Đã kích hoạt lại ${workerId}`,
      description:
        nextStatus === "DRAINING"
          ? `POST /api/v1/admin/workers/${workerId}/drain — Ngừng nhận job mới, chờ container hiện tại hoàn tất.`
          : `POST /api/v1/admin/workers/${workerId}/activate — Node đã tham gia lại hàng đợi chấm bài.`,
    });
  };

  const editingTenant = tenants.find((t) => t.id === editingTenantId) ?? null;

  return (
    <RoleGuard roles={["SA"]}>
      <PageHeader
        eyebrow="Platform Super Admin · Multi-Tenant & Judge Cluster"
        title="Giám sát hạ tầng nền tảng & Cụm máy chấm Sandbox"
        description="Điều phối hàng đợi ưu tiên hai làn (Contest HIGH vs Bulk Re-judge LOW), quản lý vòng đời Judge Worker, chính sách cô lập nhân Linux và hạn mức toàn bộ Tenant."
        actions={
          <Badge tone="success" dot className="py-1 font-mono">
            Cluster Healthy · 99.98% SLA
          </Badge>
        }
      />

      {/* 5 Thẻ chỉ số hạ tầng */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Hàng đợi HIGH (Contest/Live)"
          value={`${highQueue} bài`}
          hint="Độ trễ lấy bài P95: 140ms"
          icon={<Zap />}
          tone="danger"
        />
        <StatCard
          label="Hàng đợi LOW (Bulk Re-judge)"
          value={`${lowQueue} bài`}
          hint="Tự nhường CPU khi làn HIGH tăng"
          icon={<Layers />}
          tone="warning"
        />
        <StatCard
          label="Throughput (bài/phút)"
          value={throughput}
          hint="Đỉnh 30p qua: 446 bài/phút"
          icon={<Activity />}
          tone="primary"
        />
        <StatCard
          label="Sandbox containers đang chạy"
          value={`${runningContainers} / ${totalContainerSlots}`}
          hint="Cô lập Cgroups v2 + Seccomp"
          icon={<Boxes />}
          tone="info"
        />
        <StatCard
          label="Tổng số Tenants"
          value={tenants.length}
          hint={
            exceededCount > 0
              ? `${tenants.length - exceededCount} Active · ${exceededCount} Vượt quota`
              : "Tất cả hoạt động trong hạn mức"
          }
          icon={<Building2 />}
          tone={exceededCount > 0 ? "warning" : "success"}
        />
      </div>

      {/* Cụm Judge Worker Pool (4 nodes) */}
      <Card className="mb-6">
        <CardHeader
          icon={<Server />}
          title="Judge Worker Pool (4 Nodes chuyên dụng)"
          description="Mỗi worker duy trì bể container ấm (warm pool) cô lập hoàn toàn mạng; hỗ trợ Drain không gián đoạn kỳ thi đang diễn ra"
        />
        <CardBody>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {workers.map((w) => {
              const isDraining = w.status === "DRAINING";
              return (
                <div
                  key={w.id}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 transition-colors",
                    isDraining
                      ? "border-warning/40 bg-warning/5"
                      : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-sm font-semibold text-fg">{w.id}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-subtle">{w.host}</div>
                      </div>
                      <Badge tone={isDraining ? "warning" : "success"} dot className="font-mono">
                        {w.status}
                      </Badge>
                    </div>

                    <div className="mt-2 text-[11px] text-muted">{w.spec}</div>
                    <div className="mt-1 font-mono text-[11px] text-primary">
                      Làn ưu tiên: {w.queueLane}
                    </div>

                    <div className="mt-3.5 space-y-2.5">
                      <div>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="inline-flex items-center gap-1 text-muted">
                            <Cpu className="size-3" /> CPU
                          </span>
                          <span className="font-mono font-medium text-fg">{w.cpuPct}%</span>
                        </div>
                        <Progress
                          value={w.cpuPct}
                          tone={w.cpuPct >= 85 ? "danger" : w.cpuPct >= 70 ? "warning" : "primary"}
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="text-muted">RAM</span>
                          <span className="font-mono font-medium text-fg">{w.ramPct}%</span>
                        </div>
                        <Progress value={w.ramPct} tone="info" />
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs">
                        <span className="text-muted">Sandbox đang chạy</span>
                        <span className="font-mono font-bold text-fg">
                          {w.activeContainers} / {w.maxContainers}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                    <span className="font-mono text-[11px] text-subtle">
                      {formatNumber(w.judgedToday)} bài hôm nay
                    </span>
                    <Button
                      size="sm"
                      variant={isDraining ? "success" : "outline"}
                      onClick={() => toggleWorkerDrain(w.id)}
                    >
                      {isDraining ? <PlayCircle /> : <PauseCircle />}
                      {isDraining ? "Activate" : "Drain"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Biểu đồ miền Submissions/phút (30p) & Chính sách bảo mật Docker Sandbox */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            icon={<Flame />}
            title="Lưu lượng nộp bài 30 phút gần nhất (Submissions / phút)"
            description="Minh họa đợt tăng vọt (Peak Burst 446 bài/phút) vào những phút cuối kỳ thi trước giờ đóng cổng"
            action={
              <Badge tone="danger" dot className="font-mono">
                Peak: 446 bài/phút
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            <AreaChart
              data={SUBMISSIONS_PER_MIN_30M}
              color="var(--primary)"
              unit="bài/phút"
              height={220}
            />

            <Callout
              tone="primary"
              title="Cơ chế chống nghẽn hàng đợi hai mức ưu tiên (Dual-Priority BullMQ / Redis)"
            >
              Khi lưu lượng vượt <b>300 bài/phút</b> ở 7 phút cuối kỳ thi (các chấm đỏ trên biểu đồ), bộ lập lịch tự động dành 100% slot của <code>judge-worker-01..03</code> cho làn <b>HIGH (Contest Live)</b> và tạm hoãn các tác vụ chấm lại hàng loạt (<b>LOW Re-judge</b>) để giữ thời gian phản hồi dưới 2 giây.
            </Callout>
          </CardBody>
        </Card>

        {/* Chính sách bảo mật Docker Sandbox */}
        <Card className="xl:col-span-5">
          <CardHeader
            icon={<ShieldCheck />}
            title="Chính sách bảo mật Docker Sandbox (Linux Hardening)"
            description="7 lớp khóa Cgroups v2, Namespaces & Seccomp áp dụng cho mọi mã nguồn không tin cậy"
          />
          <CardBody className="space-y-3">
            <div className="space-y-2">
              {DOCKER_SANDBOX_POLICIES.map((pol) => (
                <div
                  key={pol.flag}
                  className="rounded-lg border border-line bg-surface px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <code className="font-mono text-[11px] font-semibold text-info">
                      {pol.flag}
                    </code>
                    <Badge tone="neutral" className="text-[10px]">
                      Chặn: {pol.threatBlocked}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] leading-relaxed text-muted">
                    <b className="text-fg/85">{pol.layer}:</b> {pol.description}
                  </div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-line-strong bg-bg p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] text-subtle uppercase">
                <Lock className="size-3 text-success" /> Lệnh thực thi chuẩn của Judge Daemon
              </div>
              <pre className="font-mono text-[11px] leading-5 text-fg/90">{DOCKER_RUN_PREVIEW}</pre>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Bảng quản lý toàn bộ Tenants trên nền tảng */}
      <Card>
        <CardHeader
          icon={<Building2 />}
          title="Danh sách toàn bộ Tổ chức / Tenants trên hệ thống"
          description="Theo dõi mức tiêu thụ tài nguyên liên tổ chức và cấp phát hạn mức (Quota) tức thì"
        />
        <Table>
          <thead>
            <tr>
              <th>Tổ chức (Tenant)</th>
              <th>Gói</th>
              <th>Trạng thái</th>
              <th>Thành viên</th>
              <th className="min-w-[200px]">Lượt chấm bài / tháng</th>
              <th>AI Tutor / tháng</th>
              <th>Lưu trữ Test</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((t) => {
              const subPct = Math.round((t.submissionsUsed / t.submissionsLimit) * 100);
              const isExceeded = t.status === "QUOTA_EXCEEDED";
              return (
                <tr
                  key={t.id}
                  className={cn(
                    "transition-colors hover:bg-elevated/40",
                    isExceeded && "bg-danger/5",
                  )}
                >
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white"
                        style={{ background: t.brandColor }}
                      >
                        {t.shortName}
                      </div>
                      <div>
                        <div className="font-medium text-fg">{t.name}</div>
                        <div className="font-mono text-[11px] text-muted">
                          {t.slug}.codejudge.vn
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Badge
                      tone={
                        t.plan === "Enterprise"
                          ? "accent"
                          : t.plan === "Pro"
                            ? "primary"
                            : "neutral"
                      }
                    >
                      {t.plan}
                    </Badge>
                  </td>
                  <td>
                    <Badge
                      tone={isExceeded ? "danger" : "success"}
                      dot
                      className="font-mono"
                    >
                      {t.status}
                    </Badge>
                  </td>
                  <td className="font-mono text-xs text-muted">
                    {formatNumber(t.activeUsers)}
                  </td>
                  <td>
                    <div className="mb-1 flex justify-between font-mono text-xs">
                      <span className={cn(isExceeded ? "font-bold text-danger" : "text-fg")}>
                        {formatNumber(t.submissionsUsed)}
                      </span>
                      <span className="text-muted">/ {formatNumber(t.submissionsLimit)}</span>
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
                  <td className="font-mono text-xs text-muted">
                    {t.storageGbUsed} / {t.storageGbLimit} GB
                  </td>
                  <td className="text-right">
                    <Button
                      size="sm"
                      variant={isExceeded ? "primary" : "outline"}
                      onClick={() => setEditingTenantId(t.id)}
                    >
                      <SlidersHorizontal />
                      Điều chỉnh Quota
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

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
              description: `PATCH /api/v1/admin/tenants/${editingTenant.id}/quota → ${formatNumber(next.submissionsLimit)} bài/tháng (${next.plan}).`,
            });
          }}
        />
      )}
    </RoleGuard>
  );
}
