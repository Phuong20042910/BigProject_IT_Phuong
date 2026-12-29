import type { ComponentPropsWithoutRef, FormEventHandler, ReactNode } from "react";
import { ArrowDownRight, ArrowRight, CircleAlert, LoaderCircle, Ticket } from "lucide-react";
import Link from "next/link";
import { DEMO_OTP } from "@/features/auth/demo-auth";

export const authInputClass = "block min-h-12 w-full min-w-0 rounded-xl border border-line bg-bg px-3 py-2.5 text-base font-normal text-fg outline-none placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/25 disabled:opacity-70";

export function AuthForm({ title, description, onSubmit, submitLabel, switchPrompt, switchHref, switchLabel, error, busy, validation, children }: {
  title: string;
  description: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  switchPrompt: string;
  switchHref: string;
  switchLabel: string;
  error: string;
  busy?: boolean;
  validation?: Pick<ComponentPropsWithoutRef<"form">, "noValidate" | "onBlur" | "onChange">;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:py-14">
      <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-xl shadow-slate-950/5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <aside className="relative isolate flex min-h-32 flex-col justify-end overflow-hidden bg-[#101537] px-5 py-5 text-white sm:px-8 md:min-h-[35rem] md:px-8 md:py-9 lg:px-10">
          <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[url('/images/hero-ticket-illustration.jpg')] bg-cover bg-[position:center_45%] md:bg-center" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#101537] via-[#101537]/85 to-[#101537]/35 md:bg-linear-to-t md:from-[#101537] md:via-[#101537]/70 md:to-[#171a42]/20" />
          <div className="flex w-fit flex-wrap items-center gap-3 md:block md:space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <span className="grid size-8 place-items-center rounded-lg bg-[#242b5c] ring-1 ring-white/25">
                <Ticket aria-hidden="true" className="size-4 text-indigo-200" />
              </span>
              FlashStage
            </div>
            <p className="hidden max-w-xs text-balance text-3xl leading-tight font-bold tracking-tight md:block lg:text-4xl">Vé sự kiện và ưu đãi Flash Sale</p>
            <Link href="/booking" className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/30 bg-[#141938] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#2b3467] md:min-h-10 md:px-4 md:text-sm">
              Khám phá sự kiện <ArrowDownRight aria-hidden="true" className="size-4 text-indigo-200" />
            </Link>
          </div>
        </aside>
        <div className="flex min-w-0 items-center px-5 py-7 sm:px-9 md:py-10 lg:px-14">
          <form {...validation} onSubmit={onSubmit} className="auth-enter mx-auto w-full max-w-lg space-y-5">
            <header className="space-y-2">
              <h1 className="text-3xl leading-tight font-bold tracking-tight text-fg lg:text-4xl">{title}</h1>
              <p className="text-sm leading-6 text-muted">{description}</p>
            </header>
            <fieldset disabled={busy} className="min-w-0 space-y-4">{children}</fieldset>
            {error && (
              <div role="alert" className="auth-enter flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/8 px-3 py-2.5 text-sm leading-5 text-danger">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <button type="submit" disabled={busy} className="motion-press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-sm shadow-blue-950/15 transition-colors hover:bg-blue-800 disabled:cursor-wait disabled:opacity-65">
              {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
              <span>{busy ? "Đang xử lý…" : submitLabel}</span>
              {!busy && <ArrowRight aria-hidden="true" className="size-4" />}
            </button>
            <p className="border-t border-line pt-4 text-center text-sm text-muted">
              {switchPrompt} <Link href={switchHref} className="font-semibold text-accent underline-offset-4 hover:underline">{switchLabel}</Link>
            </p>
          </form>
        </div>
      </div>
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
            className={`mt-1.5 ${authInputClass}`}
          />
        </label>
        <button type="button" onClick={onSendOtp} className="motion-press min-h-11 w-full rounded-xl border border-accent/25 bg-accent/8 px-3.5 py-2.5 text-sm font-semibold text-accent hover:bg-accent/15 sm:w-auto">
          {otpSent ? "Gửi lại OTP" : "Gửi OTP demo"}
        </button>
      </div>
      <label className="block text-sm font-semibold text-fg">
        Mã OTP
        <input name="otp" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={otp} onChange={(event) => onOtpChange(event.target.value)} className={`mt-1.5 ${authInputClass}`} />
      </label>
      {otpSent && <p role="status" className="text-sm text-muted">Mã OTP demo <strong className="font-mono text-accent">{DEMO_OTP}</strong></p>}
    </>
  );
}
