"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Gauge,
  Globe,
  KeyRound,
  Palette,
  Plus,
  Search,
  Sliders,
  TriangleAlert,
  Users as UsersIcon,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/role-guard";
import { InviteUserModal } from "@/components/admin/invite-user-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Avatar, Callout, PageHeader, Progress, Table } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/context/app-context";
import { ROLE_HOME } from "@/lib/nav";
import { TENANT_QUOTA, TENANTS, USERS } from "@/lib/mock/tenants";
import type { Role, Tenant, User } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

const TENANT_ROLES: { id: Role; label: string; desc: string }[] = [
  { id: "TA", label: "TA", desc: "Tenant Admin" },
  { id: "PS", label: "PS", desc: "Giảng viên ra đề" },
  { id: "PR", label: "PR", desc: "Giám thị / Hội đồng" },
  { id: "CT", label: "CT", desc: "Thí sinh / Ứng viên" },
];

const BRAND_SWATCHES = ["#c8102e", "#f37021", "#2563eb", "#7c6cff", "#10b981"];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors",
        checked
          ? "border-primary bg-primary"
          : "border-line-strong bg-elevated",
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-5.5" : "translate-x-1",
        )}
      />
    </button>
  );
}

export default function TenantAdminPage() {
  const { tenant, memberships, switchTenant } = useApp();
  const router = useRouter();
  const { toast } = useToast();

  // Lưu cấu hình tính năng, màu thương hiệu & SSO riêng cho từng tenant demo
  const [featuresBySlug, setFeaturesBySlug] = useState<Record<string, Tenant["features"]>>(() =>
    Object.fromEntries(TENANTS.map((t) => [t.slug, { ...t.features }])),
  );
  const [colorBySlug, setColorBySlug] = useState<Record<string, string>>(() =>
    Object.fromEntries(TENANTS.map((t) => [t.slug, t.brandColor])),
  );
  const [ssoBySlug, setSsoBySlug] = useState<Record<string, boolean>>({
    hust: true,
    fpt: true,
    hcmus: false,
  });

  const [users, setUsers] = useState<User[]>(USERS);
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const userSeqRef = useRef(50);

  const currentFeatures = featuresBySlug[tenant.slug] ?? tenant.features;
  const currentBrandColor = colorBySlug[tenant.slug] ?? tenant.brandColor;
  const currentSso = ssoBySlug[tenant.slug] ?? false;

  const toggleFeature = (key: keyof Tenant["features"], displayName: string) => {
    const nextVal = !currentFeatures[key];
    setFeaturesBySlug((prev) => ({
      ...prev,
      [tenant.slug]: {
        ...(prev[tenant.slug] ?? tenant.features),
        [key]: nextVal,
      },
    }));
    toast({
      tone: nextVal ? "success" : "info",
      title: `${nextVal ? "Đã bật" : "Đã tắt"} ${displayName}`,
      description: `PATCH /api/v1/tenant/settings/features → { "${key}": ${nextVal} }`,
    });
  };

  const toggleUserRole = (userId: string, roleId: Role) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;

    const hasRole = target.roles.includes(roleId);
    if (hasRole && target.roles.length === 1) {
      toast({
        tone: "warning",
        title: "Không thể gỡ vai trò cuối cùng",
        description: `Thành viên ${target.name} cần tối thiểu 1 role hợp lệ trong tổ chức.`,
      });
      return;
    }

    const nextRoles = hasRole
      ? target.roles.filter((r) => r !== roleId)
      : [...target.roles, roleId];

    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, roles: nextRoles } : u)),
    );

    toast({
      tone: "success",
      title: `Cập nhật quyền cho ${target.name}`,
      description: `PATCH /api/v1/tenant/users/${userId}/roles → [${nextRoles.join(", ")}]`,
    });
  };

  const handleAddUsers = (incoming: Omit<User, "id">[]) => {
    const created: User[] = incoming.map((item) => {
      userSeqRef.current += 1;
      return {
        ...item,
        id: `u_new_${userSeqRef.current}`,
      };
    });
    setUsers((prev) => [...created, ...prev]);
    toast({
      tone: "success",
      title: `Đã thêm ${created.length} thành viên vào ${tenant.shortName}`,
      description: `POST /api/v1/tenant/users/bulk-invite — Đã gửi email kích hoạt SSO.`,
    });
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.roles.some((r) => r.toLowerCase().includes(q)),
    );
  }, [users, search]);

  return (
    <RoleGuard roles={["TA"]}>
      <PageHeader
        eyebrow={`Multi-Tenant Workspace · Gói ${tenant.plan}`}
        title={`Quản trị tổ chức — ${tenant.name}`}
        description={tenant.description}
        actions={
          <Badge tone="primary" className="py-1 font-mono">
            {tenant.members}
          </Badge>
        }
      />

      {/* 3 Thẻ cấu hình hàng đầu */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Card 1: Thương hiệu & Subdomain */}
        <Card>
          <CardHeader
            icon={<Building2 />}
            title="Thương hiệu & Subdomain"
            description="Định danh cổng thi riêng biệt và xác thực một lần (SSO)"
          />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <div
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-md"
                style={{ background: currentBrandColor }}
              >
                {tenant.shortName}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold text-fg">{tenant.name}</span>
                  <Badge tone="info">{tenant.plan}</Badge>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-primary">
                  <Globe className="size-3.5" />
                  <span>{tenant.slug}.codejudge.vn</span>
                </div>
              </div>
            </div>

            {/* Chuyển giữa các tổ chức mà tài khoản đang tham gia */}
            <div>
              <div className="mb-1.5 text-xs font-medium text-muted">
                Tổ chức được cấp quyền:
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {memberships.map((membership) => {
                  const active = membership.tenantSlug === tenant.slug;
                  return (
                    <button
                      key={membership.tenantId}
                      type="button"
                      onClick={() => {
                        void switchTenant(membership.tenantSlug).then((nextRole) => {
                          toast({ tone: "info", title: `Đã chuyển sang ${membership.tenantName}` });
                          router.replace(ROLE_HOME[nextRole]);
                        }).catch((error: unknown) => {
                          toast({ tone: "danger", title: "Không chuyển được tổ chức", description: error instanceof Error ? error.message : "Thử lại sau." });
                        });
                      }}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-fg"
                          : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ background: membership.brandColor || tenant.brandColor }}
                      />
                      {membership.tenantShortName || membership.tenantName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Xem trước màu thương hiệu */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center gap-2 text-xs">
                <Palette className="size-4 text-muted" />
                <span className="text-muted">Màu chủ đạo:</span>
                <span className="font-mono font-medium text-fg">{currentBrandColor}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {BRAND_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      setColorBySlug((prev) => ({ ...prev, [tenant.slug]: hex }))
                    }
                    className={cn(
                      "size-5 rounded-full transition-transform hover:scale-110",
                      currentBrandColor === hex && "ring-2 ring-fg ring-offset-2 ring-offset-surface",
                    )}
                    style={{ background: hex }}
                    aria-label={`Chọn màu ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Cấu hình SSO */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                  <KeyRound className="size-3.5 text-primary" />
                  Đăng nhập SAML 2.0 / OIDC SSO
                </div>
                <div className="mt-0.5 text-[11px] text-muted">
                  Tự động ánh xạ tài khoản tên miền @{tenant.slug}.edu.vn / doanh nghiệp
                </div>
              </div>
              <ToggleSwitch
                checked={currentSso}
                label="Bật tắt SSO"
                onChange={() => {
                  const next = !currentSso;
                  setSsoBySlug((prev) => ({ ...prev, [tenant.slug]: next }));
                  toast({
                    tone: "info",
                    title: `${next ? "Đã kích hoạt" : "Đã tắt"} đăng nhập SSO`,
                    description: `Áp dụng cho cổng ${tenant.slug}.codejudge.vn`,
                  });
                }}
              />
            </div>
          </CardBody>
        </Card>

        {/* Card 2: Cấu hình tính năng */}
        <Card>
          <CardHeader
            icon={<Sliders />}
            title="Cấu hình tính năng"
            description="Bật/tắt các mô-đun nâng cao theo nhu cầu đào tạo hoặc tuyển dụng"
          />
          <CardBody className="space-y-3">
            {[
              {
                key: "aiTutor" as const,
                title: "AI Tutor (ngoài giờ thi)",
                desc: "Gợi ý Socratic khi luyện tập; tự động khóa cứng trong phòng thi RUNNING/FROZEN.",
              },
              {
                key: "proctoring" as const,
                title: "Proctoring Telemetry",
                desc: "Giám sát chuyển tab, mất focus, dán clipboard lớn và trùng địa chỉ IP.",
              },
              {
                key: "codePlayback" as const,
                title: "Code Playback",
                desc: "Lưu luồng sự kiện gõ phím để nhà tuyển dụng tua lại quá trình tư duy.",
              },
              {
                key: "plagiarismScan" as const,
                title: "Tự động quét AST sau kỳ thi",
                desc: "Kích hoạt pipeline Tree-sitter + Winnowing ngay khi kỳ thi chuyển sang ENDED.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-fg">{item.title}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{item.desc}</div>
                </div>
                <ToggleSwitch
                  checked={currentFeatures[item.key]}
                  label={item.title}
                  onChange={() => toggleFeature(item.key, item.title)}
                />
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Card 3: Quota sử dụng tháng */}
        <Card>
          <CardHeader
            icon={<Gauge />}
            title="Quota sử dụng tháng"
            description="Theo dõi hạn mức tài nguyên Sandbox & AI theo chu kỳ thanh toán"
          />
          <CardBody className="space-y-4">
            <div className="space-y-3">
              {TENANT_QUOTA.map((q) => {
                const pct = Math.round((q.used / q.limit) * 100);
                const tone = pct >= 90 ? "danger" : pct >= 80 ? "warning" : "primary";
                return (
                  <div key={q.label} className="rounded-xl border border-line bg-surface p-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-fg">{q.label}</span>
                      <span className="font-mono text-muted">
                        <b className="text-fg">{formatNumber(q.used)}</b> / {formatNumber(q.limit)}{" "}
                        <span
                          className={cn(
                            "ml-1 font-semibold",
                            pct >= 80 ? "text-warning" : "text-subtle",
                          )}
                        >
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <Progress value={q.used} max={q.limit} tone={tone} />
                  </div>
                );
              })}
            </div>

            <Callout
              tone="warning"
              icon={<TriangleAlert />}
              title="Cảnh báo hạn mức AI Tutor đạt 82%"
            >
              Đã tiêu thụ <b>4.120 / 5.000</b> lượt hỏi AI Tutor trong tháng này. Hệ thống sẽ giới hạn mềm khi đạt 100% hoặc bạn có thể nâng hạn mức qua Super Admin.
            </Callout>
          </CardBody>
        </Card>
      </div>

      {/* Bảng quản lý người dùng & phân quyền RBAC đa vai trò */}
      <Card>
        <CardHeader
          icon={<UsersIcon />}
          title="Quản lý thành viên & Phân quyền RBAC"
          description="Nhấp trực tiếp vào từng viên thuốc Role (TA, PS, PR, CT) để cấp hoặc thu hồi quyền đa vai trò cho người dùng"
          action={
            <Button size="sm" variant="primary" onClick={() => setInviteOpen(true)}>
              <Plus />＋ Mời thành viên / Import CSV
            </Button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên, email, bộ môn hoặc mã role (TA, PS, PR, CT)..."
              className="input pl-9 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
            {TENANT_ROLES.map((r) => (
              <span key={r.id} className="rounded-md border border-line bg-surface px-2 py-1">
                <b className="font-mono text-fg">{r.id}</b>: {r.desc}
              </span>
            ))}
          </div>
        </div>

        <Table>
          <thead>
            <tr>
              <th>Thành viên</th>
              <th>Email</th>
              <th>Đơn vị / Lớp</th>
              <th>Phân quyền đa vai trò (Nhấp để bật/tắt)</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-elevated/40">
                <td>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={u.name} />
                    <div>
                      <div className="font-medium text-fg">{u.name}</div>
                      <div className="font-mono text-[11px] text-subtle">{u.id}</div>
                    </div>
                  </div>
                </td>
                <td className="font-mono text-xs text-muted">{u.email}</td>
                <td className="text-xs text-muted">{u.department}</td>
                <td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {TENANT_ROLES.map((roleOpt) => {
                      const granted = u.roles.includes(roleOpt.id);
                      return (
                        <button
                          key={roleOpt.id}
                          type="button"
                          onClick={() => toggleUserRole(u.id, roleOpt.id)}
                          title={`${granted ? "Thu hồi" : "Cấp"} quyền ${roleOpt.desc}`}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-semibold transition-all",
                            granted
                              ? "border-primary/45 bg-primary/15 text-primary shadow-xs shadow-primary/15 hover:bg-primary/25"
                              : "border-line bg-surface text-subtle hover:border-line-strong hover:text-muted",
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              granted ? "bg-primary" : "bg-subtle/50",
                            )}
                          />
                          {roleOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <InviteUserModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onAddUsers={handleAddUsers}
      />
    </RoleGuard>
  );
}
