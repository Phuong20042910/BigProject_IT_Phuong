"use client";

import { useRouter } from "next/navigation";
import { Check, Code2, Cpu, KeyRound, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 md:p-8">
      <div className="w-full max-w-5xl">
        {/* Top brand + tenant switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="size-6 stroke-[2.2] text-primary" />
            <span className="text-xl font-bold tracking-tight text-fg">codespace</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted">Tổ chức:</span>
            {TENANTS.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setTenantSlug(t.slug)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 font-mono transition-colors",
                  t.slug === tenant.slug
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "border-line bg-card text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {t.slug}.codespace.vn
              </button>
            ))}
          </div>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-sm md:grid-cols-2">
          {/* Left Deep Forest Panel (matches Figma dark green hero card) */}
          <div className="flex flex-col justify-between bg-[#103b30] p-8 text-white md:p-10">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#b8f0dc]">
                <span>{tenant.shortName}</span>
                <span>·</span>
                <span>Gói {tenant.plan}</span>
              </div>

              <div>
                <h1 className="text-2xl leading-snug font-bold tracking-tight">{tenant.name}</h1>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{tenant.description}</p>
              </div>

              <div className="space-y-1.5 text-xs text-white/75">
                <div>{tenant.members}</div>
                <div className="font-mono text-[#9de6cc]">https://{tenant.slug}.codespace.vn</div>
              </div>

              <div>
                <div className="mb-2 text-[11px] font-medium tracking-wider text-white/55 uppercase">
                  Tính năng đã kích hoạt
                </div>
                <div className="flex flex-wrap gap-2">
                  {features.map((f) => (
                    <span
                      key={f.label}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium",
                        f.on ? "bg-white/12 text-[#d6f3e8]" : "bg-white/5 text-white/40 line-through",
                      )}
                    >
                      {f.on ? <Check className="size-3" /> : <X className="size-3" />}
                      {f.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/12 pt-6 text-xs text-white/80">
              <div className="flex flex-col gap-1.5">
                <Cpu className="size-4 text-[#8be3c3]" />
                Docker Sandbox cách ly
              </div>
              <div className="flex flex-col gap-1.5">
                <ShieldCheck className="size-4 text-[#8be3c3]" />
                Chống gian lận realtime
              </div>
              <div className="flex flex-col gap-1.5">
                <Sparkles className="size-4 text-[#8be3c3]" />
                AI Tutor gợi ý lỗi
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="flex flex-col justify-center gap-4 p-8 md:p-10">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                Đăng nhập tài khoản
              </div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-fg">
                Chào mừng trở lại {tenant.shortName}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Sử dụng tài khoản tổ chức để luyện tập và tham gia kỳ thi.
              </p>
            </div>

            <div>
              <label className="label">Email tổ chức</label>
              <input className="input" defaultValue={`student@${tenant.slug}.edu.vn`} />
            </div>

            <div>
              <label className="label">Mật khẩu</label>
              <input className="input" type="password" defaultValue="Password123!" />
            </div>

            <Button variant="primary" size="lg" onClick={login} className="mt-1 w-full">
              <Lock /> Đăng nhập
            </Button>
            <Button variant="secondary" size="lg" onClick={login} className="w-full">
              <KeyRound /> Đăng nhập bằng SSO của {tenant.shortName}
            </Button>

            <p className="text-center text-xs text-muted">
              Chưa có tài khoản?{" "}
              <span className="cursor-pointer font-medium text-primary hover:underline">Nhập mã mời</span>
            </p>

            <div className="rounded-xl border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-muted">
              Host: {tenant.slug}.codespace.vn → resolve{" "}
              <span className="font-semibold text-primary">tenant_id = &apos;{tenant.id}&apos;</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
