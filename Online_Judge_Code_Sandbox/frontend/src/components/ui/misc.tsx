import { cn } from "@/lib/utils";

/** Thanh tiến độ */
export function Progress({
  value,
  max = 100,
  tone = "primary",
  className,
}: {
  value: number;
  max?: number;
  tone?: "primary" | "success" | "warning" | "danger" | "info";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bg = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    info: "bg-info",
  }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-elevated", className)}>
      <div className={cn("h-full rounded-full transition-all duration-500", bg)} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Tiêu đề trang chuẩn phong cách editorial codespace Figma */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-primary uppercase">
            {eyebrow}
          </div>
        )}
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Ô chú thích nghiệp vụ */
export function Callout({
  tone = "info",
  title,
  children,
  icon,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "success" | "primary";
  title?: React.ReactNode;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  const cls = {
    info: "border-info/20 bg-info/8 text-info",
    warning: "border-warning/25 bg-warning/10 text-warning",
    danger: "border-danger/25 bg-danger/8 text-danger",
    success: "border-success/25 bg-success/10 text-success",
    primary: "border-primary/20 bg-primary/8 text-primary",
  }[tone];
  return (
    <div className={cn("flex gap-2.5 rounded-xl border px-3.5 py-3 text-xs", cls, className)}>
      {icon && <div className="mt-px shrink-0 [&_svg]:size-4">{icon}</div>}
      <div className="min-w-0">
        {title && <div className="mb-0.5 font-semibold">{title}</div>}
        {children && <div className="leading-relaxed text-fg/80">{children}</div>}
      </div>
    </div>
  );
}

/** Bảng đơn giản có style thoáng, sạch kiểu codespace */
export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn(
          "w-full border-collapse text-sm [&_td]:border-b [&_td]:border-line/80 [&_td]:px-5 [&_td]:py-3.5 [&_th]:border-b [&_th]:border-line [&_th]:px-5 [&_th]:py-3 [&_th]:text-left [&_th]:text-xs [&_th]:font-medium [&_th]:whitespace-nowrap [&_th]:text-subtle [&_tbody_tr:last-child_td]:border-b-0",
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** Avatar chữ cái */
export function Avatar({ name, className, color }: { name: string; className?: string; color?: string }) {
  const parts = name.replace(/^(PGS\.|TS\.|ThS\.)\s*/, "").trim().split(/\s+/);
  const ch = (parts[parts.length - 1]?.[0] ?? "?").toUpperCase();
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary",
        className,
      )}
      style={color ? { background: `${color}22`, color } : undefined}
    >
      {ch}
    </div>
  );
}
