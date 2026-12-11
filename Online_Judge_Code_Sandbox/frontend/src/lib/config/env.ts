/* =========================================================
   Cấu hình môi trường Frontend
   - Kết nối trực tiếp với Backend API qua NEXT_PUBLIC_API_URL
   ========================================================= */

export const APP_ENV = {
  API_BASE_URL: process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:3001",
  IS_DEMO_MODE: false,
  USE_LIVE_API: true,
} as const;
