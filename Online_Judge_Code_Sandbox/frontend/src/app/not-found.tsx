import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="font-mono text-6xl font-bold text-primary">404</div>
      <h1 className="text-lg font-semibold">Không tìm thấy trang</h1>
      <p className="max-w-sm text-sm text-muted">Đường dẫn không tồn tại hoặc tài nguyên đã bị xoá khỏi tenant hiện tại.</p>
      <Link
        href="/problems"
        className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:bg-primary/90"
      >
        Về trang bài tập
      </Link>
    </div>
  );
}
