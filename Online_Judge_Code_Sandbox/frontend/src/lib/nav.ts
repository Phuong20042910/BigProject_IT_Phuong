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
import type { Role } from "./types";

export const ROLE_META: Record<Role, { name: string; short: string }> = {
  CT: {
    name: "Thí sinh / Ứng viên",
    short: "Thí sinh",
  },
  PS: {
    name: "Giảng viên ra đề",
    short: "Ra đề",
  },
  PR: {
    name: "Giám thị / Hội đồng duyệt",
    short: "Giám thị",
  },
  TA: {
    name: "Tenant Admin",
    short: "Tenant Admin",
  },
  SA: {
    name: "Platform Super Admin",
    short: "Super Admin",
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
  { href: "/overview", title: "Tổng quan", icon: LayoutDashboard, group: "Không gian làm việc", roles: ["CT", "PS", "PR", "TA", "SA"] },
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
export const ROLE_HOME: Record<Role, string> = {
  CT: "/overview",
  PS: "/overview",
  PR: "/overview",
  TA: "/overview",
  SA: "/overview",
};

export function canAccess(role: Role, allowed: Role[]) {
  return allowed.includes(role);
}

export function navForRole(role: Role) {
  return NAV_ITEMS.filter((i) => canAccess(role, i.roles));
}
