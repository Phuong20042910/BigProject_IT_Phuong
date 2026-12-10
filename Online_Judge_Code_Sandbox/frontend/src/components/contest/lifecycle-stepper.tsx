import { Check } from "lucide-react";
import { CONTEST_LIFECYCLE, type ContestStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const LIFECYCLE_META: Record<
  ContestStatus,
  { short: string; label: string; description: string }
> = {
  DRAFT: {
    short: "DRAFT",
    label: "Bản nháp",
    description: "Giảng viên chọn bộ đề, cấu hình luật tính điểm & giám sát. Ẩn với thí sinh.",
  },
  SCHEDULED: {
    short: "SCHEDULED",
    label: "Đã lên lịch",
    description: "Công bố lịch thi & cho phép thí sinh đăng ký; đề bài vẫn khóa kín trên S3.",
  },
  RUNNING: {
    short: "RUNNING",
    label: "Đang thi",
    description: "Mở đề tự động đúng giờ, nhận bài nộp vào hàng đợi ưu tiên CAO (Contest Queue).",
  },
  FROZEN: {
    short: "FROZEN",
    label: "Đóng băng BXH",
    description: "N phút cuối: thí sinh vẫn nộp bài nhưng kết quả trên BXH công khai chuyển thành dấu '?'.",
  },
  ENDED: {
    short: "ENDED",
    label: "Hết giờ",
    description: "Khóa cổng nộp bài tự động, tổng hợp nhật ký giám sát & chuẩn bị đối soát.",
  },
  CANCELLED: {
    short: "CANCELLED",
    label: "Đã hủy",
    description: "Kỳ thi đã bị hủy.",
  },
  SYSTEM_REJUDGE: {
    short: "REJUDGE",
    label: "Chấm đối soát",
    description: "Chạy lại bộ test chuẩn / quét đạo văn AST trước khi chốt bảng điểm.",
  },
  FINALIZED: {
    short: "FINALIZED",
    label: "Hoàn tất",
    description: "Mở băng toàn bộ (Resolver), công bố xếp hạng chính thức & xuất biên bản điểm.",
  },
};

export function ContestLifecycleStepper({
  status,
  compact = false,
}: {
  status: ContestStatus;
  compact?: boolean;
}) {
  const activeIdx = CONTEST_LIFECYCLE.indexOf(status);

  return (
    <div className="w-full overflow-x-auto py-1">
      <div className="flex min-w-[460px] items-center">
        {CONTEST_LIFECYCLE.map((step, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const meta = LIFECYCLE_META[step];

          return (
            <div key={step} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1" title={`${step} — ${meta.description}`}>
                <div
                  className={cn(
                    "flex items-center justify-center rounded-full border font-mono text-[10px] font-semibold transition-colors",
                    compact ? "size-5" : "size-6",
                    isDone && "border-success/40 bg-success/15 text-success",
                    isCurrent &&
                      (step === "FROZEN"
                        ? "border-warning bg-warning/20 text-warning ring-2 ring-warning/20"
                        : "border-primary bg-primary/20 text-primary ring-2 ring-primary/20"),
                    !isDone && !isCurrent && "border-line bg-surface text-subtle",
                  )}
                >
                  {isDone ? <Check className="size-3" /> : idx + 1}
                </div>
                <span
                  className={cn(
                    "font-mono text-[9px] tracking-tight whitespace-nowrap",
                    isCurrent ? "font-semibold text-fg" : isDone ? "text-muted" : "text-subtle",
                  )}
                >
                  {meta.short}
                </span>
              </div>
              {idx < CONTEST_LIFECYCLE.length - 1 && (
                <div
                  className={cn(
                    "mx-1 mb-3.5 h-px flex-1",
                    idx < activeIdx ? "bg-success/50" : "bg-line",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
