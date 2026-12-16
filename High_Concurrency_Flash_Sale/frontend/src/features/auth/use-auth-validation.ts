import { useState, type FocusEvent, type FormEvent } from "react";
import { normalizeDemoPhone } from "./demo-auth";

function fieldError(input: HTMLInputElement, registering: boolean) {
  const { name, value } = input;
  switch (name) {
    case "fullName": return value.trim() ? "" : "Nhập họ và tên.";
    case "email":
      if (!value.trim()) return "Nhập địa chỉ email.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "" : "Nhập email hợp lệ, ví dụ ten@example.com.";
    case "phone": return normalizeDemoPhone(value) ? "" : "Nhập số điện thoại Việt Nam hợp lệ.";
    case "password":
      if (!value) return "Nhập mật khẩu.";
      if (registering && [...value].length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
      return new TextEncoder().encode(value).length <= 512 ? "" : "Mật khẩu vượt quá 512 byte.";
    case "organizationName": return value.trim() ? "" : "Nhập tên tổ chức.";
    default: return "";
  }
}

export function useAuthValidation(registering = false) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(form: HTMLFormElement) {
    const next: Record<string, string> = {};
    let firstInvalid: HTMLInputElement | undefined;
    for (const input of form.querySelectorAll<HTMLInputElement>("input[name]:enabled")) {
      const error = fieldError(input, registering);
      if (!error) continue;
      next[input.name] = error;
      firstInvalid ??= input;
    }
    setErrors(next);
    firstInvalid?.focus();
    return !firstInvalid;
  }

  function update(target: EventTarget | null, touchedOnly: boolean) {
    if (!(target instanceof HTMLInputElement) || !target.name || target.disabled) return;
    const { name } = target;
    const error = fieldError(target, registering);
    setErrors((current) => {
      if ((touchedOnly && !Object.hasOwn(current, name)) || current[name] === error) return current;
      return { ...current, [name]: error };
    });
  }

  return {
    errors,
    validate,
    handlers: {
      noValidate: true,
      onBlur: (event: FocusEvent<HTMLFormElement>) => update(event.target, false),
      onChange: (event: FormEvent<HTMLFormElement>) => update(event.target, true),
    },
  };
}
