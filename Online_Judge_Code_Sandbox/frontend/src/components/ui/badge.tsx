import { cn } from "@/lib/utils";
import {
  type ContestStatus,
  type Difficulty,
  DIFFICULTY_LABEL,
  type JudgeStatus,
  type ProblemStatus,
} from "@/lib/types";

export type Tone = "neutral" | "primary" | "success" | "warning" | "danger" | "info" | "accent";

const TONES: Record<Tone, string> = {
  neutral: "bg-surface text-muted border-transparent",
  primary: "bg-primary/10 text-primary border-transparent",
  success: "bg-success/12 text-success border-transparent",
  warning: "bg-warning/14 text-warning border-transparent",
  danger: "bg-danger/12 text-danger border-transparent",
  info: "bg-info/12 text-info border-transparent",
  accent: "bg-primary/12 text-primary border-transparent",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  dot,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const VERDICT_TONE: Record<JudgeStatus, Tone> = {
  AC: "success",
  WA: "danger",
  RE: "danger",
  TLE: "warning",
  MLE: "warning",
  CE: "neutral",
  PENDING: "neutral",
  RUNNING: "primary",
  SKIPPED: "neutral",
};

/** Badge kết quả chấm: AC / WA / TLE / MLE / RE / CE / PENDING / RUNNING */
export function VerdictBadge({ verdict, className }: { verdict: JudgeStatus; className?: string }) {
  return (
    <Badge tone={VERDICT_TONE[verdict]} className={cn("font-mono font-semibold tracking-wide", className)}>
      {verdict === "RUNNING" && <span className="size-1.5 animate-pulse-soft rounded-full bg-current" />}
      {verdict}
    </Badge>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const tone: Tone = difficulty === "EASY" ? "success" : difficulty === "MEDIUM" ? "warning" : "danger";
  return <Badge tone={tone}>{DIFFICULTY_LABEL[difficulty]}</Badge>;
}

const CONTEST_TONE: Record<ContestStatus, Tone> = {
  DRAFT: "neutral",
  SCHEDULED: "info",
  RUNNING: "success",
  FROZEN: "warning",
  ENDED: "neutral",
  CANCELLED: "danger",
  SYSTEM_REJUDGE: "accent",
  FINALIZED: "primary",
};

export function ContestStatusBadge({ status }: { status: ContestStatus }) {
  return (
    <Badge tone={CONTEST_TONE[status]} dot className="font-mono">
      {status}
    </Badge>
  );
}

const PROBLEM_TONE: Record<ProblemStatus, Tone> = {
  DRAFT: "neutral",
  IN_REVIEW: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  PUBLISHED: "primary",
};

export function ProblemStatusBadge({ status }: { status: ProblemStatus }) {
  return (
    <Badge tone={PROBLEM_TONE[status]} className="font-mono">
      {status}
    </Badge>
  );
}
