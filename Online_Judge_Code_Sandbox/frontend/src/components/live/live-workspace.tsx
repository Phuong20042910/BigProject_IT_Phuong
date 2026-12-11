"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { LiveContestDetail, LiveContestList, LiveScoreboard } from "./live-contests";
import { LiveProblemEditor, LiveProblemIde, LiveProblemList } from "./live-problems";
import { useApiAction, useLiveSession } from "./live-session";

export function LiveWorkspace({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { session, ready, changeTenant, logout } = useLiveSession();
  const action = useApiAction();
  useEffect(() => {
    if (ready && !session) router.replace("/login");
  }, [ready, session, router]);
  const roles = session?.user.roles ?? [];
  const canAuthor = roles.some((role) => ["PS", "TA", "SA"].includes(role));
  const canReview = roles.some((role) => ["PR", "TA", "SA"].includes(role));
  return <>
    {session && <header className="border-b border-line bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 py-4">
        <Link href="/contests" className="font-bold text-primary">CodeJudge</Link>
        <nav className="flex flex-wrap gap-3">
          <Link href="/problems">Bài tập</Link><Link href="/contests">Kỳ thi</Link>
          {canAuthor && <Link href="/setter">Ngân hàng đề</Link>}
          {canReview && <Link href="/review">Duyệt đề</Link>}
        </nav>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span>{session.user.fullName} · {roles.join(", ")}</span>
          <select className="rounded border border-line bg-card p-1" aria-label="Tổ chức" value={session.tenant?.slug ?? ""}
            disabled={action.busy} onChange={(event) => {
              const slug = event.target.value;
              void action.run(async () => { await changeTenant(slug); router.replace("/contests"); }, "Đã chuyển tổ chức.");
            }}>
            {!session.tenant && <option value="">Chọn tổ chức</option>}
            {session.memberships.map((member) => <option key={member.tenantId} value={member.tenantSlug}>{member.tenantName}</option>)}
          </select>
          <Button onClick={() => { void logout().catch(() => undefined); router.replace("/login"); }}>Đăng xuất</Button>
        </div>
      </div>
    </header>}
    <main className="mx-auto max-w-6xl px-5 py-6">
      {action.failed && <p role="alert">{action.message}</p>}
      {children}
    </main>
  </>;
}


export function LiveScreen() {
  const { session } = useLiveSession();
  const pathname = usePathname();
  const search = useSearchParams();
  if (!session) return <p>Đang kiểm tra phiên đăng nhập…</p>;
  const roles = session.user.roles;
  const canAuthor = roles.some((role) => ["PS", "TA", "SA"].includes(role));
  const canReview = roles.some((role) => ["PR", "TA", "SA"].includes(role));
  const [section, id, subpage] = pathname.split("/").slice(1);
  const contestId = search.get("contestId") || undefined;
  const validId = (value: string) => /^[a-zA-Z0-9-]+$/.test(value);
  let screen;
  if (section === "contests" && !id) screen = <LiveContestList />;
  if (section === "contests" && id && validId(id)) screen = subpage === "scoreboard" ? <LiveScoreboard id={id} /> : <LiveContestDetail id={id} />;
  if (section === "problems" && !id) screen = <LiveProblemList />;
  if (section === "problems" && id && validId(id) && (!contestId || validId(contestId))) screen = <LiveProblemIde id={id} contestId={contestId} />;
  if (section === "setter" && !id && canAuthor) screen = <LiveProblemList admin />;
  if (section === "setter" && id && validId(id) && (canAuthor || (canReview && id !== "new"))) screen = <LiveProblemEditor id={id} />;
  if (section === "review" && canReview) screen = <LiveProblemList admin review />;
  return <div key={session.tenant?.id + ":" + pathname + ":" + (contestId ?? "")}>
        {screen ?? <p>Màn hình này chưa có chức năng API phù hợp với phiên hiện tại. <Link className="text-primary" href="/contests">Về kỳ thi</Link></p>}
  </div>;
}
