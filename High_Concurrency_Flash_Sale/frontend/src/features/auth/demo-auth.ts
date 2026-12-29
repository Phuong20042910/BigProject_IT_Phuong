import type { UserRole, UserSession } from "@/lib/types";

export const DEMO_CUSTOMER_ID = "USR-8492";
export const DEMO_CUSTOMER_EMAIL = "minhanh@media.vn";
export const DEMO_CUSTOMER_PHONE = "0909123882";
export const DEMO_OTP = "686868";
export const CUSTOMER_DASHBOARD = "/customer/dashboard";

export const PROFILE_ROUTES: Record<UserRole, string> = {
  CUSTOMER: "/my-tickets/profile",
  ORGANIZER_ADMIN: "/admin/profile",
  GATEKEEPER: "/checkin/profile",
};

const PROFILE_NAME_KEY = "flashstage:demo-profile-name:";
const CUSTOMER_KEY = "flashstage:demo-customer:";

export function normalizeDemoPhone(value: string) {
  const phone = value.trim().replace(/[\s.-]/g, "").replace(/^\+84/, "0");
  return /^0[35789]\d{8}$/.test(phone) ? phone : "";
}

export function findDemoCustomer(phone: string): UserSession | null {
  const record = localStorage.getItem(CUSTOMER_KEY + phone);
  return record ? JSON.parse(record) as UserSession : null;
}

export function findDemoCustomersByEmail(email: string): UserSession[] {
  const matches: UserSession[] = [];
  const normalized = email.trim().toLowerCase();
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith(CUSTOMER_KEY)) continue;
    const customer = findDemoCustomer(key.slice(CUSTOMER_KEY.length));
    if (customer?.email.trim().toLowerCase() === normalized) matches.push(customer);
  }
  return matches;
}

export function saveDemoCustomer(customer: UserSession) {
  localStorage.setItem(CUSTOMER_KEY + customer.phone, JSON.stringify(customer));
}

export function readDemoProfileName(user: UserSession) {
  return localStorage.getItem(PROFILE_NAME_KEY + user.id) || user.fullName;
}

export function saveDemoProfileName(user: UserSession, name: string) {
  localStorage.setItem(PROFILE_NAME_KEY + user.id, name);
}

export function customerDestination(fallback: string) {
  const next = new URLSearchParams(window.location.search).get("next");
  if (next === CUSTOMER_DASHBOARD) return next;
  if (next && /^(?:\/|\/booking|\/events(?:\/[a-z0-9-]+)?|\/flash-sale|\/waiting-room|\/my-tickets(?:\/(?:profile|orders))?|\/checkout\/[a-z0-9-]+)$/i.test(next)) {
    return next;
  }
  return fallback;
}

export function canOpenDashboard(role: UserRole, dashboard: UserRole) {
  return role === dashboard || (role === "ORGANIZER_ADMIN" && dashboard === "GATEKEEPER");
}

export function loginDestination(role: UserRole, fallback: string) {
  if (role === "CUSTOMER") return customerDestination(fallback);
  const next = new URLSearchParams(window.location.search).get("next");
  if (next === "/booking" || next === "/checkin" || next === "/gate-scanner") return next;
  if (role === "GATEKEEPER" && next === "/checkin/profile") return next;
  if (role === "ORGANIZER_ADMIN" && next && /^\/admin(?:\/(?:events|campaigns(?:\/new)?|profile|reconciliation|stress-test|webhooks))?$/.test(next)) return next;
  return fallback;
}
