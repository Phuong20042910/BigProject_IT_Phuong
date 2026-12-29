import type { UserRole, UserSession } from "@/lib/types";
export { demoOnly } from "@/lib/environment";
const origin = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4000";

type ApiUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
};

export type AuthResponse = { user: ApiUser; token: string };

export function toUserSession(user: ApiUser): UserSession {
  return {
    id: user.id,
    fullName: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    phoneVerified: false,
  };
}

export async function backendRequest<T>(
  path: string,
  options: { token?: string; method?: "POST" | "PATCH"; body?: object; signal?: AbortSignal } = {},
): Promise<T> {
  const { token, method, body, signal } = options;
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(new URL(path, origin), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Không kết nối được với backend FlashStage. Hãy kiểm tra dịch vụ API và thử lại.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Backend trả lỗi HTTP ${response.status}.`);
  if (data === null) throw new Error("Backend trả dữ liệu không hợp lệ.");
  return data as T;
}
