"use client";

import { findDemoCustomer, findDemoCustomersByEmail, normalizeDemoPhone, CUSTOMER_DASHBOARD, DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_ID, DEMO_CUSTOMER_PHONE, DEMO_OTP, loginDestination } from "@/features/auth/demo-auth";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogOut, Mail, UserCheck } from "lucide-react";
import { AuthForm, PhoneOtpFields } from "@/features/auth/auth-form";
import { AuthField, PasswordField } from "@/features/auth/auth-fields";
import { useAuthValidation } from "@/features/auth/use-auth-validation";
import { useFlash } from "@/context/flash-context";
import type { UserRole, UserSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { backendRequest, demoOnly, toUserSession, type AuthResponse } from "@/lib/backend-api";

const ROLE_PRESETS: {
  role: UserRole;
  title: string;
  name: string;
  email: string;
  phone: string;
  redirect: string;
}[] = [
  {
    role: "CUSTOMER",
    title: "Khán giả / Khách hàng",
    name: "Nguyễn Minh Anh",
    email: DEMO_CUSTOMER_EMAIL,
    phone: DEMO_CUSTOMER_PHONE,
    redirect: CUSTOMER_DASHBOARD,
  },
  {
    role: "ORGANIZER_ADMIN",
    title: "Quản trị Sự kiện & SRE",
    name: "Trần Quốc Bảo (Media Ops)",
    email: "ops@flashstage.vn",
    phone: "0901 888 999",
    redirect: "/admin",
  },
  {
    role: "GATEKEEPER",
    title: "Nhân viên Soát vé (Gatekeeper)",
    name: "Lê Hoàng Nam (Gate A1)",
    email: "gatekeeper@flashstage.vn",
    phone: "0912 456 789",
    redirect: "/checkin",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, loginUser, logoutUser } = useFlash();

  const [phone, setPhone] = useState(user?.phone || "");
  const [challenge, setChallenge] = useState<{ account: UserSession; redirect: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const validation = useAuthValidation();
  const [error, setError] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>(user?.role || "CUSTOMER");

  function handleSendOtp() {
    const identifier = phone.trim();
    if (!identifier) {
      setError("Nhập email hoặc số điện thoại của bạn.");
      return;
    }
    const normalizedPhone = normalizeDemoPhone(identifier);
    const normalizedEmail = identifier.toLowerCase();
    const preset = ROLE_PRESETS.find((item) => item.role === selectedRole) ?? ROLE_PRESETS[0];
    let account: UserSession | null = null;

    if (normalizedPhone === normalizeDemoPhone(preset.phone) || normalizedEmail === preset.email) {
      account = {
        id: preset.role === "CUSTOMER" ? DEMO_CUSTOMER_ID : preset.role,
        fullName: preset.name,
        email: preset.email,
        phone: normalizeDemoPhone(preset.phone),
        phoneVerified: true,
        role: preset.role,
      };
    } else if (selectedRole === "CUSTOMER") {
      try {
        if (normalizedPhone) {
          account = findDemoCustomer(normalizedPhone);
        } else if (normalizedEmail.includes("@")) {
          const matches = findDemoCustomersByEmail(normalizedEmail);
          if (matches.length > 1) {
            setError("Email này gắn với nhiều hồ sơ demo. Hãy dùng số điện thoại.");
            return;
          }
          account = matches[0] ?? null;
        }
      } catch {
        setError("Trình duyệt không đọc được tài khoản demo.");
        return;
      }
    }

    if (!account) {
      setError("Chưa tìm thấy tài khoản cho email hoặc số điện thoại này.");
      return;
    }

    setChallenge({ account, redirect: preset.redirect });
    setError("");
    setOtpCode("");
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!demoOnly) {
      setError("");
      if (!validation.validate(event.currentTarget)) return;
      const form = new FormData(event.currentTarget);
      const email = String(form.get("email") ?? "").trim();
      const password = String(form.get("password") ?? "");
      setError("");
      setBusy(true);
      try {
        const { user: apiUser, token } = await backendRequest<AuthResponse>("/api/auth/login", {
          method: "POST", body: { email, password },
        });
        const session = toUserSession(apiUser);
        const destination = session.role === "ORGANIZER_ADMIN" ? "/admin" : "/booking";
        loginUser(session, token);
        router.push(loginDestination(session.role, destination));
      } catch (error) {
        setError(error instanceof Error ? error.message : "Đăng nhập thất bại.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (!challenge || otpCode.trim() !== DEMO_OTP) {
      setError("Hãy yêu cầu OTP và nhập đúng mã demo.");
      return;
    }
    const { account, redirect } = challenge;
    loginUser(account);
    router.push(loginDestination(account.role, redirect));
  }

  return (
    <AuthForm
      title="Đăng nhập"
      description={demoOnly ? "Dùng email hoặc số điện thoại đã đăng ký." : "Dùng email và mật khẩu của tài khoản FlashStage."}
      onSubmit={handleLogin}
      submitLabel="Đăng nhập"
      switchPrompt="Chưa có tài khoản?"
      switchHref="/register"
      switchLabel="Đăng ký khách hàng"
      error={error}
      busy={busy}
      validation={demoOnly ? undefined : validation.handlers}
    >
      {user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/8 p-3 text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <UserCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
            <span className="break-words text-fg">Đang đăng nhập: <strong>{user.fullName}</strong></span>
          </div>
          <button type="button" onClick={() => {
            logoutUser();
            setSelectedRole("CUSTOMER");
            setPhone("");
            setChallenge(null);
            setOtpCode("");
            setError("");
          }} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-fg">
            <LogOut aria-hidden="true" className="size-3.5" />
            Đăng xuất
          </button>
        </div>
      )}
      {demoOnly ? <PhoneOtpFields
        allowEmail
        phone={phone}
        otp={otpCode}
        otpSent={Boolean(challenge)}
        onPhoneChange={(value) => {
          setPhone(value);
          setSelectedRole("CUSTOMER");
          setChallenge(null);
          setOtpCode("");
          setError("");
        }}
        onOtpChange={setOtpCode}
        onSendOtp={handleSendOtp}
      /> : <>
        <AuthField label="Email" icon={Mail} name="email" type="email" autoComplete="username" defaultValue={user?.email} required maxLength={254} error={validation.errors.email} />
        <PasswordField error={validation.errors.password} />
      </>}
      {demoOnly && <details className="rounded-xl border border-line bg-bg p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-fg">Tài khoản mẫu để kiểm thử</summary>
        <div className="mt-3 grid gap-2">
          {ROLE_PRESETS.map((item) => {
            const active = selectedRole === item.role && (normalizeDemoPhone(phone) === normalizeDemoPhone(item.phone) || phone.trim().toLowerCase() === item.email);
            return (
              <button
                key={item.role}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedRole(item.role);
                  setPhone(item.phone);
                  setChallenge(null);
                  setOtpCode("");
                  setError("");
                }}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold",
                  active ? "border-accent bg-accent/8 text-accent" : "border-line bg-surface text-fg hover:border-line-strong"
                )}
              >
                {item.title}
                {active && <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </details>}
    </AuthForm>
  );
}
