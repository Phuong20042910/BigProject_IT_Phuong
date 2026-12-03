import {
  BookOpen,
  ClipboardCheck,
  Dna,
  FilePenLine,
  History,
  LayoutDashboard,
  type LucideIcon,
  Medal,
  Radar,
  Server,
  ShieldAlert,
  Terminal,
  Trophy,
  Building2,
} from "lucide-react";
import type { Role, ViewRole } from "./types";

export const ROLE_META: Record<ViewRole, { name: string; short: string; demoUser: string; description: string }> = {
  ALL: {
    name: "Xem tất cả màn hình",
    short: "Tất cả",
    demoUser: "Khách tham quan",
    description: "Chế độ demo: hiển thị mọi màn hình của mọi role.",
  },
  CT: {
    name: "Thí sinh / Ứng viên",
    short: "Thí sinh",
    demoUser: "Nguyễn Văn An",
    description: "Luyện tập, thi đấu, nộp bài, hỏi AI Tutor.",
  },
  PS: {
    name: "Giảng viên ra đề",
    short: "Ra đề",
    demoUser: "TS. Trần Minh",
    description: "Soạn đề, test case, checker, benchmark, tạo kỳ thi.",
  },
  PR: {
    name: "Giám thị / Hội đồng duyệt",
    short: "Giám thị",
    demoUser: "ThS. Lê Hoa",
    description: "Duyệt đề, giám sát phòng thi, xử lý gian lận.",
  },
  TA: {
    name: "Tenant Admin",
    short: "Tenant Admin",
    demoUser: "PGS. Phạm Quang",
    description: "Quản trị tổ chức, người dùng, quota, báo cáo ứng viên.",
  },
  SA: {
    name: "Platform Super Admin",
    short: "Super Admin",
    demoUser: "root@codejudge",
    description: "Quản lý mọi tenant, cụm Judge Worker, hàng đợi.",
  },
};

export interface NavItem {
  href: string;
  title: string;
  icon: LucideIcon;
  group: string;
  roles: Role[];
}

/** Toàn bộ màn hình của hệ thống + role được phép truy cập (RBAC phía client) */
export const NAV_ITEMS: NavItem[] = [
  { href: "/problems", title: "Bài tập", icon: BookOpen, group: "Học tập & Thi đấu", roles: ["CT", "PS"] },
  { href: "/submissions", title: "Lịch sử nộp bài", icon: History, group: "Học tập & Thi đấu", roles: ["CT"] },
  { href: "/contests", title: "Kỳ thi", icon: Trophy, group: "Học tập & Thi đấu", roles: ["CT", "PS", "PR", "TA"] },
  { href: "/contests/icpc-mock-2026/scoreboard", title: "Bảng xếp hạng", icon: Medal, group: "Học tập & Thi đấu", roles: ["CT", "PR", "TA"] },

  { href: "/setter", title: "Soạn đề & Test case", icon: FilePenLine, group: "Ra đề", roles: ["PS"] },

  { href: "/review", title: "Duyệt đề", icon: ClipboardCheck, group: "Giám thị & Hội đồng", roles: ["PR"] },
  { href: "/proctor", title: "Giám sát phòng thi", icon: ShieldAlert, group: "Giám thị & Hội đồng", roles: ["PR", "TA"] },
  { href: "/plagiarism", title: "Quét đạo văn AST", icon: Dna, group: "Giám thị & Hội đồng", roles: ["PR", "TA"] },

  { href: "/candidates", title: "Hồ sơ ứng viên", icon: Radar, group: "Quản trị tổ chức", roles: ["TA"] },
  { href: "/tenant", title: "Quản trị tổ chức", icon: Building2, group: "Quản trị tổ chức", roles: ["TA"] },

  { href: "/platform", title: "Giám sát nền tảng", icon: Server, group: "Nền tảng", roles: ["SA"] },
];

export const DASHBOARD_ICON = LayoutDashboard;
export const IDE_ICON = Terminal;

/** Trang mặc định khi đổi sang một role */
export const ROLE_HOME: Record<ViewRole, string> = {
  ALL: "/problems",
  CT: "/problems",
  PS: "/setter",
  PR: "/proctor",
  TA: "/tenant",
  SA: "/platform",
};

export function canAccess(role: ViewRole, allowed: Role[]) {
  return role === "ALL" || allowed.includes(role);
}

export function navForRole(role: ViewRole) {
  return NAV_ITEMS.filter((i) => canAccess(role, i.roles));
}
