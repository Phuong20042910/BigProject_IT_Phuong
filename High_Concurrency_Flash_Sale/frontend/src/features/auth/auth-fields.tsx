"use client";

import { useId, useState, type ComponentPropsWithoutRef } from "react";
import { Eye, EyeOff, LockKeyhole, type LucideIcon } from "lucide-react";
import { authInputClass } from "./auth-form";

type AuthFieldProps = Omit<ComponentPropsWithoutRef<"input">, "className" | "id"> & {
  label: string;
  icon: LucideIcon;
  error?: string;
};

export function AuthField({ label, icon: Icon, error, ...props }: AuthFieldProps) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-fg">{label}</label>
      <div className="relative">
        <Icon aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-subtle" />
        <input {...props} id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : props["aria-describedby"]} className={`${authInputClass} pl-10 aria-invalid:border-danger`} />
      </div>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <p id={id} className="auth-enter text-sm text-danger">{error}</p> : null;
}

export function PasswordField({ registering = false, error }: { registering?: boolean; error?: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const VisibilityIcon = visible ? EyeOff : Eye;
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-fg">Mật khẩu</label>
      <div className="relative">
        <LockKeyhole aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-subtle" />
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={registering ? "new-password" : "current-password"}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          minLength={registering ? 8 : undefined}
          maxLength={512}
          required
          className={`${authInputClass} pr-14 pl-10 aria-invalid:border-danger`}
        />
        <button
          type="button"
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-controls={id}
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 grid min-w-12 place-items-center rounded-r-xl text-subtle transition-colors hover:bg-elevated hover:text-fg"
        >
          <VisibilityIcon aria-hidden="true" className="size-5" />
        </button>
      </div>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
