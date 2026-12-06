"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Điểm gắn Sentry / Observability khi lên Production
    console.error("[AppErrorBoundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md border-danger/40">
        <CardBody className="space-y-4 p-6 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/15 text-danger">
            <AlertTriangle className="size-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Đã xảy ra sự cố hiển thị</h2>
            <p className="text-xs leading-relaxed text-muted">
              Hệ thống đã ghi nhận lỗi cục bộ ở màn hình này. Bạn có thể thử tải lại hoặc quay về trang chính.
            </p>
            {error.digest && (
              <p className="font-mono text-[11px] text-subtle">Mã lỗi: {error.digest}</p>
            )}
          </div>
          <div className="flex justify-center gap-2 pt-2">
            <Button variant="primary" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" />
              Thử lại
            </Button>
            <Link href="/problems">
              <Button variant="outline" size="sm">
                <Home className="size-3.5" />
                Về trang chính
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
