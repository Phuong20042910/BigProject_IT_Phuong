"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Eye, Globe2, LoaderCircle, RotateCw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { problemsApi, type PublicVisibilityRequestDetail, type PublicVisibilityRequestListItem } from "@/lib/api/services/problems.api";

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function VisibilityRequests({ onBack }: { onBack: () => void }) {
  const { toast } = useToast();
  const [requests, setRequests] = useState<PublicVisibilityRequestListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [requestDetail, setRequestDetail] = useState<PublicVisibilityRequestDetail | null>(null);
  const [viewingDetail, setViewingDetail] = useState(false);
  const [reviewComment, setReviewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await problemsApi.listPublicVisibilityRequests();
      setRequests(rows);
      setSelectedId((current) => rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null);
      if (!rows.length) setViewingDetail(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải yêu cầu công khai.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!viewingDetail || !selectedId) {
      setRequestDetail(null);
      setReviewComment("");
      return;
    }
    let active = true;
    setLoadingDetail(true);
    setRequestDetail(null);
    problemsApi.getPublicVisibilityRequest(selectedId)
      .then((detail) => { if (active) setRequestDetail(detail); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Không thể tải chi tiết yêu cầu."); })
      .finally(() => { if (active) setLoadingDetail(false); });
    return () => { active = false; };
  }, [selectedId, viewingDetail]);

  const selected = requests.find((request) => request.id === selectedId) ?? null;

  async function decide(decision: "APPROVE" | "REJECT") {
    if (!requestDetail || saving) return;
    if (decision === "REJECT" && !reviewComment.trim()) {
      toast({ title: "Cần ghi lý do từ chối", description: "Lý do sẽ được lưu và hiển thị cho người ra đề.", tone: "warning" });
      return;
    }
    setSaving(true);
    try {
      await problemsApi.reviewPublicVisibilityRequest(requestDetail.id, { decision, comment: reviewComment.trim() || undefined });
      toast({
        title: decision === "APPROVE" ? "Đã chuyển đề sang GLOBAL_PUBLIC" : "Đã từ chối yêu cầu công khai",
        description: decision === "APPROVE" ? "Phạm vi đề đã được cập nhật trong database." : "Đề vẫn giữ phạm vi TENANT_PRIVATE.",
        tone: decision === "APPROVE" ? "success" : "info",
      });
      setViewingDetail(false);
      setReviewComment("");
      await refresh();
    } catch (cause) {
      toast({ title: "Không thể xử lý yêu cầu", description: cause instanceof Error ? cause.message : "Lỗi kết nối database.", tone: "danger" });
    } finally {
      setSaving(false);
    }
  }

  const detail = requestDetail;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hội đồng Chuyên môn & Giám thị"
        title="Yêu cầu chuyển đề sang công khai"
        description="Chỉ khi Hội đồng chấp thuận, phạm vi mới đổi từ TENANT_PRIVATE sang GLOBAL_PUBLIC."
        actions={<Button variant="outline" onClick={onBack}><ArrowLeft /> Quay lại duyệt đề</Button>}
      />

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger"><span>{error}</span><Button size="sm" onClick={() => void refresh()}><RotateCw /> Tải lại</Button></div>}

      {!viewingDetail ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Đang chờ xử lý ({requests.length})</h2>
            <Button size="sm" variant="ghost" onClick={() => void refresh()} disabled={loading} aria-label="Tải lại yêu cầu"><RotateCw className={loading ? "animate-spin" : ""} /></Button>
          </div>
          {loading && requests.length === 0 ? <Card><CardBody className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đang tải yêu cầu…</CardBody></Card>
            : requests.length === 0 ? <Card><CardBody className="space-y-1 text-sm text-muted"><div className="font-semibold text-fg">Không có yêu cầu công khai đang chờ</div><p>Yêu cầu do người ra đề gửi sẽ xuất hiện ở đây.</p></CardBody></Card>
              : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{requests.map((request) => <Card key={request.id} className="flex flex-col"><CardBody className="flex h-full flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs text-primary">{request.problem.id.slice(0, 8)}</span><Badge tone="warning">Chờ Hội đồng</Badge></div>
                <div className="text-sm font-semibold">{request.problem.title}</div>
                <div className="text-xs text-muted">Gửi bởi {request.requester.fullName} · {displayDate(request.createdAt)}</div>
                <div className="flex-1 rounded-lg border border-line bg-surface p-3 text-xs leading-relaxed text-muted">{request.requestComment}</div>
                <Button className="w-full" onClick={() => { setSelectedId(request.id); setViewingDetail(true); }}><Eye /> Xem yêu cầu</Button>
              </CardBody></Card>)}</div>}
        </section>
      ) : viewingDetail && loadingDetail ? (
        <div className="space-y-4"><Button variant="outline" onClick={() => setViewingDetail(false)}><ArrowLeft /> Quay lại danh sách yêu cầu</Button><Card><CardBody className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" /> Đang tải chi tiết yêu cầu…</CardBody></Card></div>
      ) : viewingDetail && detail ? (
        <div className="space-y-5">
          <Button variant="outline" onClick={() => setViewingDetail(false)}><ArrowLeft /> Quay lại danh sách yêu cầu</Button>
          <Card>
            <CardHeader icon={<Globe2 />} title={<div className="flex flex-wrap items-center gap-2"><span>{detail.problem.title}</span><Badge tone="warning">Đang chờ công khai</Badge></div>} description={`Đề ${detail.problem.id.slice(0, 8)} · Người gửi: ${detail.requester.fullName} (${detail.requester.email}) · ${displayDate(detail.createdAt)}`} />
            <CardBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Trạng thái nội dung</div><div className="mt-1 font-semibold">{detail.problem.status}</div></div>
                <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Phạm vi hiện tại</div><div className="mt-1 font-semibold">{detail.problem.visibility}</div></div>
                <div className="rounded-xl border border-line bg-surface p-3"><div className="text-xs text-muted">Chế độ chấm</div><div className="mt-1 font-semibold">{detail.problem.scoringType}</div></div>
              </div>
              <section className="space-y-2 rounded-xl border border-line bg-surface p-4"><h3 className="text-sm font-semibold">Lý do đề nghị công khai</h3><p className="whitespace-pre-wrap text-sm text-muted">{detail.requestComment}</p></section>
              <section className="space-y-2 rounded-xl border border-line bg-surface p-4"><h3 className="text-sm font-semibold">Nội dung đề</h3><div className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{detail.problem.statement}</div></section>
              <div className="grid gap-4 md:grid-cols-2">
                <section className="space-y-2 rounded-xl border border-line bg-surface p-4"><h3 className="text-sm font-semibold">Input</h3><p className="whitespace-pre-wrap text-sm text-muted">{detail.problem.inputDescription}</p></section>
                <section className="space-y-2 rounded-xl border border-line bg-surface p-4"><h3 className="text-sm font-semibold">Output</h3><p className="whitespace-pre-wrap text-sm text-muted">{detail.problem.outputDescription}</p></section>
              </div>
              <section className="space-y-2 rounded-xl border border-line bg-surface p-4"><h3 className="text-sm font-semibold">Ràng buộc</h3><p className="whitespace-pre-wrap font-mono text-sm text-muted">{detail.problem.constraints}</p></section>
              <div className="flex flex-wrap gap-2 text-xs"><Badge tone="primary">{detail.problem.difficulty}</Badge><Badge tone="neutral">{detail.problem.testCases.length} test case</Badge><Badge tone={detail.problem.isVerified ? "success" : "warning"}>{detail.problem.isVerified ? "Lời giải đã xác minh" : "Chưa xác minh"}</Badge>{detail.problem.tags.map((tag) => <Badge key={tag} tone="info">{tag}</Badge>)}</div>
              <div className="space-y-3 border-t border-line pt-4">
                <label htmlFor="visibility-review-comment" className="label">Nhận xét của Hội đồng</label>
                <textarea id="visibility-review-comment" rows={3} maxLength={2000} className="input text-sm" placeholder="Bắt buộc nếu từ chối; có thể ghi chú khi chấp thuận." value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="danger" onClick={() => void decide("REJECT")} disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <X />} Từ chối, giữ nội bộ</Button>
                  <Button variant="success" onClick={() => void decide("APPROVE")} disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Check />} Chấp thuận công khai</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : <Card><CardBody className="text-sm text-muted">Yêu cầu này không còn trong hàng đợi chờ xử lý.</CardBody></Card>}
    </div>
  );
}
