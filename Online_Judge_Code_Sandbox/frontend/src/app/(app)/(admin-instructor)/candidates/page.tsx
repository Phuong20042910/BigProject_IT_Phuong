"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import { Button } from "@/components/ui/button";
import { useApp } from "@/context/app-context";
import { useMockContests, useMockRecord, type MockContest } from "@/lib/mock/contest-session";
import { getContestStandings } from "@/lib/mock/contest-standings";
import { useMockMonitor } from "@/lib/mock/proctor-session";
import type { Language } from "@/lib/types";

type MockFrame = { at: number; name: string; problemId: string; language: Language; code: string; event?: "Run" | "Submit" };
import { useEffect, useState } from "react";
import {
  BrainCircuit,
  Calculator,
  Clock,
  Cpu,
  EyeOff,
  PlayCircle,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { RadarChart } from "@/components/charts/charts";
import { Badge, VerdictBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Callout, PageHeader, Progress } from "@/components/ui/misc";
import { CodePlaybackPlayer } from "@/components/candidates/code-playback-player";
import { CANDIDATE_PROFILES } from "@/lib/mock/admin-data";
import { cn } from "@/lib/utils";

export default function CandidatesPage() {
  return <DemoPage />;
}

function DemoPage() {
  const { tenant } = useApp();
  const { contests } = useMockContests(tenant.slug);
  const [id, setId] = useState("fpt-backend-12");
  const contest = contests.find((item) => item.id === id);
  return <RoleGuard roles={["TA"]}>
    <label className="mb-4 block">Kỳ thi <select value={id} onChange={(event) => setId(event.target.value)}>
      {contests.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    {id === "fpt-backend-12" && <CandidateFixtures />}
    {contest && <ContestReport key={tenant.slug + ":" + id} tenant={tenant.slug} contest={contest} />}
    <RecordedCandidates key={tenant.slug + id} tenant={tenant.slug} contestId={id}
      enabled={Boolean(contest?.codePlayback)} />
  </RoleGuard>;
}

function ContestReport({ contest, tenant }: { contest: MockContest; tenant: string }) {
  const [monitor] = useMockMonitor(tenant, contest.id);
  const published = contest.status === "FINALIZED";
  const { acmRows, ioiRows, excluded } = getContestStandings(
    contest, monitor.actions, contest.finalizedAt ?? Number.POSITIVE_INFINITY,
  );
  const ioi = contest.scoringType === "IOI";
  const heading = ["Mã kỳ thi", "Kỳ thi", "Thí sinh", "Trạng thái", "Hạng", ...(ioi ? ["Tổng điểm"] : ["Số bài giải", "Phạt (phút)"])];
  const rows = ioi
    ? ioiRows.map((row) => [row.name, "Đã công bố", ioiRows.findIndex((item) => item.total === row.total) + 1, row.total])
    : acmRows.map((row) => [row.name, "Đã công bố", row.rank, row.solved, row.penalty]);
  const participants = new Set([...(contest.registrations ?? []), ...(contest.entrants ?? []),
    ...(contest.submissions ?? []).map((item) => item.userName)]);
  for (const name of excluded) {
    if (participants.has(name)) rows.push([name, "Đã hủy kết quả", "", "", ...(ioi ? [] : [""])]);
  }
  return <section className="space-y-3 rounded-xl border border-line bg-card p-4">
    <h2 className="font-semibold">Báo cáo kết quả · {contest.title}</h2>
    <p className="text-sm text-muted">{published
      ? `${rows.length} thí sinh trong báo cáo.` : "CSV kết quả khả dụng sau khi công bố kỳ thi."}</p>
    <Button disabled={!published || !rows.length} onClick={() => downloadCsv(`ket-qua-${contest.id}.csv`, [
      heading, ...rows.map((row) => [contest.id, contest.title, ...row]),
    ])}>Xuất CSV kỳ thi</Button>
  </section>;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const escape = (value: string | number) => {
    const raw = String(value);
    const text = typeof value === "string" && /^(?:\s*[=+@\-]|[\t\r\n])/.test(raw) ? "'" + raw : raw;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const file = new Blob(["\ufeff", rows.map((row) => row.map(escape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RecordedCandidates({ tenant, contestId, enabled }: { tenant: string; contestId: string; enabled: boolean }) {
  const [frames] = useMockRecord<MockFrame[]>(`playback:${tenant}:${contestId}`, []);
  const [person, setPerson] = useState("");
  const [frameIndex, setFrameIndex] = useState(0);
  const [problem, setProblem] = useState("");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const people = [...new Set(frames.map((frame) => frame.name))];
  const personFrames = frames.filter((frame) => frame.name === person);
  const problems = [...new Set(personFrames.map((frame) => frame.problemId))];
  const relevant = personFrames.filter((frame) => frame.problemId === (problem || problems[0]));
  const frame = relevant[Math.min(frameIndex, relevant.length - 1)];
  const canAdvance = frameIndex < relevant.length - 1;
  useEffect(() => {
    if (!playing || !canAdvance) return;
    const timer = setTimeout(() => setFrameIndex((index) => index + 1), 600 / speed);
    return () => clearTimeout(timer);
  }, [playing, canAdvance, frameIndex, speed]);
  return <section className="mt-5 space-y-3 rounded-xl border border-line bg-card p-4">
    <h2 className="font-semibold">Bản ghi từ IDE mock</h2>
    {!enabled || !people.length ? <p>Chưa có bản ghi playback cho kỳ thi này.</p> : <>
      <label>Ứng viên <select value={person} onChange={(event) => { setPerson(event.target.value); setProblem(""); setFrameIndex(0); setPlaying(false); }}>
        <option value="">Chọn ứng viên</option>
        {people.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      {person && <label> · Bài <select value={problem || problems[0]} onChange={(event) => { setProblem(event.target.value); setFrameIndex(0); setPlaying(false); }}>
        {problems.map((id) => <option key={id}>{id}</option>)}
      </select></label>}
      {frame && <>
        <Button onClick={() => {
          if (!canAdvance) { setFrameIndex(0); setPlaying(true); }
          else setPlaying(!playing);
        }}>{playing && canAdvance ? "Tạm dừng" : "Phát"}</Button>
        <label className="ml-2">Tốc độ <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
          {[1, 2, 4].map((value) => <option key={value} value={value}>{value}×</option>)}
        </select></label>
        <div className="flex flex-wrap gap-2">
          {relevant.map((item, index) => item.event ? <Button key={index} onClick={() => setFrameIndex(index)}>
            {item.event} · {new Date(item.at).toLocaleTimeString("vi-VN")}
          </Button> : null)}
        </div>
        <input aria-label="Vị trí trong bản ghi" className="w-full" type="range" min={0} max={relevant.length - 1} value={frameIndex} onChange={(event) => setFrameIndex(Number(event.target.value))} />
        <pre className="overflow-auto rounded bg-surface p-4">{frame.code}</pre>
      </>}
    </>}
  </section>;
}

function CandidateFixtures() {
  const [selectedId, setSelectedId] = useState<string>(CANDIDATE_PROFILES[0].id);

  const [benchmark, setBenchmark] = useState(true);
  const [query, setQuery] = useState("");
  const visible = CANDIDATE_PROFILES.filter((item) => item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const candidate =
    visible.find((c) => c.id === selectedId) ?? visible[0];

  const handleQuickCompare = () => {
    if (!candidate || visible.length < 2) return;
    const index = visible.findIndex((item) => item.id === candidate.id);
    setSelectedId(visible[(index + 1) % visible.length].id);
  };

  return (
    <>
      <PageHeader
        eyebrow="B2B Recruiting Analytics · Technical Assessment"
        title="Đánh giá năng lực ứng viên — Tuyển dụng Backend Developer"
        description="Báo cáo đa chiều kết hợp kết quả chấm Sandbox, biểu đồ năng lực 5 trục so với chuẩn đợt tuyển và trình phát lại Code Playback chống gian lận tinh vi."
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label>Tìm ứng viên <input className="rounded border border-line px-2" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label><input type="checkbox" checked={benchmark} onChange={(event) => setBenchmark(event.target.checked)} /> So sánh trung bình</label>
        <Button disabled={!candidate} onClick={() => candidate && downloadCsv(`ung-vien-${candidate.id}.csv`, [["Ứng viên", "Điểm", "Trạng thái"], [candidate.name, candidate.overallScore, candidate.finalVerdict]])}>Xuất CSV ứng viên</Button>
        <Button disabled={!visible.length} onClick={() => downloadCsv("danh-sach-ung-vien.csv", [["Ứng viên", "Điểm", "Trạng thái"], ...visible.map((item) => [item.name, item.overallScore, item.finalVerdict])])}>Xuất CSV danh sách</Button>
        <Button disabled title="PDF chưa có trong nguồn dữ liệu mock">PDF</Button>
      </div>
      {!candidate ? <p>Không tìm thấy ứng viên.</p> : <>
      {/* Bộ chọn ứng viên */}
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        {visible.map((c) => {
          const active = c.id === candidate.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/10 shadow-sm shadow-primary/15 ring-1 ring-primary/40"
                  : "border-line bg-card hover:border-line-strong hover:bg-elevated/40",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={c.name} className="size-10 text-sm" />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-fg">{c.name}</div>
                  <div className="truncate text-xs text-muted">{c.position}</div>
                  <div className="mt-1.5">
                    <Badge tone={c.tagTone} dot>
                      {c.tagLabel}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="font-mono text-2xl font-bold text-fg tabular-nums">
                  {c.overallScore}
                  <span className="text-xs font-normal text-muted">/100</span>
                </div>
                <div className="mt-0.5 text-[11px] text-muted">Điểm tổng hợp</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bố cục 2 cột: Cột trái (Radar 5 chiều + Giải thích điểm + Hành vi) | Cột phải (Code Playback + BarChart) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Cột trái */}
        <div className="space-y-6 xl:col-span-5">
          {/* Điểm tổng quan & Radar 5 chiều */}
          <Card>
            <CardHeader
              icon={<Radar />}
              title={
                <div className="flex flex-wrap items-center gap-2">
                  <span>Hồ sơ năng lực 5 chiều — {candidate.name}</span>
                  <Badge tone={candidate.tagTone}>{candidate.tagLabel}</Badge>
                </div>
              }
              description={candidate.problemSolved}
              action={<VerdictBadge verdict={candidate.finalVerdict} />}
            />

            <CardBody className="space-y-4">
              {/* Tóm tắt điểm số & hiệu năng thực thi */}
              <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-line bg-surface p-3 text-center">
                <div>
                  <div className="text-[11px] text-muted">Điểm tổng</div>
                  <div className="mt-0.5 font-mono text-xl font-bold text-primary">
                    {candidate.overallScore}/100
                  </div>
                </div>
                <div className="border-x border-line">
                  <div className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Clock className="size-3" /> Thời gian chạy
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-fg">
                    {candidate.execTimeMs} ms
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Cpu className="size-3" /> Bộ nhớ đỉnh
                  </div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-fg">
                    {(candidate.memoryKb / 1024).toFixed(1)} MB
                  </div>
                </div>
              </div>

              {/* Biểu đồ Radar 5 trục đối chiếu TB đợt tuyển */}
              <RadarChart
                axes={benchmark ? candidate.radar : candidate.radar.map(({ label, value }) => ({ label, value }))}
                primaryLabel={candidate.name}
                benchmarkLabel="Mức TB đợt tuyển (140 ứng viên)"
              />
            </CardBody>
          </Card>

          {/* Chỉ số hành vi làm bài & Nhận định chuyên môn */}
          <Card>
            <CardHeader
              icon={<ShieldCheck />}
              title="Thống kê hành vi phòng thi & Đánh giá độ tin cậy"
              description="Tín hiệu thu thập từ trình duyệt và nhật ký biên dịch thử nghiệm"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <EyeOff className="size-3" /> Rời tab
                  </div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.tabSwitches >= 5 ? "text-danger" : "text-fg",
                    )}
                  >
                    {candidate.behavior.tabAwayText}
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted">
                    <PlayCircle className="size-3" /> Số lần Run
                  </div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.runCount === 0 ? "text-warning" : "text-success",
                    )}
                  >
                    {candidate.behavior.runCount} lần
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="text-[11px] text-muted">Paste lớn</div>
                  <div className="mt-1 font-mono text-sm font-bold text-fg">
                    {candidate.behavior.largePastes} lần
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-surface p-2.5">
                  <div className="text-[11px] text-muted">Phím xóa sửa</div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-sm font-bold",
                      candidate.behavior.backspaces < 10 ? "text-warning" : "text-fg",
                    )}
                  >
                    {candidate.behavior.backspaces} phím
                  </div>
                </div>
              </div>

              <Callout
                tone={candidate.assessment.tone}
                icon={<BrainCircuit />}
                title={candidate.assessment.title}
              >
                {candidate.assessment.body}
              </Callout>
            </CardBody>
          </Card>

          {/* Cách tính điểm chi tiết từng chiều năng lực */}
          <Card>
            <CardHeader
              icon={<Calculator />}
              title="Phương pháp tính điểm 5 chiều năng lực"
              description="Minh bạch hóa tiêu chí chấm kỹ thuật phục vụ hội đồng phỏng vấn vòng sau"
            />
            <CardBody className="space-y-3">
              {candidate.radar.map((axis) => {
                const diff = axis.value - axis.benchmark;
                return (
                  <div
                    key={axis.label}
                    className="rounded-xl border border-line bg-surface p-3"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-fg">{axis.label}</span>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span
                          className={cn(
                            "text-[11px]",
                            diff >= 0 ? "text-success" : "text-danger",
                          )}
                        >
                          {diff >= 0 ? `+${diff}` : diff} so với TB
                        </span>
                        <span className="font-bold text-primary">{axis.value}/100</span>
                      </div>
                    </div>
                    <Progress
                      value={axis.value}
                      tone={axis.value >= 80 ? "primary" : axis.value >= 60 ? "info" : "warning"}
                      className="mb-2"
                    />
                    <div className="text-[11px] font-medium text-muted">
                      Công thức: <span className="text-fg/90">{axis.formula}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-subtle">{axis.reason}</div>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        </div>

        {/* Cột phải: Trình phát Code Playback & Mật độ gõ phím */}
        <div className="xl:col-span-7">
          <CodePlaybackPlayer
            key={candidate.id}
            candidate={candidate}
            onQuickCompare={visible.length > 1 ? handleQuickCompare : undefined}
          />
        </div>
      </div>
      </>}
    </>
  );
}
