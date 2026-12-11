"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, ClipboardCheck, Eye, Globe2, LoaderCircle, RotateCw, X } from "lucide-react";
import { Badge, DifficultyBadge, ProblemStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { problemsApi, type AdminProblemDetailResponse } from "@/lib/api/services/problems.api";
import { VisibilityRequests } from "@/components/review/visibility-requests";
import type { AdminProblemListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const REVIEW_CHECKLIST = [
  "Đề bài, Input / Output và ràng buộc được diễn đạt rõ ràng, nhất quán.",
  "Đã xem test mẫu và các test ẩn, bao gồm những trường hợp biên quan trọng.",
  "Giới hạn thời gian, bộ nhớ và chế độ chấm phù hợp với yêu cầu bài toán.",
  "Lời giải chuẩn đã được xác minh tự động trên bộ test hiện có.",
];

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Không thể tải dữ liệu từ máy chủ.";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Không có thời gian"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-xl border border-line bg-surface p-4">
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {children}
    </section>
  );
}

export function ReviewWorkspace() {
  const { toast } = useToast();
  const [items, setItems] = useState<AdminProblemListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminProblemDetailResponse | null>(null);
  const [viewingDetail, setViewingDetail] = useState(false);
  const [viewingVisibilityRequests, setViewingVisibilityRequests] = useState(false);
  const [checksByProblem, setChecksByProblem] = useState<Record<string, boolean[]>>({});
  const [comment, setComment] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshQueue = useCallback(async (preferredId?: string | null) => {
    setLoadingList(true);
    setLoadError(null);
    try {
      const pending = await problemsApi.listAdmin("IN_REVIEW");
      setItems(pending);
      setSelectedId((current) => {
        const requested = preferredId ?? current;
        return pending.some((item) => item.id === requested)
          ? requested
          : pending[0]?.id ?? null;
      });
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  useEffect(() => {
    if (!selectedId || !viewingDetail) {
      setDetail(null);
      setComment("");
      return;
    }

    let active = true;
    setLoadingDetail(true);
    setDetail(null);
    setComment("");
    problemsApi.getAdmin(selectedId)
      .then((result) => {
        if (active) setDetail(result);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => { active = false; };
  }, [selectedId, viewingDetail]);

  const checks = selectedId ? checksByProblem[selectedId] ?? REVIEW_CHECKLIST.map(() => false) : [];
  const allChecked = checks.length === REVIEW_CHECKLIST.length && checks.every(Boolean);
  const sampleCount = detail?.testCases.filter((test) => test.visibility === "SAMPLE").length ?? 0;
  const hiddenCount = detail?.testCases.filter((test) => test.visibility === "HIDDEN").length ?? 0;
  const subtaskScore = detail?.subtasks.reduce((sum, subtask) => sum + subtask.maxScore, 0) ?? 0;
  const activeSummary = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  function toggleCheck(index: number) {
    if (!selectedId) return;
    setChecksByProblem((previous) => {
      const current = previous[selectedId] ?? REVIEW_CHECKLIST.map(() => false);
      return { ...previous, [selectedId]: current.map((value, i) => i === index ? !value : value) };
    });
  }

  async function submitDecision(decision: "APPROVE" | "REJECT") {
    if (!selectedId || !detail || savingDecision) return;
    if (decision === "APPROVE" && !allChecked) {
      toast({ title: "Cần hoàn thành checklist kiểm định", description: "Xác nhận đủ các mục sau khi đã xem nội dung đề.", tone: "warning" });
      return;
    }
    if (decision === "APPROVE" && !detail.isVerified) {
      toast({ title: "Lời giải chuẩn chưa được xác minh", description: "Tác giả cần chạy xác minh lời giải thành công trước khi Hội đồng duyệt.", tone: "warning" });
      return;
    }
    if (decision === "REJECT" && !comment.trim()) {
      toast({ title: "Cần nêu lý do trả lại", description: "Nhập nhận xét để tác giả biết nội dung cần chỉnh sửa.", tone: "warning" });
      return;
    }

    setSavingDecision(true);
    try {
      await problemsApi.review(selectedId, { decision, comment: comment.trim() || undefined });
      toast({
        title: decision === "APPROVE" ? "Đã phê duyệt đề" : "Đã trả đề để chỉnh sửa",
        description: `Trạng thái của “${detail.title}” đã được cập nhật trong database.`,
        tone: decision === "APPROVE" ? "success" : "info",
      });
      setChecksByProblem((previous) => {
        const next = { ...previous };
        delete next[selectedId];
        return next;
      });
      setViewingDetail(false);
      await refreshQueue();
    } catch (error) {
      toast({ title: "Không thể lưu quyết định", description: errorMessage(error), tone: "danger" });
    } finally {
      setSavingDecision(false);
    }
  }

  if (viewingVisibilityRequests) {
    return <VisibilityRequests onBack={() => setViewingVisibilityRequests(false)} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hội đồng Chuyên môn & Giám thị (Problem Reviewer)"
        title="Kiểm định & Phê duyệt Đề thi"
        description="Hàng đợi chỉ gồm đề đang chờ Hội đồng duyệt. Mở từng đề để xem nội dung và đưa ra quyết định."
        actions={<Button variant="outline" onClick={() => setViewingVisibilityRequests(true)}><Globe2 /> Yêu cầu công khai</Button>}
      />

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
          <span>{loadError}</span>
          <Button size="sm" onClick={() => void refreshQueue(selectedId)}><RotateCw /> Tải lại</Button>
        </div>
      )}

      <div className={cn("grid grid-cols-1 gap-5", viewingDetail ? "" : "lg:grid-cols-12")}>
        {!viewingDetail && <div className="space-y-4 lg:col-span-12">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold tracking-wide text-muted uppercase">Hàng đợi chờ duyệt ({items.length})</span>
            <Button size="sm" variant="ghost" onClick={() => void refreshQueue(selectedId)} disabled={loadingList} aria-label="Tải lại hàng đợi">
              <RotateCw className={cn(loadingList && "animate-spin")} />
            </Button>
          </div>

          {loadingList && items.length === 0 ? (
            <Card><CardBody className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đang tải đề từ database…</CardBody></Card>
          ) : items.length === 0 ? (
            <Card><CardBody className="space-y-2 text-sm text-muted">
              <div className="font-semibold text-fg">Không có đề đang chờ duyệt</div>
              <p>Các đề được gửi từ trang ra đề sẽ xuất hiện ở đây khi trạng thái chuyển thành IN_REVIEW.</p>
            </CardBody></Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <Card key={item.id} className="flex flex-col transition-colors hover:border-line-strong">
                  <CardBody className="flex h-full flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-primary">{item.id.slice(0, 8)}</span>
                      <ProblemStatusBadge status={item.status} />
                    </div>
                    <div className="text-sm font-semibold text-fg">{item.title}</div>
                    <div className="text-xs text-muted">{item.author?.fullName ?? "Tác giả không xác định"}</div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DifficultyBadge difficulty={item.difficulty} />
                      <Badge tone={item.scoringType === "ACM_ICPC" ? "primary" : "info"}>{item.scoringType === "ACM_ICPC" ? "ACM" : "IOI · Subtask"}</Badge>
                      <Badge tone="neutral">{item.testCases.filter((test) => test.visibility === "HIDDEN").length} test ẩn</Badge>
                    </div>
                    <div className="flex-1 text-[11px] text-muted">{item._count.testCases} test · {item._count.subtasks} subtask · TL {item.timeLimitMs} ms · ML {item.memoryLimitMb} MB<br />Cập nhật {formatDate(item.updatedAt)}</div>
                    <Button className="w-full" onClick={() => { setSelectedId(item.id); setViewingDetail(true); }}>
                      <Eye /> Xem chi tiết
                    </Button>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
        }

        {viewingDetail && <div className="space-y-5 lg:col-span-12">
          <Button variant="outline" onClick={() => setViewingDetail(false)}>
            <ArrowLeft /> Quay lại danh sách đề chờ duyệt
          </Button>
          {loadingDetail ? (
            <Card><CardBody className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đang tải nội dung đề…</CardBody></Card>
          ) : !detail ? (
            <Card><CardBody className="text-sm text-muted">Chọn một đề trong hàng đợi để xem nội dung và xử lý.</CardBody></Card>
          ) : (
            <>
              <Card className="border-line-strong">
                <CardHeader
                  icon={<ClipboardCheck />}
                  title={<div className="flex flex-wrap items-center gap-2"><span className="font-mono text-primary">{detail.id.slice(0, 8)}</span><span>— {detail.title}</span><ProblemStatusBadge status={detail.status} /></div>}
                  description={`Tác giả: ${detail.author?.fullName ?? "Không xác định"}${detail.author?.email ? ` (${detail.author.email})` : ""} · Cập nhật ${formatDate(activeSummary?.updatedAt ?? "")}`}
                />
                <CardBody className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Time limit</div><div className="mt-1 font-mono font-semibold">{detail.timeLimitMs} ms</div></div>
                    <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Memory limit</div><div className="mt-1 font-mono font-semibold">{detail.memoryLimitMb} MB</div></div>
                    <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Test mẫu / ẩn</div><div className="mt-1 font-mono font-semibold">{sampleCount} / {hiddenCount}</div></div>
                    <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Lời giải chuẩn</div><div className={cn("mt-1 font-semibold", detail.isVerified ? "text-success" : "text-warning")}>{detail.isVerified ? `Đã xác minh${detail.referenceLanguage ? ` · ${detail.referenceLanguage}` : ""}` : "Chưa xác minh"}</div></div>
                  </div>
                  <div className="flex flex-wrap gap-2"><DifficultyBadge difficulty={detail.difficulty} /><Badge tone="primary">{detail.scoringType}</Badge><Badge tone="neutral">{detail.visibility}</Badge>{detail.tags.map((tag) => <Badge key={tag} tone="info">{tag}</Badge>)}</div>
                  {!detail.isVerified && <div className="flex gap-2 rounded-xl border border-warning/35 bg-warning/10 p-3 text-sm text-warning"><AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>Lời giải chuẩn chưa được xác minh. Theo quy trình, đề cần vượt qua xác minh trước khi Hội đồng phê duyệt.</span></div>}

                  <DetailSection title="Nội dung đề bài">
                    <div className="max-h-72 overflow-auto whitespace-pre-wrap text-sm leading-relaxed text-muted">{detail.statement}</div>
                  </DetailSection>
                  <div className="grid gap-4 md:grid-cols-2">
                    <DetailSection title="Input"><div className="whitespace-pre-wrap text-sm text-muted">{detail.inputDescription}</div></DetailSection>
                    <DetailSection title="Output"><div className="whitespace-pre-wrap text-sm text-muted">{detail.outputDescription}</div></DetailSection>
                  </div>
                  <DetailSection title="Ràng buộc"><div className="whitespace-pre-wrap font-mono text-sm text-muted">{detail.constraints}</div></DetailSection>
                  <DetailSection title={`Test case đã lưu (${detail.testCases.length})`}>
                    {detail.testCases.length === 0 ? <p className="text-sm text-muted">Đề chưa có test case.</p> : (
                      <div className="max-h-[32rem] space-y-3 overflow-y-auto pr-1">
                        {detail.testCases.slice().sort((a, b) => a.orderIndex - b.orderIndex).map((test, index) => (
                          <div key={test.id} className="rounded-lg border border-line bg-card p-3">
                            <div className="mb-2 flex items-center justify-between gap-2"><span className="font-mono text-xs font-semibold">Test #{index + 1}</span><Badge tone={test.visibility === "SAMPLE" ? "primary" : "neutral"}>{test.visibility === "SAMPLE" ? "Mẫu" : "Ẩn"}</Badge></div>
                            <div className="grid gap-3 md:grid-cols-2">
                              <div><div className="mb-1 text-[11px] text-muted">Input</div><pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-bg p-2 font-mono text-xs">{test.input}</pre></div>
                              <div><div className="mb-1 text-[11px] text-muted">Output</div><pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-bg p-2 font-mono text-xs">{test.output}</pre></div>
                            </div>
                            {test.explanation && <p className="mt-2 text-xs text-muted">Giải thích: {test.explanation}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </DetailSection>
                  {detail.subtasks.length > 0 && <DetailSection title={`Subtask (${subtaskScore} / 100 điểm)`}>
                    <div className="space-y-2">{detail.subtasks.slice().sort((a, b) => a.orderIndex - b.orderIndex).map((subtask, index) => <div key={subtask.id} className="rounded-lg border border-line bg-card p-3 text-sm"><div className="flex justify-between gap-3"><span className="font-medium">#{index + 1} · {subtask.name}</span><span className="font-mono">{subtask.maxScore} điểm</span></div><p className="mt-1 whitespace-pre-wrap text-xs text-muted">{subtask.constraintsNote}</p></div>)}</div>
                  </DetailSection>}
                  {detail.reviewComment && <div className="rounded-xl border border-warning/30 bg-warning/8 p-3 text-sm"><div className="font-semibold text-warning">Nhận xét lần duyệt trước</div><p className="mt-1 whitespace-pre-wrap text-muted">{detail.reviewComment}</p></div>}
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Checklist kiểm định của Hội đồng" description="Các dấu chọn này chỉ áp dụng trong phiên hiện tại; quyết định và nhận xét mới được lưu vào database." />
                <CardBody className="space-y-2">
                  {REVIEW_CHECKLIST.map((label, index) => <label key={label} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-xs", checks[index] ? "border-success/30 bg-success/8 text-fg" : "border-line bg-card text-muted hover:border-line-strong")}>
                    <input type="checkbox" checked={checks[index] ?? false} onChange={() => toggleCheck(index)} className="mt-0.5 size-4 accent-primary" />
                    <span className="leading-relaxed">{label}</span>
                  </label>)}
                  <div className="space-y-3 border-t border-line pt-4">
                    <label htmlFor="reviewer-comment" className="label">Nhận xét / lý do trả lại</label>
                    <textarea id="reviewer-comment" rows={3} maxLength={2000} className="input text-sm" placeholder="Bắt buộc khi trả đề để chỉnh sửa; có thể để trống khi duyệt." value={comment} onChange={(event) => setComment(event.target.value)} />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button variant="danger" onClick={() => void submitDecision("REJECT")} disabled={savingDecision || detail.status !== "IN_REVIEW"}>
                        {savingDecision ? <LoaderCircle className="animate-spin" /> : <X />} Trả lại chỉnh sửa
                      </Button>
                      <Button variant="success" onClick={() => void submitDecision("APPROVE")} disabled={savingDecision || detail.status !== "IN_REVIEW" || !detail.isVerified || !allChecked}>
                        {savingDecision ? <LoaderCircle className="animate-spin" /> : <Check />} Phê duyệt đề
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </>
          )}
        </div>}
      </div>
    </div>
  );
}
