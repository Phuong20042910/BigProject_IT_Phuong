import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gộp className có điều kiện + loại bỏ class Tailwind xung đột */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Định dạng giây -> mm:ss */
export function formatMMSS(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Định dạng giây -> hh:mm:ss */
export function formatHMS(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  return `${String(h).padStart(2, "0")}:${formatMMSS(s % 3600)}`;
}

/** Số có dấu chấm phân cách hàng nghìn kiểu Việt Nam */
export function formatNumber(n: number) {
  return n.toLocaleString("vi-VN");
}

/** Lấy chữ cái đầu của tên cuối (Nguyễn Văn An -> A) */
export function initials(name: string) {
  const parts = name.replace(/^(PGS\.|TS\.|ThS\.)\s*/, "").trim().split(/\s+/);
  return (parts[parts.length - 1]?.[0] ?? "?").toUpperCase();
}
