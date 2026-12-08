"use client";

import { cn } from "@/lib/utils";

/** Tabs gạch chân kiểu codespace Figma (controlled) */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: React.ReactNode; icon?: React.ReactNode; badge?: React.ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 overflow-x-auto border-b border-line px-4", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          onClick={() => onChange(it.value)}
          className={cn(
            "relative flex cursor-pointer items-center gap-1.5 px-2.5 py-3 text-sm whitespace-nowrap transition-colors [&_svg]:size-4",
            value === it.value ? "font-semibold text-primary" : "text-muted hover:text-fg",
          )}
        >
          {it.icon}
          {it.label}
          {it.badge}
          {value === it.value && <span className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />}
        </button>
      ))}
    </div>
  );
}

/** Segmented control dạng "pill" mềm mại */
export function Segmented<T extends string>({
  value,
  onChange,
  items,
  className,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: React.ReactNode }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("inline-flex rounded-xl border border-line bg-surface p-0.5", className)}>
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          onClick={() => onChange(it.value)}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-all [&_svg]:size-3.5",
            size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs",
            value === it.value
              ? "bg-card text-primary shadow-xs ring-1 ring-line"
              : "text-muted hover:text-fg",
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
