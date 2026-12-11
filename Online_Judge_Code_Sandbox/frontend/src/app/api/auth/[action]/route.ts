import { NextRequest, NextResponse } from "next/server";

const REFRESH_COOKIE = "codespace_refresh";
const REFRESH_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function backendBaseUrl() {
  return (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/$/, "");
}

export async function POST(request: NextRequest) {
  const action = request.nextUrl.pathname.split("/").filter(Boolean).at(-1);
  if (!action || !["login", "register", "refresh", "logout", "switch-tenant"].includes(action)) {
    return NextResponse.json({ message: "Auth endpoint not found" }, { status: 404 });
  }

  let body: Record<string, unknown> = {};
  if (action !== "refresh" && action !== "logout") {
    body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (action === "refresh" && !refreshToken) {
    return NextResponse.json({ message: "No refresh session" }, { status: 401 });
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  const tenantSlug = typeof body.tenantSlug === "string" ? body.tenantSlug : undefined;
  if (tenantSlug) headers.set("X-Tenant-ID", tenantSlug);
  const authorization = request.headers.get("Authorization");
  if (action === "switch-tenant" && authorization) headers.set("Authorization", authorization);

  const requestBody = action === "refresh"
    ? { refreshToken }
    : action === "logout"
      ? { refreshToken }
      : body;

  let upstream: Response;
  try {
    upstream = await fetch(`${backendBaseUrl()}/api/v1/auth/${action}`, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });
  } catch {
    const response = NextResponse.json({ message: "Không kết nối được backend xác thực." }, { status: 502 });
    if (action === "logout") clearRefreshCookie(response);
    return response;
  }

  const result = (await upstream.json().catch(() => ({}))) as Record<string, unknown>;
  if (!upstream.ok) {
    const response = NextResponse.json(result, { status: upstream.status });
    if (action === "logout" || (action === "refresh" && upstream.status === 401)) clearRefreshCookie(response);
    return response;
  }

  const rotatedRefreshToken = typeof result.refreshToken === "string" ? result.refreshToken : null;
  delete result.refreshToken;
  const response = NextResponse.json(result);

  if (action === "logout") {
    clearRefreshCookie(response);
  } else if (rotatedRefreshToken) {
    response.cookies.set(REFRESH_COOKIE, rotatedRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
      maxAge: REFRESH_MAX_AGE_SECONDS,
    });
  }

  return response;
}

function clearRefreshCookie(response: NextResponse) {
  response.cookies.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 0,
  });
}
