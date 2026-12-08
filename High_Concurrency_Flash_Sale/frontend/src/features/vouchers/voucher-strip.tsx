import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Ticket } from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { voucherStatus } from "@/features/vouchers/demo-vouchers";
import { formatVND } from "@/lib/utils";

export function VoucherStrip() {
  const { vouchers, orders } = useFlash();
  const [now, setNow] = useState(0);
  const [copyResult, setCopyResult] = useState<{ code: string; copied: boolean } | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const offers = vouchers.filter((voucher) => {
    const status = voucherStatus(voucher, orders, now);
    return voucher.published && !status.expired && status.remaining > 0;
  });
  if (!offers.length) return null;

  const visibleResult = offers.some((voucher) => voucher.code === copyResult?.code) ? copyResult : null;

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyResult({ code, copied: true });
    } catch {
      setCopyResult({ code, copied: false });
    }
  }

  return (
    <section aria-labelledby="home-vouchers-title" className="mx-auto max-w-7xl px-4">
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="home-vouchers-title" className="flex items-center gap-2 font-bold text-fg">
            <Ticket aria-hidden="true" className="size-5 text-offer" /> Voucher đang mở
          </h2>
          <Link href="/flash-sale" className="text-sm font-semibold text-accent">Xem ưu đãi</Link>
        </div>
        <ul className="flex snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain pb-1">
          {offers.map((voucher) => {
            const copied = visibleResult?.code === voucher.code && visibleResult.copied;
            return (
              <li key={voucher.code} className="flex w-full shrink-0 snap-start flex-wrap items-center justify-between gap-3 rounded-xl bg-sale/5 px-4 py-3 sm:w-auto sm:min-w-80">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-fg">{voucher.headline}</p>
                  <p className="mt-1 text-xs text-muted">Mã <strong className="text-offer">{voucher.code}</strong> · {voucher.minimum ? `Đơn từ ${formatVND(voucher.minimum)}` : "Áp dụng mọi giá trị đơn"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(voucher.code)}
                  className={`motion-press inline-flex min-w-32 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${copied ? "border-success/30 bg-success/8 text-success" : "border-line bg-surface text-accent hover:bg-accent/8"}`}
                >
                  {copied ? <Check aria-hidden="true" className="voucher-feedback size-4" /> : <Copy aria-hidden="true" className="size-4" />}
                  {copied ? "Đã sao chép" : "Sao chép mã"}
                </button>
              </li>
            );
          })}
        </ul>
        <p role="status" className={visibleResult && !visibleResult.copied ? "mt-2 text-xs text-muted" : "sr-only"}>
          {visibleResult?.copied
            ? `Đã sao chép mã ${visibleResult.code}.`
            : visibleResult && `Hãy sao chép thủ công mã ${visibleResult.code} để dùng khi thanh toán.`}
        </p>
      </div>
    </section>
  );
}
