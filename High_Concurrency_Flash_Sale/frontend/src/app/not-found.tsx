import Link from "next/link";
import { Sparkles, Ticket } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center space-y-5">
      <div className="rounded-full bg-gradient-to-r from-[#ff2e55]/20 to-[#8b5cf6]/20 px-4 py-1.5 font-mono text-xs font-bold text-[#ff3b5c] ring-1 ring-[#ff3b5c]/30">
        HTTP 404 · ROUTE NOT FOUND
      </div>
      <h1 className="font-display text-4xl font-black text-fg">
        Khu Vực Săn Vé Này Không Tồn Tại!
      </h1>
      <p className="text-sm text-muted">
        Có vẻ đường dẫn đã thay đổi hoặc sự kiện đã kết thúc phiên mở bán. Hãy quay lại sảnh chính để tiếp tục săn vé & Flash Sale nhé!
      </p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="btn-shimmer inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff2e55] via-[#ff6b2c] to-[#ffb800] px-6 py-3.5 text-sm font-black text-white shadow-lg"
        >
          <Sparkles className="size-4" />
          Về Trang Chủ Siêu Sale
        </Link>
        <Link
          href="/events"
          className="inline-flex items-center gap-2 rounded-2xl border border-line-strong bg-elevated px-5 py-3.5 text-sm font-bold text-fg"
        >
          <Ticket className="size-4 text-fuchsia-400" />
          Xem Concert
        </Link>
      </div>
    </div>
  );
}
