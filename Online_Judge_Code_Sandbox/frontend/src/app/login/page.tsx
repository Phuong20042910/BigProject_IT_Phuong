import type { Metadata } from "next";
import { LiveLogin } from "@/components/live/live-login";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return <LiveLogin mode="login" />;
}
