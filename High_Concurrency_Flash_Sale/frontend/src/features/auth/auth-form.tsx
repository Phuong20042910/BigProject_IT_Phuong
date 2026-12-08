import type { FormEventHandler, ReactNode } from "react";
import Link from "next/link";
import { DEMO_OTP } from "@/features/auth/demo-auth";

export const authInputClass = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 py-2.5 text-base font-normal text-fg focus:border-accent";

export function AuthForm({ title, description, onSubmit, submitLabel, switchPrompt, switchHref, switchLabel, error, children }: {
  title: string;
  description: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  switchPrompt: string;
  switchHref: string;
  switchLabel: string;
  error: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-12">
      <form onSubmit={onSubmit} className="space-y-5 rounded-3xl border border-line bg-surface p-4 shadow-sm min-[375px]:p-6 sm:p-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-fg">{title}</h1>
          <p className="text-sm leading-relaxed text-muted">{description}</p>
        </header>
        {children}
        {error && <p role="alert" className="rounded-xl bg-danger/8 px-3 py-2 text-sm text-danger">{error}</p>}
        <button type="submit" className="motion-press w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-blue-800">
          {submitLabel}
        </button>
        <p className="text-center text-sm text-muted">
          {switchPrompt} <Link href={switchHref} className="font-bold text-accent hover:underline">{switchLabel}</Link>
        </p>
      </form>
    </div>
  );
}

export function PhoneOtpFields({ phone, otp, otpSent, onPhoneChange, onOtpChange, onSendOtp, allowEmail = false }: {
  phone: string;
  otp: string;
  otpSent: boolean;
  onPhoneChange: (value: string) => void;
  onOtpChange: (value: string) => void;
  onSendOtp: () => void;
  allowEmail?: boolean;
}) {
  return (
    <>
      <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="block min-w-0 text-sm font-semibold text-fg">
          {allowEmail ? "Email hoặc số điện thoại" : "Số điện thoại"}
          <input
            type={allowEmail ? "text" : "tel"}
            autoComplete={allowEmail ? "username" : "tel"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            maxLength={allowEmail ? 254 : 20}
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            className={authInputClass}
          />
        </label>
        <button type="button" onClick={onSendOtp} className="motion-press min-h-11 w-full rounded-xl border border-accent/25 bg-accent/8 px-3.5 py-2.5 text-sm font-semibold text-accent hover:bg-accent/15 sm:w-auto">
          {otpSent ? "Gửi lại OTP" : "Gửi OTP demo"}
        </button>
      </div>
      <label className="block text-sm font-semibold text-fg">
        Mã OTP
        <input name="otp" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={otp} onChange={(event) => onOtpChange(event.target.value)} className={authInputClass} />
      </label>
      {otpSent && <p role="status" className="text-sm text-muted">Mã OTP demo <strong className="font-mono text-accent">{DEMO_OTP}</strong></p>}
    </>
  );
}
