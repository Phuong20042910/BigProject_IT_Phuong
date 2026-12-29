"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LiveContestDetail, LiveContestList, LiveScoreboard } from "./live-contests";
import { LiveProblemEditor, LiveProblemIde, LiveProblemList } from "./live-problems";
import { useLiveSession } from "./live-session";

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
