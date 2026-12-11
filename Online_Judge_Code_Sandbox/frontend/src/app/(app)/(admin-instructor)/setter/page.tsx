"use client";

import { APP_ENV } from "@/lib/config/env";
import { LiveScreen } from "@/components/live/live-workspace";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  AlertTriangle,
  Database,
  FileCheck2,
  FileClock,
  FilePenLine,
  FolderArchive,
  Globe,
  Lock,
  MoreHorizontal,
  Plus,
  Shield,
  Sparkles,
  Trash2,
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
import { problemsApi } from "@/lib/api/services/problems.api";
import type {
  AdminProblemListItem,
  Difficulty,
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
  const router = useRouter();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [allProblems, setAllProblems] = useState<AdminProblemListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openActionsId, setOpenActionsId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminProblemListItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!pendingDelete || deletingId === pendingDelete.id) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingDelete(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [deletingId, pendingDelete]);

  // State modal tạo đề nhanh
  const [newTitle, setNewTitle] = useState("");
  const [newDifficulty, setNewDifficulty] = useState<Difficulty>("MEDIUM");
  const [newScoring, setNewScoring] = useState<ScoringType>("IOI");
  const [newVisibility, setNewVisibility] = useState<ProblemVisibility>("CONTEST_ONLY");

  async function loadProblems() {
    setLoading(true);
    setLoadError(null);
    try {
      setAllProblems(await problemsApi.listAdmin());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Không thể tải danh sách đề từ database.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadProblems(); }, []);

  const filtered =
    statusFilter === "ALL"
      ? allProblems
      : allProblems.filter((p) => p.status === statusFilter);

  const draftCount = allProblems.filter((p) => p.status === "DRAFT").length;
  const reviewCount = allProblems.filter((p) => p.status === "IN_REVIEW").length;
  const approvedCount = allProblems.filter((p) => p.status === "APPROVED").length;
  const totalHiddenTests = allProblems.reduce((sum, p) => sum + p.testCases.filter((tc) => tc.visibility === "HIDDEN").length, 0);

  async function handleQuickCreate(e: React.FormEvent) {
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

    setCreating(true);
    try {
      const created = await problemsApi.createDraft({ title: clean, difficulty: newDifficulty, scoringType: newScoring, visibility: newVisibility });
      setCreateOpen(false);
      setNewTitle("");
      router.push(`/setter/${created.id}`);
    } catch (error) {
      toast({ title: "Không thể tạo đề", description: error instanceof Error ? error.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteDraft() {
    const problem = pendingDelete;
    if (!problem || problem.status !== "DRAFT") return;

    setDeletingId(problem.id);
    try {
      await problemsApi.deleteDraft(problem.id);
      setAllProblems((current) => current.filter((item) => item.id !== problem.id));
      setPendingDelete(null);
      toast({ title: "Đã xóa bản nháp", description: `Đề “${problem.title}” đã được xóa.`, tone: "success" });
    } catch (error) {
      toast({ title: "Không thể xóa đề", description: error instanceof Error ? error.message : "Đã xảy ra lỗi khi xóa đề.", tone: "danger" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Không gian Giảng viên Ra đề (Problem Setter)"
        title="Ngân hàng Soạn đề & Quản lý Test Case"
        description="Danh sách đề, trạng thái và số lượng test case được lấy từ database."
        actions={
          <>
            <Button variant="secondary" onClick={() => void loadProblems()} disabled={loading}>
              <Database className="size-4" />
              Tải lại dữ liệu
            </Button>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Tạo đề mới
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
          label="Tổng số Test ẩn trong database"
          value={totalHiddenTests}
          hint="Tổng hợp từ các TestCase của đề bài"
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
            { value: "PUBLISHED", label: `PUBLISHED (${allProblems.filter((p) => p.status === "PUBLISHED").length})` },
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
              <th className="w-20">ID</th>
              <th>Tiêu đề & Tác giả</th>
              <th>Trạng thái</th>
              <th>Phạm vi hiển thị (Visibility)</th>
              <th>Chế độ chấm</th>
              <th>Giới hạn & Test ẩn</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="py-8 text-center text-muted">Đang tải danh sách đề…</td></tr> : loadError ? <tr><td colSpan={7} className="py-8 text-center text-danger">{loadError}</td></tr> : filtered.length === 0 ? <tr><td colSpan={7} className="py-8 text-center text-muted">Chưa có đề bài nào trong database.</td></tr> : filtered.map((p) => {
              const VisIcon = VISIBILITY_ICON[p.visibility];
              const editorHref = `/setter/${p.id}`;

              return (
                <tr key={p.id} className="transition-colors hover:bg-surface/60">
                  <td className="font-mono text-xs font-semibold text-primary">
                    {p.id.slice(0, 8)}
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
                      <span className="text-xs text-muted">· {p.author?.fullName ?? "Chưa có tác giả"}</span>
                      {p.tags.map((t) => (
                        <Badge key={t} tone="neutral" className="text-[10px]">
                          {t}
                        </Badge>
                      ))}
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
                      {p.testCases.filter((tc) => tc.visibility === "HIDDEN").length} test ẩn · {p.testCases.filter((tc) => tc.visibility === "SAMPLE").length} mẫu
                    </div>
                    <div className="font-mono text-[11px] text-muted">
                      TL {(p.timeLimitMs / 1000).toFixed(1)}s · ML {p.memoryLimitMb} MB
                    </div>
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <Link href={editorHref}>
                        <Button size="sm" variant="secondary">
                          <FilePenLine className="size-3.5" />
                          Soạn sửa
                          <ArrowRight className="size-3.5" />
                        </Button>
                      </Link>
                      {p.status === "DRAFT" && (
                        <div className="relative">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setOpenActionsId((current) => current === p.id ? null : p.id)}
                            aria-label={`Thao tác khác cho ${p.title}`}
                            aria-haspopup="menu"
                            aria-expanded={openActionsId === p.id}
                            disabled={deletingId === p.id}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                          {openActionsId === p.id && (
                            <div role="menu" className="absolute right-0 z-20 mt-1 min-w-40 rounded-xl border border-line bg-card p-1.5 shadow-xl">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenActionsId(null);
                                  setPendingDelete(p);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:bg-danger/10 focus-visible:outline-none"
                              >
                                <Trash2 className="size-3.5" />
                                Xóa bản nháp
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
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
                <span className="text-xs text-muted">Đề mới sẽ được tạo trực tiếp trong database.</span>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                    Hủy
                  </Button>
                  <Button type="submit" variant="primary" disabled={creating}>
                    {creating ? "Đang lưu…" : "Tạo bản nháp"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && deletingId !== pendingDelete.id) setPendingDelete(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-draft-title"
            aria-describedby="delete-draft-description"
            className="w-full max-w-md animate-fade-in rounded-2xl border border-line-strong bg-card shadow-2xl"
          >
            <div className="flex gap-4 p-5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h2 id="delete-draft-title" className="text-base font-semibold text-fg">Xóa bản nháp?</h2>
                <p id="delete-draft-description" className="mt-2 text-sm leading-6 text-muted">
                  Bạn sắp xóa <span className="font-semibold text-fg">“{pendingDelete.title}”</span>. Thao tác này không thể hoàn tác.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
              <Button variant="secondary" onClick={() => setPendingDelete(null)} disabled={deletingId === pendingDelete.id}>
                Hủy
              </Button>
              <Button variant="danger" onClick={() => void handleDeleteDraft()} disabled={deletingId === pendingDelete.id}>
                <Trash2 className="size-4" />
                {deletingId === pendingDelete.id ? "Đang xóa…" : "Xóa bản nháp"}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
