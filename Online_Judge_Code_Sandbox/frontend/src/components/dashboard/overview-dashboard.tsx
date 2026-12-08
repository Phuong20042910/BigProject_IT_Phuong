"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  Code2,
  FilePenLine,
  History,
  Radar,
  Server,
  ShieldAlert,
  Trophy,
} from "lucide-react";
import { useApp } from "@/context/app-context";
import { problemsApi } from "@/lib/api/services/problems.api";
import type { AdminProblemListItem, Role } from "@/lib/types";
import { Card, StatCard } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";

interface OverviewMetric {
  label: string;
  value: number;
  hint: string;
}

interface QuickAction {
  href: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
}

const ROLE_COPY: Record<Role, { eyebrow: string; description: string }> = {
  CT: { eyebrow: "KHÔNG GIAN HỌC TẬP", description: "Theo dõi các nội dung luyện tập và đi nhanh tới hoạt động tiếp theo." },
  PS: { eyebrow: "KHÔNG GIAN RA ĐỀ", description: "Theo dõi vòng đời bài tập và tiếp tục công việc soạn, kiểm chuẩn, gửi duyệt." },
  PR: { eyebrow: "KHÔNG GIAN HỘI ĐỒNG", description: "Nắm hàng chờ duyệt và mở nhanh các công cụ giám sát kỳ thi." },
  TA: { eyebrow: "QUẢN TRỊ TỔ CHỨC", description: "Theo dõi bài tập trong tổ chức và mở nhanh các khu vực vận hành." },
  SA: { eyebrow: "QUẢN TRỊ NỀN TẢNG", description: "Theo dõi tổng quan nội dung và truy cập các công cụ quản trị nền tảng." },
};

const ROLE_ACTIONS: Record<Role, QuickAction[]> = {
  CT: [
    { href: "/problems", title: "Duyệt bài tập", description: "Tìm bài theo độ khó và chủ đề.", icon: BookOpen },
    { href: "/contests", title: "Kỳ thi", description: "Xem các kỳ thi trong không gian của bạn.", icon: Trophy },
    { href: "/submissions", title: "Bài nộp", description: "Mở lịch sử và kết quả các lần nộp.", icon: History },
  ],
  PS: [
    { href: "/setter", title: "Soạn đề & test case", description: "Tạo đề, quản lý test và theo dõi trạng thái.", icon: FilePenLine },
    { href: "/problems", title: "Ngân hàng bài tập", description: "Xem các bài đã được xuất bản.", icon: BookOpen },
    { href: "/contests", title: "Kỳ thi", description: "Xem các kỳ thi có trong hệ thống.", icon: Trophy },
  ],
  PR: [
    { href: "/review", title: "Hàng chờ duyệt", description: "Kiểm tra bài tập đang chờ hội đồng.", icon: ClipboardCheck },
    { href: "/proctor", title: "Giám sát phòng thi", description: "Mở công cụ theo dõi kỳ thi.", icon: ShieldAlert },
    { href: "/plagiarism", title: "Quét đạo văn", description: "Kiểm tra độ tương đồng mã nguồn.", icon: Code2 },
  ],
  TA: [
    { href: "/tenant", title: "Quản trị tổ chức", description: "Cấu hình không gian và thành viên.", icon: Building2 },
    { href: "/candidates", title: "Hồ sơ ứng viên", description: "Theo dõi hồ sơ trong tổ chức.", icon: Radar },
    { href: "/proctor", title: "Giám sát phòng thi", description: "Mở công cụ vận hành kỳ thi.", icon: ShieldAlert },
  ],
  SA: [
    { href: "/platform", title: "Giám sát nền tảng", description: "Mở trang quản trị và tình trạng nền tảng.", icon: Server },
  ],
};

function metricsFor(role: Role, problems: AdminProblemListItem[]): OverviewMetric[] {
  const count = (status: AdminProblemListItem["status"]) => problems.filter((problem) => problem.status === status).length;
  const published = count("PUBLISHED");
  const approved = count("APPROVED");
  const review = count("IN_REVIEW");
  const drafts = count("DRAFT");

  if (role === "PS") return [
    { label: "Bản nháp", value: drafts, hint: "Bài đang soạn" },
    { label: "Chờ duyệt", value: review, hint: "Đang ở hàng chờ hội đồng" },
    { label: "Đã duyệt / công bố", value: approved + published, hint: "Sẵn sàng sử dụng" },
  ];
  if (role === "PR") return [
    { label: "Bài chờ duyệt", value: review, hint: "Cần xem xét" },
    { label: "Đã duyệt", value: approved + published, hint: "Đã qua bước duyệt" },
    { label: "Bài bị trả lại", value: count("REJECTED"), hint: "Cần tác giả cập nhật" },
  ];
  return [
    { label: "Tổng bài tập", value: problems.length, hint: "Trong phạm vi bạn quản lý" },
    { label: "Chờ duyệt", value: review, hint: "Đang ở hàng chờ hội đồng" },
    { label: "Đã công bố", value: published, hint: "Đang khả dụng cho người học" },
  ];
}

export function OverviewDashboard() {
  const { role, userName, tenant } = useApp();
  const [metrics, setMetrics] = useState<OverviewMetric[] | null>(null);
  const [metricsError, setMetricsError] = useState(false);

  useEffect(() => {
    let active = true;
    setMetrics(null);
    setMetricsError(false);

    if (role === "CT") {
      void Promise.resolve().then(() => problemsApi.list()).then((problems) => {
        if (active) setMetrics([{ label: "Bài tập khả dụng", value: problems.length, hint: "Đã xuất bản trong tổ chức" }]);
      }).catch(() => { if (active) setMetricsError(true); });
    } else {
      void Promise.resolve().then(() => problemsApi.listAdmin()).then((problems) => {
        if (active) setMetrics(metricsFor(role, problems));
      }).catch(() => { if (active) setMetricsError(true); });
    }

    return () => { active = false; };
  }, [role]);

  const copy = ROLE_COPY[role];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={`Xin chào, ${userName}`}
        description={`${copy.description} Tổ chức hiện tại: ${tenant.name}.`}
      />

      {metricsError ? (
        <Card className="p-5">
          <div className="text-sm font-semibold text-fg">Chưa tải được số liệu tổng quan</div>
          <p className="mt-1 text-xs text-muted">Các lối tắt bên dưới vẫn dùng được. Hãy kiểm tra kết nối backend rồi tải lại trang.</p>
        </Card>
      ) : metrics ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => (
            <StatCard key={metric.label} label={metric.label} value={metric.value} hint={metric.hint} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Đang tải số liệu tổng quan">
          {[0, 1, 2].slice(0, role === "CT" ? 1 : 3).map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl border border-line bg-card" />
          ))}
        </div>
      )}

      <section>
        <div className="mb-3">
          <h2 className="text-lg font-semibold tracking-tight text-fg">Lối tắt theo công việc</h2>
          <p className="mt-1 text-sm text-muted">Các khu vực phù hợp với vai trò {ROLE_COPY[role].eyebrow.toLocaleLowerCase()} của bạn.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ROLE_ACTIONS[role].map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.href} href={action.href} className="group block">
                <Card className="h-full p-5 transition-colors group-hover:border-primary/40 group-hover:bg-card/90">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div>
                    <ArrowRight className="mt-1 size-4 text-subtle transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-fg">{action.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{action.description}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-fg">Không gian làm việc</div>
          <div className="mt-1 text-xs text-muted">Bạn đang hoạt động với quyền <span className="font-medium text-primary">{ROLE_COPY[role].eyebrow.toLocaleLowerCase()}</span> trong tổ chức <span className="font-medium text-fg">{tenant.shortName}</span>.</div>
        </div>
        <Link href={ROLE_ACTIONS[role][0]?.href ?? "/overview"} className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-primary hover:underline">
          Mở tác vụ chính <ArrowRight className="size-3.5" />
        </Link>
      </Card>
    </div>
  );
}
