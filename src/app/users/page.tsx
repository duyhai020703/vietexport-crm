"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Lock, Plus, Unlock, Users, X } from "lucide-react";
import AppShell from "@/components/AppShell";
import CustomSelect from "@/components/ui/CustomSelect";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import type { Role, UserDTO } from "@/types/crm";
import { ROLE_LABELS } from "@/lib/constants";

interface AdminUserRow extends UserDTO {
  isActive?: boolean;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("SALE");
  const [tempPassword, setTempPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant?: "primary" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users ?? []);
        setCurrentUser(data.currentUser ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const isManagerOrAdmin =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";

  function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setConfirmState({
      title: "Xác nhận tạo tài khoản nhân viên",
      message: `Tạo tài khoản mới cho "${name.trim()}" (${email.trim()}) với vai trò ${role}?`,
      confirmLabel: "Tạo tài khoản",
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, role, tempPassword }),
          });
          const data = await res.json();
          if (!res.ok) {
            setFormError(data.error || "Không thể tạo tài khoản.");
            return;
          }
          setModalOpen(false);
          setName("");
          setEmail("");
          setTempPassword("");
          setRole("SALE");
          loadUsers();
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function toggleActive(u: AdminUserRow) {
    const nextActive = !u.isActive;
    const actionLabel = nextActive ? "mở khóa" : "khóa & đăng xuất ngay";
    setConfirmState({
      title: nextActive ? "Xác nhận mở khóa tài khoản" : "Xác nhận khóa tài khoản",
      message: `Bạn có chắc chắn muốn ${actionLabel} tài khoản "${u.name}"?`,
      confirmLabel: nextActive ? "Mở khóa" : "Khóa tài khoản",
      variant: nextActive ? "primary" : "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/users/${u.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: nextActive }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "Không thể cập nhật.");
          return;
        }
        loadUsers();
      },
    });
  }

  async function resetTempPassword(u: AdminUserRow) {
    const nextPass = prompt(
      `Nhập mật khẩu tạm mới cho "${u.name}" (tối thiểu 6 ký tự):`,
      ""
    );
    if (!nextPass) return;
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tempPassword: nextPass }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Không thể đặt lại mật khẩu.");
      return;
    }
    alert(`Đã cấp mật khẩu tạm mới cho ${u.name}. Nhân viên sẽ phải đổi mật khẩu khi đăng nhập.`);
    loadUsers();
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Quản lý Tài khoản Nhân viên
            </h1>
            <p className="text-sm text-slate-500">
              Chỉ Trưởng phòng / Admin được cấp tài khoản mới, phân vai trò và khóa tài khoản
            </p>
          </div>

          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={() => {
                setFormError("");
                setModalOpen(true);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Cấp tài khoản nhân viên
            </button>
          )}
        </div>

        {!loading && !isManagerOrAdmin ? (
          <div className="bg-white rounded-xl border border-[#E2EAE7] p-8 text-center text-rose-600 text-sm">
            Bạn không có quyền truy cập trang Quản lý nhân sự.
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#E2EAE7] shadow-[0_2px_12px_rgba(15,45,42,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7FAF9] border-b border-[#E2EAE7] text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Nhân viên</th>
                    <th className="py-3 px-4">Email đăng nhập</th>
                    <th className="py-3 px-4">Vai trò</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4">Yêu cầu đổi MK</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F1] text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F7FAF9]">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          {u.name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                        {u.email}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F3F1] text-[#134E4A]">
                          {ROLE_LABELS[u.role] ?? u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {u.isActive ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#059669]">
                            Đang hoạt động
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF2F2] text-[#DC2626]">
                            Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {u.mustChangePassword ? (
                          <span className="text-amber-700 font-medium">
                            Chờ đổi MK lần đầu
                          </span>
                        ) : (
                          "Đã đổi"
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => resetTempPassword(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                            title="Cấp lại mật khẩu tạm"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Reset MK
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => toggleActive(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                                u.isActive
                                  ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <Lock className="w-3.5 h-3.5" />
                                  Khóa
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3.5 h-3.5" />
                                  Mở khóa
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create Employee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs p-3">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#E2EAE7] w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2EAE7] bg-[#F7FAF9]">
              <h2 className="text-base font-bold text-slate-900">
                Cấp tài khoản nhân viên mới
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email công ty <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vana@tannhien.vn"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vai trò (Role)
                </label>
                <CustomSelect
                  value={role}
                  onChange={(val) => setRole(val as Role)}
                  options={[
                    { value: "SALE", label: "Sale Export" },
                    { value: "SALES_ADMIN", label: "Sales Admin (Điều phối)" },
                    { value: "MANAGER", label: "Quản lý (Manager)" },
                    ...(currentUser?.role === "ADMIN"
                      ? [{ value: "ADMIN", label: "Trưởng phòng (Admin)" }]
                      : []),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu tạm (bắt buộc đổi khi đăng nhập lần đầu){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-50"
                >
                  {saving ? "Đang tạo..." : "Tạo tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
      />
    </AppShell>
  );
}

