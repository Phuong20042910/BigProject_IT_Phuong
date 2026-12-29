import type { Metadata } from "next";
import { LiveLogin } from "@/components/live/live-login";

export const metadata: Metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return <LiveLogin mode="register" />;
}
