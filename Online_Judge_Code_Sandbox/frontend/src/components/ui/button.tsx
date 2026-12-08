import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "success" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-[#0a7459] shadow-xs",
  secondary: "bg-card text-fg border border-line hover:border-line-strong hover:bg-surface",
  outline: "border border-line bg-card text-fg hover:border-primary/50 hover:bg-primary/5",
  ghost: "text-muted hover:text-fg hover:bg-elevated",
  success: "bg-success/12 text-success border border-success/25 hover:bg-success/20",
  danger: "bg-danger/10 text-danger border border-danger/25 hover:bg-danger/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
  icon: "size-9",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});
