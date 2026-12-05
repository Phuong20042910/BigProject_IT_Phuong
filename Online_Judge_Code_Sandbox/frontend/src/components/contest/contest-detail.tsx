"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Cpu,
  Film,
  HardDrive,
  Medal,
  RefreshCw,
  Scale,
  ShieldCheck,
  Snowflake,
  Terminal,
  UserCheck,
  Users,
  Workflow,
  X,
} from "lucide-react";
import {
  ContestLifecycleStepper,
  LIFECYCLE_META,
} from "@/components/contest/lifecycle-stepper";
import {
  Badge,
  ContestStatusBadge,
  DifficultyBadge,
  VerdictBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Callout, Progress, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/context/app-context";
import { getProblem } from "@/lib/mock/problems";
import { formatDurationVi, formatIsoDateTime } from "@/lib/scoring";
import { CONTEST_LIFECYCLE, type Contest, type ContestStatus } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

export function ContestDetail({ contest }: { contest: Contest }) {
  const { role, tenant } = useApp();
  const { toast } = useToast();
  const [liveStatus, setLiveStatus] = useState<ContestStatus>(contest.status);
  const [rejudgeOpen, setRejudgeOpen] = useState(false);
  const [rejudgeReason, setRejudgeReason] = useState("Cập nhật bộ test case #4 và tái chấm toàn kỳ thi");
  const [rejudging, setRejudging] = useState(false);
  const [rejudgeProgress, setRejudgeProgress] = useState(0);
  const rejudgeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const canManage = role === "PS" || role === "TA" || role === "PR" || role === "ALL";
  const regKey = `cj.contest.reg:${tenant.slug}:${contest.id}`;

  const registered = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      window.addEventListener("cj-contest-reg", onStoreChange);
      return () => {
        window.removeEventListener("storage", onStoreChange);
        window.removeEventListener("cj-contest-reg", onStoreChange);
      };
    },
    () => localStorage.getItem(regKey) === "1",
    () => false,
  );

  useEffect(() => {
    return () => {
      if (rejudgeTimerRef.current) clearInterval(rejudgeTimerRef.current);
    };
  }, []);

  const firstProblemId = contest.problemIds[0] ?? "P001";
  const problems = contest.problemIds
    .map((pid, index) => {
      const problem = getProblem(pid);
      if (!problem) return null;
      return {
        label: String.fromCharCode(65 + index),
        problem,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  function handleSelectStatus(next: ContestStatus) {
    if (!canManage || next === liveStatus) return;
    setLiveStatus(next);
    toast({
      title: `Mô phỏng chuyển trạng thái → ${next}`,
      description: LIFECYCLE_META[next].description,
      tone: next === "FROZEN" ? "warning" : "info",
    });
  }

  function handleRegisterContest() {
    localStorage.setItem(regKey, "1");
    window.dispatchEvent(new Event("cj-contest-reg"));
    toast({
      title: "Đăng ký tham gia thành công",
      description: `Bạn đã được ghi nhận vào danh sách thí sinh của ${contest.title}.`,
      tone: "success",
    });
  }

  function handleConfirmBulkRejudge(e: React.FormEvent) {
    e.preventDefault();
    if (rejudging) return;
    setRejudgeOpen(false);
    setRejudging(true);
    setRejudgeProgress(10);
    setLiveStatus("SYSTEM_REJUDGE");

    if (rejudgeTimerRef.current) clearInterval(rejudgeTimerRef.current);
    rejudgeTimerRef.current = setInterval(() => {
      setRejudgeProgress((prev) => {
        if (prev >= 100) {
          if (rejudgeTimerRef.current) clearInterval(rejudgeTimerRef.current);
          rejudgeTimerRef.current = null;
          setRejudging(false);
          setLiveStatus("FINALIZED");
          toast({
            title: "Hoàn tất Bulk Re-judge & Tính lại BXH",
            description: `Đã tái chấm toàn bộ bài nộp hợp lệ (${rejudgeReason}) và ghi Audit Log.`,
            tone: "success",
          });
          return 100;
        }
        return prev + 18;
      });
    }, 350);
  }

  return (
    <div className="space-y-6">
      {/* Thanh điều hướng quay lại */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/contests"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="size-3.5" />
          Danh sách kỳ thi
        </Link>
        <span className="font-mono text-xs text-subtle">Contest ID: {contest.id}</span>
      </div>

      {/* Hero Card kỳ thi */}
      <Card className="overflow-hidden border-line-strong bg-gradient-to-br from-card via-card to-primary/8">
        <CardBody className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <ContestStatusBadge status={liveStatus} />
                <Badge tone={contest.scoringType === "ACM_ICPC" ? "primary" : "info"}>
                  {contest.scoringType === "ACM_ICPC"
                    ? "Thể thức ACM-ICPC"
                    : "Thể thức IOI · Chấm từng phần Subtask"}
                </Badge>
                {contest.proctoring && (
                  <Badge tone="success">
                    <ShieldCheck className="size-3" />
                    Giám sát chống gian lận
                  </Badge>
                )}
                {contest.codePlayback && (
                  <Badge tone="accent">
                    <Film className="size-3" />
                    Code Playback
                  </Badge>
                )}
                {contest.freezeMinutes > 0 && (
                  <Badge tone="warning">
                    <Snowflake className="size-3" />
                    Đóng băng {contest.freezeMinutes} phút cuối
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                {contest.title}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-muted">
                {contest.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {liveStatus === "SCHEDULED" && (
                <Button
                  variant={registered ? "outline" : "primary"}
                  size="lg"
                  disabled={registered}
                  onClick={handleRegisterContest}
                >
                  {registered ? (
                    <>
                      <CheckCircle2 className="size-4 text-success" />
                      Đã đăng ký thi
                    </>
                  ) : (
                    <>
                      <UserCheck className="size-4" />
                      Đăng ký tham gia
                    </>
                  )}
                </Button>
              )}
              {canManage && (
                <Button
                  variant="outline"
                  size="lg"
                  disabled={rejudging}
                  onClick={() => setRejudgeOpen(true)}
                >
                  <RefreshCw className={cn("size-4", rejudging && "animate-spin")} />
                  {rejudging ? `Đang Re-judge (${rejudgeProgress}%)` : "Bulk Re-judge"}
                </Button>
              )}
              <Link href={`/contests/${contest.id}/scoreboard`}>
                <Button variant="secondary" size="lg">
                  <Medal className="size-4 text-warning" />
                  Mở Bảng xếp hạng
                </Button>
              </Link>
              <Link href={`/problems/${firstProblemId}?contestId=${contest.id}`}>
                <Button variant="primary" size="lg">
                  <Terminal className="size-4" />
                  Vào IDE làm bài
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Dải thông số chính */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface/80 p-4 md:grid-cols-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <CalendarClock className="size-3.5 text-primary" />
                Thời gian bắt đầu
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                {formatIsoDateTime(contest.startsAt)}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Clock className="size-3.5 text-info" />
                Thời lượng làm bài
              </div>
              <div className="mt-1 text-sm font-semibold">
                {formatDurationVi(contest.durationMinutes)}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Snowflake className="size-3.5 text-warning" />
                Cơ chế Freeze BXH
              </div>
              <div className="mt-1 text-sm font-semibold">
                {contest.freezeMinutes > 0
                  ? `Phút ${contest.durationMinutes - contest.freezeMinutes} → ${contest.durationMinutes}`
                  : "Không đóng băng"}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Users className="size-3.5 text-success" />
                Quy mô thí sinh
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                {formatNumber(contest.participants)} thí sinh
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Khối giải thích Luật tính điểm & Máy trạng thái Vòng đời kỳ thi */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            icon={<Scale />}
            title="Thể lệ Chấm điểm & Xếp hạng"
            description="Đối chiếu hai cơ chế tính điểm cốt lõi của nền tảng CodeJudge"
          />
          <CardBody className="space-y-3">
            <div
              className={cn(
                "rounded-xl border p-3.5",
                contest.scoringType === "ACM_ICPC"
                  ? "border-primary/40 bg-primary/8"
                  : "border-line bg-surface",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-fg">
                  1. Chuẩn ACM-ICPC (Penalty Time)
                </span>
                {contest.scoringType === "ACM_ICPC" && (
                  <Badge tone="primary">Đang áp dụng</Badge>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Xếp hạng theo <b>Số bài AC giảm dần</b>, nếu bằng nhau xét{" "}
                <b>Tổng điểm phạt (Penalty) tăng dần</b>:
              </p>
              <div className="mt-2 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs text-fg">
                Penalty = ∑ (Phút AC đầu tiên + 20 × Số lần sai trước AC)
              </div>
              <ul className="mt-2 space-y-1 text-[11px] text-muted">
                <li>• Lỗi biên dịch (<b>CE</b>) không bị cộng 20 phút phạt.</li>
                <li>• Bài chưa đạt AC hoàn toàn không cộng phạt vào tổng điểm.</li>
                <li>• Judge Worker dừng chấm ngay tại test lỗi đầu tiên (Fail-fast).</li>
              </ul>
            </div>

            <div
              className={cn(
                "rounded-xl border p-3.5",
                contest.scoringType === "IOI"
                  ? "border-info/40 bg-info/8"
                  : "border-line bg-surface",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-fg">
                  2. Chuẩn IOI · Subtask (Max Aggregation)
                </span>
                {contest.scoringType === "IOI" && <Badge tone="info">Đang áp dụng</Badge>}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Mỗi bài tối đa <b>100 điểm</b> chia thành các Subtask theo bậc ràng buộc dữ liệu.
                Không phạt số lần nộp lại:
              </p>
              <div className="mt-2 rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs text-fg">
                Điểm bài = ∑ max_k (Điểm Subtask i ở lần nộp k)
              </div>
              <ul className="mt-2 space-y-1 text-[11px] text-muted">
                <li>• Một Subtask chỉ nhận điểm khi vượt qua 100% test thuộc Subtask đó.</li>
                <li>• Hệ thống chấm toàn bộ các Subtask để phản hồi điểm từng phần.</li>
              </ul>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            icon={<Workflow />}
            title="Máy trạng thái Vòng đời Kỳ thi (Contest State Machine)"
            description={
              canManage
                ? "Nhấp vào một bước bên dưới để mô phỏng hiệu ứng chuyển pha của hệ thống"
                : "Quy trình 7 pha tự động kiểm soát quyền truy cập đề, hàng đợi chấm & bảng xếp hạng"
            }
          />
          <CardBody className="space-y-4">
            <div className="rounded-xl border border-line bg-surface p-3">
              <ContestLifecycleStepper status={liveStatus} />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CONTEST_LIFECYCLE.map((st, idx) => {
                const active = st === liveStatus;
                const meta = LIFECYCLE_META[st];
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={!canManage}
                    onClick={() => handleSelectStatus(st)}
                    className={cn(
                      "rounded-lg border p-2.5 text-left transition-colors disabled:cursor-default",
                      active
                        ? "border-primary bg-primary/10"
                        : "border-line bg-surface/60 hover:border-line-strong",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-fg">
                        {idx + 1}. {st}
                      </span>
                      <span className="text-[11px] font-medium text-muted">{meta.label}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">
                      {meta.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {liveStatus === "FROZEN" && (
              <Callout tone="warning" title="Bảng xếp hạng đang trong giai đoạn Đóng băng (FROZEN)">
                Mọi bài nộp trong {contest.freezeMinutes || 60} phút cuối vẫn được Judge chấm tức thì cho riêng thí sinh nộp, nhưng trên bảng xếp hạng chung hiển thị ký hiệu <b>?</b> cho tới phiên Mở băng (Resolver).
              </Callout>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Bảng danh sách đề thi */}
      <Card>
        <CardHeader
          icon={<BookOpen />}
          title={`Danh sách đề thi chính thức (${problems.length} bài)`}
          description="Mã bài được ánh xạ tự động sang ký hiệu chữ cái A, B, C... trong suốt thời gian thi"
          action={
            <Link href={`/contests/${contest.id}/scoreboard`}>
              <Button size="sm" variant="outline">
                <Medal className="size-3.5" />
                Xem điểm trực tiếp
              </Button>
            </Link>
          }
        />
        <Table>
          <thead>
            <tr>
              <th className="w-16">Bài</th>
              <th>Tên bài toán & Chủ đề</th>
              <th>Độ khó</th>
              <th>Chế độ chấm</th>
              <th>Giới hạn Sandbox</th>
              <th>Trạng thái của bạn</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {problems.map(({ label, problem }) => (
              <tr key={problem.id} className="transition-colors hover:bg-surface/60">
                <td>
                  <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary/30 bg-primary/12 font-mono text-sm font-bold text-primary">
                    {label}
                  </span>
                </td>
                <td>
                  <Link
                    href={`/problems/${problem.id}?contestId=${contest.id}`}
                    className="font-medium text-fg transition-colors hover:text-primary"
                  >
                    {problem.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-subtle">{problem.id}</span>
                    {problem.tags.map((tag) => (
                      <Badge key={tag} tone="neutral" className="text-[10px]">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td>
                  <DifficultyBadge difficulty={problem.difficulty} />
                </td>
                <td>
                  <div className="flex flex-col gap-0.5">
                    <Badge
                      tone={problem.scoringType === "ACM_ICPC" ? "primary" : "info"}
                      className="w-fit"
                    >
                      {problem.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI · 100đ"}
                    </Badge>
                    {problem.subtasks && (
                      <span className="text-[11px] text-muted">
                        {problem.subtasks.length} subtask ({problem.hiddenTestCount} test)
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-3 font-mono text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="size-3.5 text-subtle" />
                      {(problem.timeLimitMs / 1000).toFixed(1)}s
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="size-3.5 text-subtle" />
                      {problem.memoryLimitMb} MB
                    </span>
                  </div>
                </td>
                <td>
                  {problem.myStatus ? (
                    problem.myStatus === "TRIED" ? (
                      <Badge tone="warning">Đã thử</Badge>
                    ) : (
                      <VerdictBadge verdict={problem.myStatus} />
                    )
                  ) : (
                    <span className="text-xs text-subtle">Chưa nộp</span>
                  )}
                </td>
                <td className="text-right">
                  <Link href={`/problems/${problem.id}?contestId=${contest.id}`}>
                    <Button size="sm" variant="secondary">
                      <Terminal className="size-3.5" />
                      Làm bài {label}
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      {rejudging && (
        <Card className="border-warning/40 bg-warning/8">
          <CardBody className="space-y-2 p-4">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>Đang chạy hàng đợi Bulk Re-judge (Redis/BullMQ → Contest Engine)...</span>
              <span className="font-mono">{Math.min(rejudgeProgress, 100)}%</span>
            </div>
            <Progress value={Math.min(rejudgeProgress, 100)} tone="warning" />
          </CardBody>
        </Card>
      )}

      {rejudgeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-md border-line-strong animate-pop-in">
            <CardHeader
              icon={<RefreshCw className="text-warning" />}
              title="Xác nhận Tái chấm hàng loạt (Bulk Re-judge)"
              description="Đưa toàn bộ bài nộp hợp lệ của kỳ thi vào hàng đợi chấm lại và tính lại ContestScore."
              action={
                <button
                  type="button"
                  onClick={() => setRejudgeOpen(false)}
                  className="rounded-lg p-1 text-muted hover:bg-elevated hover:text-fg"
                >
                  <X className="size-4" />
                </button>
              }
            />
            <form onSubmit={handleConfirmBulkRejudge}>
              <CardBody className="space-y-4">
                <Callout tone="warning" title="Ảnh hưởng bảng xếp hạng">
                  Thao tác này chuyển kỳ thi sang pha <b>SYSTEM_REJUDGE</b>, có thể thay đổi thứ hạng và sẽ được ghi nhận vào <b>Audit Log</b>.
                </Callout>
                <div>
                  <label className="label">Lý do tái chấm (Audit Log)</label>
                  <input
                    className="input"
                    value={rejudgeReason}
                    onChange={(e) => setRejudgeReason(e.target.value)}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setRejudgeOpen(false)}>
                    Hủy
                  </Button>
                  <Button type="submit" variant="primary">
                    Xác nhận Re-judge
                  </Button>
                </div>
              </CardBody>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
