"use client";

import { useRouter } from "next/navigation";
import { Check, Cpu, KeyRound, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { useApp } from "@/context/app-context";
import { TENANTS } from "@/lib/mock/tenants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const { tenant, setTenantSlug, setRole } = useApp();
  const router = useRouter();

  const features = [
    { on: tenant.features.aiTutor, label: "AI Tutor" },
    { on: tenant.features.proctoring, label: "Proctoring" },
    { on: tenant.features.codePlayback, label: "Code Playback" },
    { on: tenant.features.plagiarismScan, label: "Quét đạo văn AST" },
  ];

  const login = () => {
    setRole("CT");
    router.push("/problems");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      {/* nền trang trí */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 size-[700px] -translate-x-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-700"
        style={{ background: `radial-gradient(circle, ${tenant.brandColor}, transparent 65%)` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] bg-[size:48px_48px] opacity-40" />

      <div className="relative w-full max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-muted">Mô phỏng truy cập subdomain:</span>
          {TENANTS.map((t) => (
            <button
              key={t.slug}
              onClick={() => setTenantSlug(t.slug)}
              className={cn(
                "rounded-full border px-3 py-1.5 font-mono transition",
                t.slug === tenant.slug
                  ? "border-primary/50 bg-primary/15 text-fg"
                  : "border-line text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {t.slug}.codejudge.vn
            </button>
          ))}
        </div>

        <div className="grid overflow-hidden rounded-2xl border border-line bg-card/80 shadow-2xl shadow-black/40 backdrop-blur md:grid-cols-2">
          {/* Thương hiệu tenant */}
          <div
            className="relative flex flex-col gap-6 p-8 md:p-10"
            style={{ background: `linear-gradient(145deg, ${tenant.brandColor}26, transparent 60%)` }}
          >
            <div
              className="flex size-14 items-center justify-center rounded-xl text-sm font-black text-white shadow-lg"
              style={{ background: tenant.brandColor }}
            >
              {tenant.shortName}
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
              <p className="mt-1.5 text-sm text-muted">{tenant.description}</p>
            </div>
            <div className="space-y-2 text-sm text-muted">
              <div>👥 {tenant.members}</div>
              <div className="font-mono text-xs">🌐 https://{tenant.slug}.codejudge.vn</div>
            </div>
            <div>
              <div className="mb-2 text-xs text-subtle">Tính năng Tenant Admin đã bật</div>
              <div className="flex flex-wrap gap-2">
                {features.map((f) => (
                  <span
                    key={f.label}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs",
                      f.on ? "bg-success/12 text-success" : "bg-elevated text-subtle line-through",
                    )}
                  >
                    {f.on ? <Check className="size-3" /> : <X className="size-3" />}
                    {f.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-auto grid grid-cols-3 gap-3 border-t border-line pt-6 text-xs text-muted">
              <div className="flex flex-col gap-1">
                <Cpu className="size-4 text-primary" />
                Docker Sandbox cách ly
              </div>
              <div className="flex flex-col gap-1">
                <ShieldCheck className="size-4 text-primary" />
                Chống gian lận realtime
              </div>
              <div className="flex flex-col gap-1">
                <Sparkles className="size-4 text-primary" />
                AI Tutor gợi ý lỗi
              </div>
            </div>
          </div>

          {/* Form đăng nhập */}
          <div className="flex flex-col justify-center gap-4 border-t border-line p-8 md:border-t-0 md:border-l md:p-10">
            <div>
              <h2 className="text-lg font-semibold">Đăng nhập vào {tenant.shortName}</h2>
              <p className="mt-1 text-sm text-muted">Sử dụng tài khoản do tổ chức cấp.</p>
            </div>
            <div>
              <label className="label">Email tổ chức</label>
              <input className="input" defaultValue={`an.nv2026@${tenant.slug}.edu.vn`} />
            </div>
            <div>
              <label className="label">Mật khẩu</label>
              <input className="input" type="password" defaultValue="12345678" />
            </div>
            <Button variant="primary" size="lg" onClick={login}>
              <Lock /> Đăng nhập
            </Button>
            <Button variant="secondary" size="lg" onClick={login}>
              <KeyRound /> Đăng nhập bằng SSO của {tenant.shortName}
            </Button>
            <p className="text-center text-xs text-muted">
              Chưa có tài khoản? <span className="cursor-pointer text-primary hover:underline">Nhập mã mời</span>
            </p>
            <div className="rounded-lg border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-subtle">
              Host: {tenant.slug}.codejudge.vn → middleware xác định{" "}
              <span className="text-primary">tenant_id = &apos;{tenant.id}&apos;</span> → mọi truy vấn tự lọc theo tenant.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
