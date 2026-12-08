"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, Clock, Ticket } from "lucide-react";
import { useFlash } from "@/context/flash-context";
import { CUSTOMER_DASHBOARD, PROFILE_ROUTES } from "@/features/auth/demo-auth";
import type { OrderStatus } from "@/lib/types";
import { formatCountdownMMSS, formatVND } from "@/lib/utils";

const ORDER_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  EXPIRED_CANCELLED: "Đã hủy hoặc hết hạn",
  AUTO_REFUNDED: "Đã hoàn tiền",
};

export default function CustomerDashboardPage() {
  const { user, orders } = useFlash();

  if (!user || user.role !== "CUSTOMER") {
    return (
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <h1 className="text-2xl font-bold text-fg">Tổng quan khách hàng</h1>
        <p className="text-sm text-muted">Đăng nhập bằng tài khoản khách hàng để xem vé và đơn của bạn.</p>
        <Link href={user ? PROFILE_ROUTES[user.role] : `/login?next=${encodeURIComponent(CUSTOMER_DASHBOARD)}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white">
          {user ? "Về hồ sơ của tôi" : "Đăng nhập"} <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
    );
  }

  const customerOrders = orders.filter((order) => order.customerId === user.id);
  const pendingOrders = customerOrders.filter((order) => order.status === "PENDING_PAYMENT" && order.holdSecondsLeft > 0);
  const activeTickets = customerOrders
    .filter((order) => order.itemType === "CONCERT_TICKET" && order.status === "PAID" && (!order.ticketStatus || order.ticketStatus === "UNUSED"))
    .reduce((total, order) => total + order.quantity, 0);
  const cards = [
    { label: "Vé chưa sử dụng", value: activeTickets, icon: Ticket, href: "/my-tickets" },
    { label: "Đơn chờ thanh toán", value: pendingOrders.length, icon: Clock, href: "#don-dang-giu" },
    { label: "Tổng số đơn", value: customerOrders.length, icon: ClipboardList, href: "/my-tickets/orders" },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-7">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">Tổng quan khách hàng</h1>
          <p className="mt-1 break-words text-sm text-muted">Xin chào, {user.fullName}.</p>
        </div>
        <Link href="/events" className="motion-press inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-blue-800">
          Tìm sự kiện <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-accent/40">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon aria-hidden="true" className="size-5" /></span>
            <div className="min-w-0"><p className="text-sm text-muted">{label}</p><p className="text-2xl font-bold tabular-nums text-fg">{value}</p></div>
          </Link>
        ))}
      </div>

      <section id="don-dang-giu" className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-bold text-fg">Đơn đang giữ chỗ</h2>
        {pendingOrders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Bạn chưa có đơn nào chờ thanh toán.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {pendingOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-fg">{order.title}</p>
                  <p className="text-sm text-muted">{formatVND(order.totalAmount)} · Còn <span className="font-mono text-warning">{formatCountdownMMSS(order.holdSecondsLeft)}</span></p>
                </div>
                <Link href={`/checkout/${order.id}`} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-3 text-sm font-bold text-white">Tiếp tục thanh toán</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-fg">Đơn gần đây</h2>
          <Link href="/my-tickets/orders" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">Xem tất cả đơn hàng</Link>
        </div>
        {customerOrders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Đơn của bạn sẽ xuất hiện ở đây sau khi giữ chỗ.</p>
        ) : (
          <ul className="divide-y divide-line">
            {customerOrders.slice(0, 5).map((order) => (
              <li key={order.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-fg">{order.title}</p>
                  <p className="text-xs text-muted">{order.id} · {ORDER_LABELS[order.status]}</p>
                </div>
                <span className="text-sm font-semibold text-fg">{formatVND(order.totalAmount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
