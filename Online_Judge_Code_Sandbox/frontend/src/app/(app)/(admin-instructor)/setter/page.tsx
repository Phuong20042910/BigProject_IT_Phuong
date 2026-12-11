"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Database,
  FileCheck2,
  FileClock,
  FilePenLine,
  FolderArchive,
  Globe,
  Lock,
  Plus,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import {
  Badge,
  DifficultyBadge,
  ProblemStatusBadge,
  type Tone,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, StatCard } from "@/components/ui/card";
import { Callout, PageHeader, Table } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { VISIBILITY_META } from "@/lib/mock/authoring";
import { PROBLEMS } from "@/lib/mock/problems";
import type {
  Difficulty,
  Problem,
  ProblemStatus,
  ProblemVisibility,
  ScoringType,
} from "@/lib/types";

type StatusFilter = "ALL" | ProblemStatus;

const VISIBILITY_TONE: Record<ProblemVisibility, Tone> = {
  GLOBAL_PUBLIC: "success",
  TENANT_PRIVATE: "info",
  CONTEST_ONLY: "warning",
};

const VISIBILITY_ICON: Record<ProblemVisibility, typeof Globe> = {
  GLOBAL_PUBLIC: Globe,
  TENANT_PRIVATE: Shield,
  CONTEST_ONLY: Lock,
};

export default function SetterDashboardPage() {
  return <DemoPage />;
}

function DemoPage() {
  return (
    <RoleGuard roles={["PS"]}>
      <SetterDashboardContent />
    </RoleGuard>
  );
}

function SetterDashboardContent() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [customProblems, setCustomProblems] = useState<Problem[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const seqRef = useRef(9);

  // State modal tạo đề nhanh
  const [newTitle, setNewTitle] = useState("");
  const [newDifficulty, setNewDifficulty] = useState<Difficulty>("MEDIUM");
  const [newScoring, setNewScoring] = useState<ScoringType>("IOI");
  const [newVisibility, setNewVisibility] = useState<ProblemVisibility>("CONTEST_ONLY");

  const allProblems = [...customProblems, ...PROBLEMS];
  const customIds = new Set(customProblems.map((p) => p.id));
  const filtered =
    statusFilter === "ALL"
      ? allProblems
      : allProblems.filter((p) => p.status === statusFilter);

  const draftCount = allProblems.filter((p) => p.status === "DRAFT").length;
  const reviewCount = allProblems.filter((p) => p.status === "IN_REVIEW").length;
  const approvedCount = allProblems.filter((p) => p.status === "APPROVED").length;
  const totalHiddenTests = allProblems.reduce((sum, p) => sum + p.hiddenTestCount, 0);

  function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) {
      toast({
        title: "Chưa nhập tên bài toán",
        description: "Vui lòng điền tiêu đề đề bài trước khi khởi tạo bản nháp.",
        tone: "warning",
      });
      return;
    }

    const num = seqRef.current++;
    const id = `P0${String(num).padStart(2, "0")}`;
    const created: Problem = {
      id,
      slug: `custom-problem-${num}`,
      title: clean,
      difficulty: newDifficulty,
      tags: ["Draft"],
      acceptanceRate: 0,
      timeLimitMs: 1000,
      memoryLimitMb: 256,
      scoringType: newScoring,
      visibility: newVisibility,
      status: "DRAFT",
      author: "TS. Trần Minh",
      statement: "Nhập nội dung đề bài tại đây...",
      inputSpec: "Đặc tả dữ liệu vào...",
      outputSpec: "Đặc tả dữ liệu ra...",
      constraints: "1 ≤ N ≤ 10⁵",
      samples: [{ input: "3\n1 2 3", output: "6" }],
      hiddenTestCount: 0,
    };

    setCustomProblems((prev) => [created, ...prev]);
    setStatusFilter("ALL");
    setCreateOpen(false);
    setNewTitle("");
    toast({
      title: `Đã tạo bản nháp đề bài ${id}`,
      description: `"${created.title}" đã sẵn sàng để tải bộ test lên MinIO/S3 và chạy Benchmark.`,
      tone: "success",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Không gian Giảng viên Ra đề (Problem Setter)"
        title="Ngân hàng Soạn đề & Quản lý Test Case"
        description="Quy trình ra đề chuẩn hóa 5 bước: Soạn Markdown → Thiết lập Subtask & Hệ số ngôn ngữ → Tải Test lên MinIO/S3 & Re-judge → Cấu hình Special Judge → Benchmark lời giải chuẩn trước khi gửi Hội đồng duyệt."
        actions={
          <>
            <Link href="/setter/P008">
              <Button variant="secondary">
                <FilePenLine className="size-4" />
                Tiếp tục nháp P008
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              ＋ Tạo đề mới
            </Button>
          </>
        }
      />

      {/* Thống kê tổng quan kho đề */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Đang soạn nháp (DRAFT)"
          value={draftCount}
          hint="Chưa chạy Benchmark hoặc chưa gửi duyệt"
          icon={<FilePenLine />}
          tone="default"
        />
        <StatCard
          label="Chờ Hội đồng duyệt (IN_REVIEW)"
          value={reviewCount}
          hint="Đang được Giám thị / Reviewer kiểm định"
          icon={<FileClock />}
          tone="warning"
        />
        <StatCard
          label="Đã phê duyệt (APPROVED)"
          value={approvedCount}
          hint="Sẵn sàng đưa vào kỳ thi & luyện tập"
          icon={<FileCheck2 />}
          tone="success"
        />
        <StatCard
          label="Tổng số Test ẩn trên S3"
          value={totalHiddenTests}
          hint="Lưu trữ bất biến kèm mã băm SHA-256"
          icon={<Database />}
          tone="info"
        />
      </div>

      {/* Bộ lọc theo trạng thái phê duyệt */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          items={[
            { value: "ALL", label: `Tất cả (${allProblems.length})` },
            { value: "DRAFT", label: `DRAFT (${draftCount})` },
            { value: "IN_REVIEW", label: `IN_REVIEW (${reviewCount})` },
            { value: "APPROVED", label: `APPROVED (${approvedCount})` },
          ]}
        />
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <FolderArchive className="size-3.5 text-primary" />
          Nhấp <b>Soạn sửa</b> trên bất kỳ bài nào để mở trình biên tập 5 bước
        </div>
      </div>

      {/* Bảng danh sách đề bài */}
      <Card>
        <Table>
          <thead>
            <tr>
              <th className="w-20">Mã bài</th>
              <th>Tiêu đề & Tác giả</th>
              <th>Trạng thái</th>
              <th>Phạm vi hiển thị (Visibility)</th>
              <th>Chế độ chấm</th>
              <th>Giới hạn & Test ẩn</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const isLocal = customIds.has(p.id);
              const VisIcon = VISIBILITY_ICON[p.visibility];
              const editorHref = isLocal ? "/setter/P008" : `/setter/${p.id}`;

              return (
                <tr key={p.id} className="transition-colors hover:bg-surface/60">
                  <td className="font-mono text-xs font-semibold text-primary">
                    {p.id}
                  </td>
                  <td>
                    <Link
                      href={editorHref}
                      className="font-medium text-fg transition-colors hover:text-primary"
                    >
                      {p.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <DifficultyBadge difficulty={p.difficulty} />
                      <span className="text-xs text-muted">· {p.author}</span>
                      {p.tags.map((t) => (
                        <Badge key={t} tone="neutral" className="text-[10px]">
                          {t}
                        </Badge>
                      ))}
                      {isLocal && <Badge tone="accent">Vừa tạo</Badge>}
                    </div>
                  </td>
                  <td>
                    <ProblemStatusBadge status={p.status} />
                  </td>
                  <td>
                    <Badge tone={VISIBILITY_TONE[p.visibility]}>
                      <VisIcon className="size-3" />
                      {VISIBILITY_META[p.visibility].badge}
                    </Badge>
                    <div className="mt-0.5 font-mono text-[10px] text-subtle">
                      {p.visibility}
                    </div>
                  </td>
                  <td>
                    <Badge tone={p.scoringType === "ACM_ICPC" ? "primary" : "info"}>
                      {p.scoringType === "ACM_ICPC" ? "ACM-ICPC" : "IOI · Subtask"}
                    </Badge>
                  </td>
                  <td>
                    <div className="font-mono text-xs text-fg">
                      {p.hiddenTestCount} test ẩn · {p.samples.length} mẫu
                    </div>
                    <div className="font-mono text-[11px] text-muted">
                      TL {(p.timeLimitMs / 1000).toFixed(1)}s · ML {p.memoryLimitMb} MB
                    </div>
                  </td>
                  <td className="text-right">
                    <Link href={editorHref}>
                      <Button size="sm" variant="secondary">
                        <FilePenLine className="size-3.5" />
                        Soạn sửa
                        <ArrowRight className="size-3.5" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <Callout tone="info" title="Kiểm soát chất lượng đề thi hai lớp (Two-person Rule)">
        Mọi đề bài mới tạo ở trạng thái <b>DRAFT</b> bắt buộc chạy đạt <b>Benchmark lời giải chuẩn</b> mới mở
        khóa nút gửi sang <b>IN_REVIEW</b> để Hội đồng chuyên môn độc lập phê duyệt thành <b>APPROVED</b>.
      </Callout>

      {/* Modal khởi tạo đề mới nhanh */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg animate-fade-in rounded-2xl border border-line-strong bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2 text-base font-semibold">
                <Sparkles className="size-4 text-primary" />
                Khởi tạo đề bài mới (DRAFT)
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-fg"
                aria-label="Đóng"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleQuickCreate} className="space-y-4 p-5">
              <div>
                <label className="label" htmlFor="new-prob-title">
                  Tiêu đề bài toán *
                </label>
                <input
                  id="new-prob-title"
                  className="input"
                  placeholder="VD: Đường đi ngắn nhất có điều kiện K cạnh"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="new-prob-diff">
                    Độ khó dự kiến
                  </label>
                  <select
                    id="new-prob-diff"
                    className="input"
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(e.target.value as Difficulty)}
                  >
                    <option value="EASY">Dễ (EASY)</option>
                    <option value="MEDIUM">Trung bình (MEDIUM)</option>
                    <option value="HARD">Khó (HARD)</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="new-prob-scoring">
                    Chế độ tính điểm
                  </label>
                  <select
                    id="new-prob-scoring"
                    className="input"
                    value={newScoring}
                    onChange={(e) => setNewScoring(e.target.value as ScoringType)}
                  >
                    <option value="IOI">IOI · Subtask (100đ)</option>
                    <option value="ACM_ICPC">ACM-ICPC (All-or-Nothing)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="new-prob-vis">
                  Phạm vi hiển thị ban đầu
                </label>
                <select
                  id="new-prob-vis"
                  className="input"
                  value={newVisibility}
                  onChange={(e) => setNewVisibility(e.target.value as ProblemVisibility)}
                >
                  <option value="CONTEST_ONLY">CONTEST_ONLY — Khóa riêng cho kỳ thi</option>
                  <option value="TENANT_PRIVATE">TENANT_PRIVATE — Nội bộ tổ chức</option>
                  <option value="GLOBAL_PUBLIC">GLOBAL_PUBLIC — Công khai toàn nền tảng</option>
                </select>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3">
                <Link
                  href="/setter/P008"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Hoặc mở ngay trình soạn 5 bước (P008) →
                </Link>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                    Hủy
                  </Button>
                  <Button type="submit" variant="primary">
                    Tạo bản nháp
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
