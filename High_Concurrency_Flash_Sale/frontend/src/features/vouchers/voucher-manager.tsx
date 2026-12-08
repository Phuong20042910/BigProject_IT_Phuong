import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useFlash } from "@/context/flash-context";
import { voucherStatus } from "@/features/vouchers/demo-vouchers";
import { formatVND } from "@/lib/utils";

const inputClass = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-fg";

export function VoucherManager() {
  const { user, orders, vouchers, createVoucher, setVoucherPublished } = useFlash();
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  if (user?.role !== "ORGANIZER_ADMIN") {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-xl font-bold text-fg">Voucher và quảng bá</h2>
        <p className="mt-2 text-sm text-muted">
          <Link href="/login" className="font-semibold text-accent">Đăng nhập bằng tài khoản Quản trị Sự kiện demo</Link>
          {" "}để tạo và xuất bản voucher.
        </p>
      </section>
    );
  }

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const code = String(fields.get("code")).trim().toUpperCase();
    const headline = String(fields.get("headline")).trim();
    const discount = Number(fields.get("discount"));
    const minimum = Number(fields.get("minimum"));
    const limit = Number(fields.get("limit"));
    const expires = String(fields.get("expires") ?? "");
    const now = Date.now();
    const endsAt = expires ? new Date(expires).getTime() : null;
    const invalidNumbers = ![discount, minimum, limit].every(Number.isSafeInteger) || discount < 1 || minimum < 0 || limit < 1;

    if (!/^[A-Z0-9][A-Z0-9-]{2,19}$/.test(code) || !headline || invalidNumbers) {
      setError(true);
      setMessage("Kiểm tra mã (3–20 ký tự chữ, số hoặc gạch ngang), tiêu đề và các giá trị số.");
      return;
    }
    if (vouchers.some((voucher) => voucher.code === code) || (endsAt !== null && (!Number.isFinite(endsAt) || endsAt <= now))) {
      setError(true);
      setMessage("Mã phải là duy nhất và thời điểm hết hạn phải nằm trong tương lai.");
      return;
    }

    createVoucher({ code, headline, discount, minimum, limit, endsAt });
    form.reset();
    setError(false);
    setMessage(`Đã tạo mã ${code}. Chọn Xuất bản để hiển thị trên trang chủ.`);
  }

  return (
    <section aria-labelledby="voucher-manager-title" className="space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-7">
      <div>
        <h2 id="voucher-manager-title" className="text-xl font-bold text-fg">Voucher và quảng bá</h2>
        <p className="mt-1 text-sm text-muted">Tạo mã giảm giá, sau đó chọn mã được quảng bá trên trang chủ.</p>
      </div>
      <form onSubmit={handleCreate} className="grid gap-4 rounded-xl border border-line p-4 text-sm font-medium sm:grid-cols-2 lg:grid-cols-3">
        <label>Mã voucher<input name="code" className={inputClass} placeholder="LIVE75K" required maxLength={20} /></label>
        <label className="lg:col-span-2">Tiêu đề quảng bá<input name="headline" className={inputClass} placeholder="Giảm 75.000đ khi đặt vé" required maxLength={100} /></label>
        <label>Mức giảm (đ)<input name="discount" className={inputClass} type="number" min={1} step={1} required /></label>
        <label>Đơn tối thiểu (đ)<input name="minimum" className={inputClass} type="number" min={0} step={1} defaultValue={0} required /></label>
        <label>Số lượt sử dụng<input name="limit" className={inputClass} type="number" min={1} step={1} defaultValue={10} required /></label>
        <label>Hết hạn (giờ địa phương)<input name="expires" className={inputClass} type="datetime-local" /></label>
        <div className="flex items-end">
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">Tạo voucher</button>
        </div>
      </form>
      {message && <p role={error ? "alert" : "status"} className={error ? "text-sm text-danger" : "text-sm text-success"}>{message}</p>}
      <ul className="divide-y divide-line">
        {vouchers.map((voucher) => {
          const { expired, remaining } = voucherStatus(voucher, orders, Date.now());
          return (
            <li key={voucher.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="break-words font-semibold text-fg">{voucher.code} · {voucher.headline}</p>
                <p className="text-sm text-muted">
                  Giảm {formatVND(voucher.discount)} · Đơn từ {formatVND(voucher.minimum)} · Còn {remaining}/{voucher.limit} lượt
                </p>
                <p className="text-xs text-muted">{expired ? "Đã hết hạn" : !remaining ? "Đã hết lượt" : voucher.published ? "Đang hiển thị" : "Chưa xuất bản"}</p>
              </div>
              <button
                type="button"
                onClick={() => setVoucherPublished(voucher.code, !voucher.published)}
                disabled={!voucher.published && (expired || !remaining)}
                className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-accent hover:bg-accent/10 disabled:text-subtle"
              >
                {voucher.published ? "Ẩn khỏi trang chủ" : "Xuất bản"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
