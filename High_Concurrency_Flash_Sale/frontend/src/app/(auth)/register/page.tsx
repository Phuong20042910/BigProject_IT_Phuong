"use client";

import { useState, type FormEvent } from "react";
import { AuthForm, PhoneOtpFields, authInputClass } from "@/features/auth/auth-form";
import { useRouter } from "next/navigation";
import { useFlash } from "@/context/flash-context";
import { customerDestination, DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PHONE, DEMO_OTP, findDemoCustomer, findDemoCustomersByEmail, normalizeDemoPhone, saveDemoCustomer } from "@/features/auth/demo-auth";
import type { UserSession } from "@/lib/types";
import { generateUUID } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const { loginUser } = useFlash();
  const [phone, setPhone] = useState("");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");

  function sendOtp() {
    const normalized = normalizeDemoPhone(phone);
    setError(normalized ? "" : "Nhập số điện thoại Việt Nam hợp lệ.");
    setOtpPhone(normalized);
    setOtpCode("");
  }

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const otp = String(form.get("otp") ?? "").trim();
    const normalized = normalizeDemoPhone(phone);

    if (!fullName || !email) {
      setError("Nhập đầy đủ họ tên và email.");
      return;
    }
    if (!normalized || normalized !== otpPhone || otp !== DEMO_OTP) {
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
      title="Đăng ký"
      description="Tạo tài khoản khách hàng FlashStage. Dùng thông tin mẫu để thử trên trình duyệt này."
      onSubmit={register}
      submitLabel="Tạo tài khoản"
      switchPrompt="Đã có tài khoản?"
      switchHref="/login"
      switchLabel="Đăng nhập"
      error={error}
    >
      <label className="block text-sm font-semibold text-fg">
        Họ và tên
        <input name="fullName" autoComplete="name" required maxLength={100} className={authInputClass} />
      </label>
      <label className="block text-sm font-semibold text-fg">
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={254} className={authInputClass} />
      </label>
      <PhoneOtpFields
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
      />
    </AuthForm>
  );
}
