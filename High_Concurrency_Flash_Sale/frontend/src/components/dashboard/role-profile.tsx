"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, UserRound } from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { PROFILE_ROUTES } from "@/features/auth/demo-auth";
import type { UserRole, UserSession } from "@/lib/types";

const ROLE_PROFILE = {
  CUSTOMER: {
    label: "Khách hàng",
    description: "Quản lý tên hiển thị và thông tin liên hệ dùng khi đặt vé.",
    actions: [{ href: "/my-tickets", label: "Mở ví vé" }, { href: "/events", label: "Xem sự kiện" }],
  },
  ORGANIZER_ADMIN: {
    label: "Quản trị sự kiện",
    description: "Xem tài khoản vận hành và truy cập các công cụ quản lý sự kiện.",
    actions: [{ href: "/admin/campaigns", label: "Chiến dịch và voucher" }, { href: "/admin/reconciliation", label: "Đối soát giao dịch" }],
  },
  GATEKEEPER: {
    label: "Nhân viên soát vé",
    description: "Xem thông tin tài khoản trước khi bắt đầu soát vé tại cổng.",
    actions: [{ href: "/checkin#quet-ve", label: "Mở màn hình quét vé" }, { href: "/checkin#danh-sach-ve", label: "Xem danh sách vé" }],
  },
} satisfies Record<UserRole, { label: string; description: string; actions: { href: string; label: string }[] }>;

export function RoleProfile({ role }: { role: UserRole }) {
  const { user } = useFlash();
  if (!user || user.role !== role) {
    const href = user ? PROFILE_ROUTES[user.role] : `/login?next=${encodeURIComponent(PROFILE_ROUTES[role])}`;
    return (
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <h1 className="text-2xl font-bold text-fg">Hồ sơ tài khoản</h1>
        <p className="text-sm text-muted">{user ? "Hồ sơ này thuộc vai trò khác." : "Đăng nhập để xem hồ sơ tài khoản."}</p>
        <Link href={href} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">
          {user ? "Mở hồ sơ của tôi" : "Đăng nhập"} <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
    );
  }
  return <ProfileDetails key={user.id} user={user} />;
}

function ProfileDetails({ user }: { user: UserSession }) {
  const router = useRouter();
  const { updateProfileName, logoutUser } = useFlash();
  const [name, setName] = useState(user.fullName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const profile = ROLE_PROFILE[user.role];

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const value = name.trim();
    if (!value) {
      setMessage({ text: "Nhập tên hiển thị của bạn.", error: true });
      return;
    }
    setSaving(true);
    const saved = await updateProfileName(value);
    setSaving(false);
    if (!saved) {
      setMessage({ text: "Chưa lưu được thay đổi. Hãy thử lại.", error: true });
      return;
    }
    setName(value);
    setMessage({ text: "Đã cập nhật tên hiển thị.", error: false });
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            <UserRound aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-fg">Hồ sơ tài khoản</h1>
            <p className="mt-1 text-sm text-muted">{profile.description}</p>
            <span className="mt-2 inline-block rounded-md bg-accent/10 px-2 py-1 text-xs font-semibold text-accent">{profile.label}</span>
          </div>
        </div>
        <button type="button" onClick={() => { logoutUser(); router.push("/"); }} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-fg hover:bg-elevated">
          <LogOut aria-hidden="true" className="mr-1.5 inline size-4" /> Đăng xuất
        </button>
      </header>

      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-bold text-fg">Thông tin tài khoản</h2>
          <form onSubmit={handleSave} className="space-y-3">
            <label className="block text-sm font-semibold text-fg">
              Tên hiển thị
              <input
                value={name}
                onChange={(event) => { setName(event.target.value); setMessage(null); }}
                required
                disabled={saving}
                maxLength={100}
                autoComplete="name"
                className="mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-base font-normal text-fg"
              />
            </label>
            <button type="submit" disabled={saving || name.trim() === user.fullName} className="min-h-11 w-full rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-55 sm:w-auto">
              Lưu thay đổi
            </button>
            {message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-sm text-danger" : "text-sm text-success"}>{message.text}</p>}
          </form>
          <dl className="grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Email</dt><dd className="break-all font-medium text-fg">{user.email}</dd></div>
            <div><dt className="text-muted">Số điện thoại</dt><dd className="font-medium text-fg">{user.phone}</dd></div>
            <div><dt className="text-muted">Xác minh số điện thoại</dt><dd className={user.phoneVerified ? "font-medium text-success" : "font-medium text-warning"}>{user.phoneVerified ? "Đã xác minh (demo)" : "Chưa xác minh"}</dd></div>
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold text-fg">Truy cập nhanh</h2>
          <ul className="mt-2 space-y-1">
            {profile.actions.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-2 text-sm font-medium text-accent hover:bg-accent/8">
                  {label}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
