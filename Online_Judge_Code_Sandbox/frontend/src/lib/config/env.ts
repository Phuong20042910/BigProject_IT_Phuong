/* =========================================================
   Cấu hình môi trường Frontend (Enterprise Feature Flags)
   - NEXT_PUBLIC_DEMO_MODE="false" khi lên Production để ẩn toàn bộ nút giả lập
   - NEXT_PUBLIC_API_URL trỏ về Backend API thật
   ========================================================= */

export const APP_ENV = {
  API_BASE_URL: (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/$/, ""),
  IS_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
} as const;
