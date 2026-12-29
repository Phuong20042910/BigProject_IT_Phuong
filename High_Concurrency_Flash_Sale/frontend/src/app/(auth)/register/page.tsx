"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Building2, Mail, Phone, UserRound } from "lucide-react";
import { AuthForm, PhoneOtpFields, authInputClass } from "@/features/auth/auth-form";
import { AuthField, PasswordField } from "@/features/auth/auth-fields";
import { useAuthValidation } from "@/features/auth/use-auth-validation";
import { useRouter } from "next/navigation";
import { useFlash } from "@/context/flash-context";
import { customerDestination, DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PHONE, DEMO_OTP, findDemoCustomer, findDemoCustomersByEmail, normalizeDemoPhone, saveDemoCustomer } from "@/features/auth/demo-auth";
import type { UserSession } from "@/lib/types";
import { generateUUID } from "@/lib/utils";
import { backendRequest, demoOnly, toUserSession, type AuthResponse } from "@/lib/backend-api";

export default function RegisterPage() {
  const router = useRouter();
  const { loginUser } = useFlash();
  const [phone, setPhone] = useState("");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [managerSetup, setManagerSetup] = useState<"loading" | "available" | "closed" | "error">("loading");
  const [optionsRequest, setOptionsRequest] = useState(0);
  const [role, setRole] = useState<"CUSTOMER" | "ORGANIZER_ADMIN">("CUSTOMER");
  const validation = useAuthValidation(true);
  const setupToken = useRef("");

  useEffect(() => {
    if (demoOnly) return;
    const match = /^#manager-setup=([a-f0-9]{64})$/.exec(window.location.hash);
    if (match) {
      setupToken.current = match[1];
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    const controller = new AbortController();
    backendRequest<{ managerSetupAvailable: boolean }>("/api/auth/registration-options", { signal: controller.signal })
      .then((options) => {
        if (!controller.signal.aborted) {
          setManagerSetup(options.managerSetupAvailable ? "available" : "closed");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setManagerSetup("error");
      });
    return () => controller.abort();
  }, [optionsRequest]);

  function sendOtp() {
    const normalized = normalizeDemoPhone(phone);
    setError(normalized ? "" : "Nhập số điện thoại Việt Nam hợp lệ.");
    setOtpPhone(normalized);
    setOtpCode("");
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!demoOnly) {
      setError("");
      if (!validation.validate(event.currentTarget)) return;
    }
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const normalized = normalizeDemoPhone(demoOnly ? phone : String(form.get("phone") ?? ""));

    if (!fullName || !email) {
      setError("Nhập đầy đủ họ tên và email.");
      return;
    }
    if (!normalized) {
      setError("Nhập số điện thoại Việt Nam hợp lệ.");
      return;
    }
    if (!demoOnly) {
      const password = String(form.get("password") ?? "");
      setBusy(true);
      setError("");
      const managerSetup = role === "ORGANIZER_ADMIN" ? {
        role,
        organizationName: String(form.get("organizationName") ?? "").trim(),
        setupToken: setupToken.current,
      } : {};
      try {
        const { user, token } = await backendRequest<AuthResponse>("/api/auth/register", {
          method: "POST", body: { name: fullName, email, phone: normalized, password, ...managerSetup },
        });
        loginUser(toUserSession(user), token);
        router.push(user.role === "ORGANIZER_ADMIN" ? "/admin/events" : customerDestination("/booking"));
      } catch (error) {
        setError(error instanceof Error ? error.message : "Đăng ký thất bại.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (normalized !== otpPhone || otpCode.trim() !== DEMO_OTP) {
      setError("Hãy gửi OTP cho số điện thoại hiện tại và nhập đúng mã demo.");
      return;
    }

    const customer: UserSession = {
      id: generateUUID(),
      role: "CUSTOMER",
      fullName,
      email,
      phone: normalized,
      phoneVerified: true,
    };
    try {
      if (normalized === DEMO_CUSTOMER_PHONE || findDemoCustomer(normalized)) {
        setError("Số điện thoại đã có tài khoản. Vui lòng đăng nhập.");
        return;
      }
      if (email === DEMO_CUSTOMER_EMAIL || findDemoCustomersByEmail(email).length > 0) {
        setError("Email đã có tài khoản. Vui lòng đăng nhập.");
        return;
      }
      saveDemoCustomer(customer);
    } catch {
      setError("Trình duyệt không lưu được tài khoản demo.");
      return;
    }
    loginUser(customer);
    router.push(customerDestination("/"));
  }

  return (
    <AuthForm
      title="Tạo tài khoản"
      description={role === "ORGANIZER_ADMIN" ? "Tạo tài khoản Manager và tổ chức của bạn." : demoOnly ? "Tạo tài khoản khách hàng FlashStage bằng OTP demo." : "Tạo tài khoản khách hàng để đặt vé trên FlashStage."}
      onSubmit={register}
      submitLabel="Tạo tài khoản"
      switchPrompt="Đã có tài khoản?"
      switchHref="/login"
      switchLabel="Đăng nhập"
      error={error}
      busy={busy}
      validation={demoOnly ? undefined : validation.handlers}
    >
      {!demoOnly && (
        <label className="block space-y-1.5 text-sm font-semibold text-fg">
          Loại tài khoản
          <select name="role" className={authInputClass} value={role} onChange={(event) => {
            setRole(event.target.value === "ORGANIZER_ADMIN" ? "ORGANIZER_ADMIN" : "CUSTOMER");
            setError("");
          }}>
            <option value="CUSTOMER">Khách hàng</option>
            {managerSetup === "available" && <option value="ORGANIZER_ADMIN">Manager</option>}
          </select>
        </label>
      )}
      {!demoOnly && managerSetup === "error" && (
        <button type="button" className="text-sm font-semibold text-accent underline" onClick={() => {
          setManagerSetup("loading");
          setOptionsRequest((value) => value + 1);
        }}>Chưa tải được tùy chọn Manager. Thử lại</button>
      )}
      <AuthField label="Họ và tên" icon={UserRound} name="fullName" autoComplete="name" required maxLength={100} error={validation.errors.fullName} />
      <AuthField label="Email" icon={Mail} name="email" type="email" autoComplete="email" required maxLength={254} error={validation.errors.email} />
      {demoOnly ? <PhoneOtpFields
        phone={phone}
        otp={otpCode}
        otpSent={Boolean(otpPhone)}
        onPhoneChange={(value) => {
          setPhone(value);
          setOtpPhone("");
          setOtpCode("");
          setError("");
        }}
        onOtpChange={setOtpCode}
        onSendOtp={sendOtp}
      /> : <>
        <AuthField label="Số điện thoại" icon={Phone} name="phone" type="tel" autoComplete="tel" required maxLength={24} error={validation.errors.phone} />
        <PasswordField registering error={validation.errors.password} />
        {role === "ORGANIZER_ADMIN" && <div className="auth-enter space-y-4">
          <AuthField label="Tên tổ chức" icon={Building2} name="organizationName" autoComplete="organization" required maxLength={100} error={validation.errors.organizationName} />
        </div>}
      </>}
    </AuthForm>
  );
}
