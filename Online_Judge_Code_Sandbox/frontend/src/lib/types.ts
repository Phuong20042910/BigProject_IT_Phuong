/* =========================================================
   Domain types dùng chung cho toàn bộ frontend (mock)
   Khớp với thiết kế API /api/v1 đã thống nhất.
   ========================================================= */

/** 5 role nghiệp vụ + PUBLIC (chưa đăng nhập) */
export type Role = "CT" | "PS" | "PR" | "TA" | "SA";
/** Role đang được chọn trong số các quyền mà backend đã cấp. */
export type ViewRole = Role;

export type Verdict = "AC" | "WA" | "TLE" | "MLE" | "RE" | "CE";
export type JudgeStatus = Verdict | "PENDING" | "RUNNING" | "SKIPPED";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type ScoringType = "ACM_ICPC" | "IOI";
export type ProblemVisibility = "GLOBAL_PUBLIC" | "TENANT_PRIVATE" | "CONTEST_ONLY";
export type ProblemStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "PUBLISHED";

export type ContestStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "RUNNING"
  | "FROZEN"
  | "ENDED"
  | "CANCELLED"
  | "SYSTEM_REJUDGE"
  | "FINALIZED";

export type Language = "cpp20" | "python311" | "java17" | "go122" | "node20";

export interface Tenant {
  id: string;
  slug: string; // subdomain
  name: string;
  shortName: string;
  brandColor: string;
  description: string;
  members: string;
  plan: "Starter" | "Pro" | "Enterprise";
  features: { aiTutor: boolean; proctoring: boolean; codePlayback: boolean; plagiarismScan: boolean };
}

export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  roles: Role[];
}

export interface SampleTest {
  input: string;
  output: string;
}

export interface Subtask {
  id: number;
  constraint: string;
  tests: string; // "#1–#6"
  points: number;
}

export interface Problem {
  id: string; // P001
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  acceptanceRate: number; // %
  timeLimitMs: number;
  memoryLimitMb: number;
  allowedLanguages?: Language[];
  scoringType: ScoringType;
  visibility: ProblemVisibility;
  status: ProblemStatus;
  author: string;
  /** Trạng thái của user hiện tại với bài này */
  myStatus?: Verdict | "TRIED";
  statement: string; // markdown đơn giản
  inputSpec: string;
  outputSpec: string;
  constraints: string;
  samples: SampleTest[];
  hiddenTestCount: number;
  subtasks?: Subtask[];
}

/** Bản ghi bài tập công khai trả về từ API/database. */
export interface ProblemListItem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  scoringType: ScoringType;
  author: { id: string; fullName: string } | null;
}

export interface AdminProblemListItem extends Omit<ProblemListItem, "author"> {
  visibility: ProblemVisibility;
  timeLimitMs: number;
  memoryLimitMb: number;
  allowedLanguages: string[];
  status: ProblemStatus;
  isVerified: boolean;
  reviewComment: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; fullName: string; email: string } | null;
  reviewer: { id: string; fullName: string; email: string } | null;
  _count: { testCases: number; subtasks: number };
  testCases: { id: string; visibility: "SAMPLE" | "HIDDEN" }[];
}

/** Chi tiết bài tập đã chuẩn hóa từ entity Problem và các quan hệ Prisma. */
export interface ProblemDetailData {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  allowedLanguages: string[];
  scoringType: ScoringType;
  visibility: ProblemVisibility;
  author: string;
  statement: string;
  inputSpec: string;
  outputSpec: string;
  constraints: string;
  samples: (SampleTest & { explanation?: string | null })[];
  hiddenTestCount: number;
  subtasks: {
    id: string;
    name: string;
    constraintsNote: string;
    maxScore: number;
    orderIndex: number;
  }[];
}

export interface TestCaseResult {
  index: number;
  status: JudgeStatus;
  timeMs?: number;
  memoryKb?: number;
}

export interface Submission {
  id: string;
  problemId: string;
  problemTitle: string;
  contestId?: string;
  userName: string;
  language: Language;
  verdict: Verdict;
  timeMs?: number;
  memoryKb?: number;
  submittedAt: string; // ISO
  /** Test bị lỗi đầu tiên (ACM dừng sớm) */
  failedAt?: number;
  totalTests: number;
  compileLog?: string;
  runtimeLog?: string;
  sourceCode: string;
}

export interface Contest {
  id: string;
  title: string;
  scoringType: ScoringType;
  status: ContestStatus;
  startsAt: string;
  durationMinutes: number;
  freezeMinutes: number; // đóng băng N phút cuối
  participants: number;
  problemIds: string[];
  proctoring: boolean;
  codePlayback: boolean;
  description: string;
}

/** Một lần nộp trong kỳ thi ACM: [phút thứ, kết quả] */
export type AcmAttempt = [minute: number, verdict: Verdict];

export interface AcmParticipant {
  userId: string;
  name: string;
  attempts: Record<string, AcmAttempt[]>; // key = nhãn bài (A, B, C...)
}

export const LANGUAGES: { id: Language; label: string; monaco: string }[] = [
  { id: "cpp20", label: "C++20 (GCC 12)", monaco: "cpp" },
  { id: "python311", label: "Python 3.11", monaco: "python" },
  { id: "java17", label: "Java 17", monaco: "java" },
  { id: "go122", label: "Go 1.22", monaco: "go" },
  { id: "node20", label: "Node.js 20", monaco: "javascript" },
];

export const VERDICT_LABEL: Record<Verdict, string> = {
  AC: "Accepted",
  WA: "Wrong Answer",
  TLE: "Time Limit Exceeded",
  MLE: "Memory Limit Exceeded",
  RE: "Runtime Error",
  CE: "Compilation Error",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
};

export const CONTEST_LIFECYCLE: ContestStatus[] = [
  "DRAFT",
  "SCHEDULED",
  "RUNNING",
  "FROZEN",
  "ENDED",
  "CANCELLED",
  "SYSTEM_REJUDGE",
  "FINALIZED",
];
