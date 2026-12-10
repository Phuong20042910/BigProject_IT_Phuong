import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function SubmissionsView() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Bài nộp
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-fg">Lịch sử nộp bài</h1>
        <p className="mt-2 text-sm text-muted">
          Kết quả sẽ xuất hiện tại đây khi hệ thống lưu được các lượt nộp thật.
        </p>
      </div>

      <Card className="flex min-h-72 flex-col items-center justify-center px-6 py-10 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ClipboardList className="size-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-fg">Chưa có dữ liệu bài nộp thật</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Trang này trước đây hiển thị kết quả minh họa. Hiện chưa có API lịch sử bài nộp để tải
          kết quả từ máy chủ, nên không hiển thị các mã bài nộp, điểm số hay test case giả lập.
        </p>
        <Link href="/problems" className="mt-5">
          <Button variant="secondary">
            <ArrowLeft className="size-4" />
            Quay lại thư viện bài tập
          </Button>
        </Link>
      </Card>
    </div>
  );
}
