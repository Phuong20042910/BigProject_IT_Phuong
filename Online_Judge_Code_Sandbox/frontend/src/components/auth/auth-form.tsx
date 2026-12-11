"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Building2, Check, ChevronDown, Code2, Eye, EyeOff, LockKeyhole, Mail, Terminal, UserRound } from "lucide-react";

export type AuthMode = "login" | "register";
export type AuthFields = { name: string; email: string; password: string; tenant: string };
export type AuthTenant = { slug: string; name: string };

export function AuthForm({ mode, tenants, tenant, onTenantChange, onSubmit, busy = false, error, tenantError, onRetryTenants, onDemo }: {
  mode: AuthMode;
  tenants: AuthTenant[];
  tenant: string;
  onTenantChange: (slug: string) => void;
  onSubmit: (fields: AuthFields) => void;
  busy?: boolean;
  error?: string;
  tenantError?: string;
  onRetryTenants?: () => void;
  onDemo?: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const registering = mode === "register";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    onSubmit({
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
      tenant,
    });
  }

  return <main className="cj-auth-page">
    <aside className="cj-auth-story" aria-label="Giới thiệu CodeJudge">
      <div className="cj-auth-story-inner">
        <Brand />
        <div className="cj-auth-pitch">
          <h2>Rèn tư duy.<br /><span>Chinh phục đề khó.</span></h2>
          <p>Luyện thuật toán, chạy thử mã nguồn và tham gia các kỳ thi lập trình của tổ chức.</p>
          <div className="cj-auth-terminal" aria-hidden="true">
            <div className="cj-auth-terminal-header"><Terminal size={15} /> <span>solution.py</span><span>Python 3</span></div>
            <div className="cj-auth-code">
              <span>01</span><code><b>def</b> solve(values):</code>
              <span>02</span><code>    <b>return</b> sum(values)</code>
              <span>03</span><code> </code>
              <span>04</span><code>print(solve([<i>2</i>, <i>3</i>, <i>7</i>]))</code>
            </div>
            <div className="cj-auth-terminal-footer"><span><Check size={14} /> Accepted</span><code>12</code></div>
          </div>
        </div>
        <p className="cj-auth-story-footer">Luyện tập thuật toán <span>·</span> Thi lập trình</p>
      </div>
    </aside>
    <section className="cj-auth-content">
      <div className="cj-auth-panel">
        <div className="cj-auth-mobile-brand"><Brand /></div>
        <nav className="cj-auth-tabs" aria-label="Tài khoản">
          <Link href="/login" aria-current={!registering ? "page" : undefined}>Đăng nhập</Link>
          <Link href="/register" aria-current={registering ? "page" : undefined}>Đăng ký</Link>
        </nav>
        <header className="cj-auth-heading">
          <h1>{registering ? "Tạo tài khoản" : "Chào mừng trở lại"}</h1>
          <p>{registering ? "Chọn tổ chức để bắt đầu luyện tập và tham gia kỳ thi." : "Đăng nhập để tiếp tục luyện tập và thi đấu."}</p>
        </header>
        <form className="cj-auth-form" onSubmit={submit} aria-busy={busy}>
          {registering && <label className="cj-auth-field">
            <span>Họ và tên</span>
            <span className="cj-auth-control"><UserRound size={18} aria-hidden="true" />
              <input name="name" autoComplete="name" placeholder="Nguyễn Văn An" maxLength={120} required />
            </span>
          </label>}
          <label className="cj-auth-field">
            <span>Email</span>
            <span className="cj-auth-control"><Mail size={18} aria-hidden="true" />
              <input name="email" type="email" autoComplete="username" placeholder="ban@example.edu.vn" required />
            </span>
          </label>
          <div className="cj-auth-field">
            <label htmlFor="auth-password">Mật khẩu</label>
            <div className="cj-auth-control"><LockKeyhole size={18} aria-hidden="true" />
              <input id="auth-password" name="password" type={showPassword ? "text" : "password"}
                autoComplete={registering ? "new-password" : "current-password"} required
                minLength={registering ? 6 : undefined} maxLength={128}
                aria-describedby={registering ? "auth-password-hint" : undefined} placeholder={registering ? "Tạo mật khẩu của bạn" : "Nhập mật khẩu"} />
              <button type="button" className="cj-auth-password-button" onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={showPassword}>
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {registering && <p id="auth-password-hint" className="cj-auth-hint">Ít nhất 6 ký tự.</p>}
          </div>
          <label className="cj-auth-field">
            <span>Tổ chức</span>
            <span className="cj-auth-control"><Building2 size={18} aria-hidden="true" />
              <select name="tenant" value={tenant} onChange={(event) => onTenantChange(event.target.value)} required={registering}>
                <option value="">{registering ? "Chọn tổ chức" : "Tổ chức mặc định của tài khoản"}</option>
                {tenants.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}
              </select><ChevronDown className="cj-auth-chevron" size={17} aria-hidden="true" />
            </span>
          </label>
          {tenantError && <p className="cj-auth-feedback" role="alert">{tenantError} {onRetryTenants && <button type="button" onClick={onRetryTenants}>Tải lại</button>}</p>}
          {error && <p className="cj-auth-feedback" role="alert">{error}</p>}
          <button className="cj-auth-submit" type="submit" disabled={busy || (registering && tenants.length === 0)}>
            {busy ? (registering ? "Đang tạo tài khoản…" : "Đang đăng nhập…") : (registering ? "Tạo tài khoản" : "Đăng nhập")}
            <ArrowRight size={19} aria-hidden="true" />
          </button>
        </form>
        <footer className="cj-auth-footer">
          {registering ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
          <Link href={registering ? "/login" : "/register"}>{registering ? "Đăng nhập" : "Tạo tài khoản"}</Link>
          {onDemo && <p><button className="cj-auth-demo-button" type="button" onClick={onDemo}>Vào bản demo</button>{registering && " · Biểu mẫu không lưu tài khoản."}</p>}
        </footer>
      </div>
    </section>
  </main>;
}

function Brand() {
  return <div className="cj-auth-brand"><span><Code2 size={22} aria-hidden="true" /></span>CodeJudge</div>;
}
