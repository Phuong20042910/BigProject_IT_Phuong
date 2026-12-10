"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Code2, Cpu, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { useApp } from "@/context/app-context";
import { authApi, type AuthTenant } from "@/lib/api/services/auth.api";
import { ApiError } from "@/lib/api/client";
import { ROLE_HOME } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FormMode = "login" | "register";

export default function LoginPage() {
  const { isAuthenticated, isLoading, login, register, role } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState<FormMode>("login");
  const [tenants, setTenants] = useState<AuthTenant[]>([]);
  const [tenantSlug, setTenantSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void authApi.listTenants()
      .then((items) => {
        if (cancelled) return;
        setTenants(items);
        setTenantSlug((current) => current || items[0]?.slug || "");
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Không tải được danh sách tổ chức.");
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace(ROLE_HOME[role]);
  }, [isAuthenticated, isLoading, role, router]);

  const selectedTenant = useMemo(
    () => tenants.find((item) => item.slug === tenantSlug) ?? tenants[0],
    [tenantSlug, tenants],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const activeRole = mode === "login"
        ? await login({ email, password, tenantSlug })
        : await register({ email, password, fullName, tenantSlug });
      router.replace(ROLE_HOME[activeRole]);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Không thể kết nối hệ thống xác thực.");
    } finally {
      setPending(false);
    }
  };

  const features = [
    { on: true, label: "Chấm bài tự động" },
    { on: true, label: "Quản lý kỳ thi" },
    { on: true, label: "Quản lý quyền theo tổ chức" },
    { on: false, label: "SSO chưa cấu hình" },
  ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 md:p-8">
      <div className="w-full max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" aria-label="Về Trang chủ Codespace" className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Code2 className="size-6 stroke-[2.2] text-primary" />
            <span className="text-xl font-bold tracking-tight text-fg">codespace</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted">Tổ chức:</span>
            {tenants.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTenantSlug(item.slug)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 font-mono transition-colors",
                  item.slug === selectedTenant?.slug
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "border-line bg-card text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {item.slug}.codespace.vn
              </button>
            ))}
            {tenants.length === 0 && <span className="text-muted">Đang tải…</span>}
          </div>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-sm md:grid-cols-2">
          <div className="flex flex-col justify-between bg-[#103b30] p-8 text-white md:p-10">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#b8f0dc]">
                <span>{selectedTenant?.shortName || "Online Judge"}</span>
                {selectedTenant?.plan && <><span>·</span><span>Gói {selectedTenant.plan}</span></>}
              </div>

              <div>
                <h1 className="text-2xl leading-snug font-bold tracking-tight">
                  {selectedTenant?.name || "Nền tảng luyện lập trình"}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Đăng nhập bằng tài khoản được cấp trong tổ chức để luyện tập và tham gia kỳ thi.
                </p>
              </div>

              {selectedTenant && (
                <div className="font-mono text-xs text-[#9de6cc]">{selectedTenant.slug}.codespace.vn</div>
              )}

              <div>
                <div className="mb-2 text-[11px] font-medium tracking-wider text-white/55 uppercase">
                  Nền tảng
                </div>
                <div className="flex flex-wrap gap-2">
                  {features.map((feature) => (
                    <span
                      key={feature.label}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium",
                        feature.on ? "bg-white/12 text-[#d6f3e8]" : "bg-white/5 text-white/40 line-through",
                      )}
                    >
                      {feature.on ? <Check className="size-3" /> : <X className="size-3" />}
                      {feature.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/12 pt-6 text-xs text-white/80">
              <div className="flex flex-col gap-1.5"><Cpu className="size-4 text-[#8be3c3]" />Môi trường chấm bài</div>
              <div className="flex flex-col gap-1.5"><ShieldCheck className="size-4 text-[#8be3c3]" />Phân quyền theo tài khoản</div>
              <div className="flex flex-col gap-1.5"><Sparkles className="size-4 text-[#8be3c3]" />Theo dõi kỳ thi</div>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-4 p-8 md:p-10">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                {mode === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản"}
              </div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-fg">
                {mode === "login" ? `Chào mừng trở lại ${selectedTenant?.shortName ?? ""}` : "Tham gia tổ chức"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {mode === "login"
                  ? "Quyền truy cập được xác định theo tài khoản của bạn."
                  : "Tài khoản mới sẽ được cấp vai trò thí sinh."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "register" && (
                <div>
                  <label className="label" htmlFor="fullName">Họ và tên</label>
                  <input id="fullName" className="input" autoComplete="name" required maxLength={120}
                    value={fullName} onChange={(event) => setFullName(event.target.value)} />
                </div>
              )}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" className="input" type="email" autoComplete="email" required
                  value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="password">Mật khẩu</label>
                <input id="password" className="input" type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={mode === "register" ? 6 : 1} maxLength={128} required
                  value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>

              {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/8 px-3 py-2 text-sm text-danger">{error}</p>}

              <Button variant="primary" size="lg" type="submit" disabled={pending || isLoading || !tenantSlug} className="mt-1 w-full">
                <Lock /> {pending ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
              </Button>
            </form>

            <p className="text-center text-xs text-muted">
              {mode === "login" ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
              <button
                type="button"
                onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}
                className="font-medium text-primary hover:underline"
              >
                {mode === "login" ? "Tạo tài khoản" : "Đăng nhập"}
              </button>
            </p>

            <div className="rounded-xl border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-muted">
              {selectedTenant
                ? <>Tổ chức: <span className="font-semibold text-primary">{selectedTenant.slug}</span> · Vai trò được lấy từ tài khoản</>
                : "Không có tổ chức khả dụng. Hãy kiểm tra backend và dữ liệu tenant."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
