import type { Tenant, User } from "../types";

export const TENANTS: Tenant[] = [
  {
    id: "t_hust",
    slug: "hust",
    name: "Đại học Bách Khoa Hà Nội",
    shortName: "HUST",
    brandColor: "#c8102e",
    description: "Luyện tập & thi học phần Cấu trúc dữ liệu và Giải thuật",
    members: "3.000 sinh viên · 20 giảng viên",
    plan: "Pro",
    features: { aiTutor: true, proctoring: true, codePlayback: false, plagiarismScan: true },
  },
  {
    id: "t_fpt",
    slug: "fpt",
    name: "FPT Software",
    shortName: "FPT",
    brandColor: "#f37021",
    description: "Bài test tuyển dụng lập trình viên",
    members: "500 ứng viên / tháng",
    plan: "Enterprise",
    features: { aiTutor: false, proctoring: true, codePlayback: true, plagiarismScan: true },
  },
  {
    id: "t_hcmus",
    slug: "hcmus",
    name: "ĐH Khoa học Tự nhiên TP.HCM",
    shortName: "HCMUS",
    brandColor: "#2563eb",
    description: "Bồi dưỡng đội tuyển Olympic Tin học",
    members: "1.200 sinh viên · 15 giảng viên",
    plan: "Pro",
    features: { aiTutor: true, proctoring: false, codePlayback: false, plagiarismScan: true },
  },
];

export const TENANT_QUOTA = [
  { label: "Lượt chấm bài / tháng", used: 31240, limit: 50000 },
  { label: "Lượt hỏi AI Tutor / tháng", used: 4120, limit: 5000 },
  { label: "Dung lượng test case (GB)", used: 12, limit: 50 },
  { label: "Thí sinh thi đồng thời", used: 248, limit: 500 },
];

export const USERS: User[] = [
  { id: "u_quang", name: "PGS. Phạm Quang", email: "quang.pham@hust.edu.vn", department: "Khoa CNTT", roles: ["TA"] },
  { id: "u_minh", name: "TS. Trần Minh", email: "minh.tran@hust.edu.vn", department: "Bộ môn KHMT", roles: ["PS", "PR"] },
  { id: "u_hoa", name: "ThS. Lê Hoa", email: "hoa.le@hust.edu.vn", department: "Bộ môn KHMT", roles: ["PR"] },
  { id: "u_nga", name: "ThS. Đỗ Nga", email: "nga.do@hust.edu.vn", department: "Bộ môn CNPM", roles: ["PS"] },
  { id: "u_an", name: "Nguyễn Văn An", email: "an.nv2026@sis.hust.edu.vn", department: "K68 · IT1", roles: ["CT"] },
  { id: "u_binh", name: "Trần Thị Bình", email: "binh.tt2026@sis.hust.edu.vn", department: "K68 · IT2", roles: ["CT"] },
  { id: "u_chi", name: "Lê Minh Chi", email: "chi.lm2026@sis.hust.edu.vn", department: "K68 · IT1", roles: ["CT"] },
  { id: "u_dung", name: "Phạm Đức Dũng", email: "dung.pd2026@sis.hust.edu.vn", department: "K68 · IT3", roles: ["CT"] },
];
