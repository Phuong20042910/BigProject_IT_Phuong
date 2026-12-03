"use client";

import { useState } from "react";
import { FileSpreadsheet, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
import type { Role, User } from "@/lib/types";
import { cn } from "@/lib/utils";

const ASSIGNABLE_ROLES: { id: Role; label: string }[] = [
  { id: "TA", label: "TA · Tenant Admin" },
  { id: "PS", label: "PS · Giảng viên ra đề" },
  { id: "PR", label: "PR · Giám thị / Duyệt đề" },
  { id: "CT", label: "CT · Thí sinh / Ứng viên" },
];

const SAMPLE_CSV = `Lê Quang Huy,huy.lq2026@sis.hust.edu.vn,K68 · IT1,CT
ThS. Vũ Thanh Tùng,tung.vt@hust.edu.vn,Bộ môn HTTT,PS|PR`;

export function InviteUserModal({
  open,
  onClose,
  onAddUsers,
}: {
  open: boolean;
  onClose: () => void;
  onAddUsers: (newUsers: Omit<User, "id">[]) => void;
}) {
  const [mode, setMode] = useState<"SINGLE" | "CSV">("SINGLE");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Khoa CNTT · K68");
  const [roles, setRoles] = useState<Role[]>(["CT"]);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);

  if (!open) return null;

  const toggleRole = (r: Role) => {
    setRoles((prev) =>
      prev.includes(r)
        ? prev.length > 1
          ? prev.filter((x) => x !== r)
          : prev
        : [...prev, r],
    );
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onAddUsers([
      {
        name: name.trim(),
        email: email.trim(),
        department: department.trim() || "Chưa phân đơn vị",
        roles,
      },
    ]);
    setName("");
    setEmail("");
    onClose();
  };

  const handleImportCsv = () => {
    const parsed: Omit<User, "id">[] = [];
    for (const rawLine of csvText.split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      const [n, em, dept, roleStr] = line.split(",").map((s) => s?.trim() ?? "");
      if (!n || !em) continue;
      const roleTokens = (roleStr || "CT")
        .split("|")
        .map((r) => r.trim().toUpperCase())
        .filter((r): r is Role => ["TA", "PS", "PR", "CT"].includes(r));
      parsed.push({
        name: n,
        email: em,
        department: dept || "Import CSV",
        roles: roleTokens.length > 0 ? roleTokens : ["CT"],
      });
    }
    if (parsed.length === 0) return;
    onAddUsers(parsed);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg animate-fade-in rounded-2xl border border-line-strong bg-card shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-fg">Mời thành viên / Import CSV</h3>
            <p className="mt-0.5 text-xs text-muted">
              Cấp quyền RBAC đa vai trò trong phạm vi tổ chức hiện tại
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-subtle hover:bg-elevated hover:text-fg"
            aria-label="Đóng"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4">
            <Segmented<"SINGLE" | "CSV">
              value={mode}
              onChange={setMode}
              items={[
                { value: "SINGLE", label: <><UserPlus /> Mời từng thành viên</> },
                { value: "CSV", label: <><FileSpreadsheet /> Import danh sách CSV</> },
              ]}
            />
          </div>

          {mode === "SINGLE" ? (
            <form onSubmit={handleSubmitSingle} className="space-y-3.5">
              <div>
                <label className="label" htmlFor="inv-name">
                  Họ và tên
                </label>
                <input
                  id="inv-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: ThS. Hoàng Minh Tuấn"
                  className="input"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="inv-email">
                    Email tổ chức
                  </label>
                  <input
                    id="inv-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tuan.hm@hust.edu.vn"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="inv-dept">
                    Khoa / Phòng ban / Lớp
                  </label>
                  <input
                    id="inv-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Bộ môn KHMT"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <span className="label">Vai trò được cấp (chọn một hoặc nhiều)</span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ASSIGNABLE_ROLES.map((r) => {
                    const active = roles.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleRole(r.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                          active
                            ? "border-primary bg-primary/12 font-medium text-fg"
                            : "border-line bg-surface text-muted hover:border-line-strong",
                        )}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            active ? "bg-primary" : "bg-subtle",
                          )}
                        />
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={onClose}>
                  Hủy
                </Button>
                <Button type="submit" variant="primary">
                  Gửi lời mời & Cấp quyền
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label className="label" htmlFor="csv-box">
                  Dữ liệu CSV (Định dạng: <code className="font-mono text-fg">Họ tên, Email, Đơn vị, Role1|Role2</code>)
                </label>
                <textarea
                  id="csv-box"
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="input font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={onClose}>
                  Hủy
                </Button>
                <Button variant="primary" onClick={handleImportCsv}>
                  Import danh sách CSV
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
