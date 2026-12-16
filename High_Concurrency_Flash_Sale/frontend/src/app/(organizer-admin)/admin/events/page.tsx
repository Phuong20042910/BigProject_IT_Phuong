"use client";

import { useFlash } from "@/context/flash-context";
import { ManagerEvents } from "@/features/events/manager-events";

export default function AdminEventsPage() {
  const { user, apiToken } = useFlash();
  if (user?.role !== "ORGANIZER_ADMIN" || !apiToken) {
    return <p className="rounded-xl border border-line bg-surface p-4 text-muted">Đăng nhập bằng tài khoản Manager được cấp quyền quản lý tổ chức để sử dụng danh mục sự kiện.</p>;
  }
  return <ManagerEvents key={apiToken} token={apiToken} />;
}
