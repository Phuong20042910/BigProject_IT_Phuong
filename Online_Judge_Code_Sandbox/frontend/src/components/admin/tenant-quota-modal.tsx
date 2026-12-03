"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import type { PlatformTenantRecord } from "@/lib/mock/admin-data";
import { formatNumber } from "@/lib/utils";

export function TenantQuotaModal({
  tenant,
  onClose,
  onSave,
}: {
  tenant: PlatformTenantRecord;
  onClose: () => void;
  onSave: (updated: {
    plan: PlatformTenantRecord["plan"];
    submissionsLimit: number;
    aiTutorLimit: number;
    storageGbLimit: number;
  }) => void;
}) {
  const [plan, setPlan] = useState<PlatformTenantRecord["plan"]>(tenant.plan);
  const [submissionsLimit, setSubmissionsLimit] = useState<number>(tenant.submissionsLimit);
  const [aiTutorLimit, setAiTutorLimit] = useState<number>(tenant.aiTutorLimit);
  const [storageGbLimit, setStorageGbLimit] = useState<number>(tenant.storageGbLimit);

  const applyPreset = (nextPlan: PlatformTenantRecord["plan"]) => {
    setPlan(nextPlan);
    if (nextPlan === "Starter") {
      setSubmissionsLimit(15000);
      setAiTutorLimit(1500);
      setStorageGbLimit(10);
    } else if (nextPlan === "Pro") {
      setSubmissionsLimit(50000);
      setAiTutorLimit(5000);
      setStorageGbLimit(50);
    } else {
      setSubmissionsLimit(200000);
      setAiTutorLimit(25000);
      setStorageGbLimit(200);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      plan,
      submissionsLimit: Math.max(1000, submissionsLimit),
      aiTutorLimit: Math.max(0, aiTutorLimit),
      storageGbLimit: Math.max(1, storageGbLimit),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md animate-fade-in rounded-2xl border border-line-strong bg-card shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div
              className="flex size-8 items-center justify-center rounded-lg text-[10px] font-bold text-white"
              style={{ background: tenant.brandColor }}
            >
              {tenant.shortName}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-fg">
                Điều chỉnh Quota — {tenant.name}
              </h3>
              <p className="font-mono text-[11px] text-muted">
                PATCH /api/v1/admin/tenants/{tenant.id}/quota
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-subtle hover:bg-elevated hover:text-fg"
            aria-label="Đóng"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <span className="label">Gói thuê bao (Tự động điền mốc gợi ý)</span>
            <Segmented<PlatformTenantRecord["plan"]>
              value={plan}
              onChange={applyPreset}
              items={[
                { value: "Starter", label: "Starter" },
                { value: "Pro", label: "Pro" },
                { value: "Enterprise", label: "Enterprise" },
              ]}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="q-sub" className="font-medium text-muted">
                Lượt chấm bài tối đa / tháng
              </label>
              <span className="font-mono text-[11px] text-subtle">
                Đã dùng: {formatNumber(tenant.submissionsUsed)}
              </span>
            </div>
            <input
              id="q-sub"
              type="number"
              min={1000}
              step={1000}
              value={submissionsLimit}
              onChange={(e) => setSubmissionsLimit(Number(e.target.value))}
              className="input font-mono"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="q-ai" className="font-medium text-muted">
                Lượt hỏi AI Tutor / tháng
              </label>
              <span className="font-mono text-[11px] text-subtle">
                Đã dùng: {formatNumber(tenant.aiTutorUsed)}
              </span>
            </div>
            <input
              id="q-ai"
              type="number"
              min={0}
              step={500}
              value={aiTutorLimit}
              onChange={(e) => setAiTutorLimit(Number(e.target.value))}
              className="input font-mono"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="q-store" className="font-medium text-muted">
                Dung lượng lưu trữ Test Case (GB)
              </label>
              <span className="font-mono text-[11px] text-subtle">
                Đã dùng: {tenant.storageGbUsed} GB
              </span>
            </div>
            <input
              id="q-store"
              type="number"
              min={1}
              step={5}
              value={storageGbLimit}
              onChange={(e) => setStorageGbLimit(Number(e.target.value))}
              className="input font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              <SlidersHorizontal />
              Lưu hạn mức mới
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
