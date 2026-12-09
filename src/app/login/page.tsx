"use client";

import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, HelpCircle, Lock, Mail } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const WORKFLOW_STEPS = [
  { num: "01", title: "Khách hàng CRM" },
  { num: "02", title: "Báo giá & Specs" },
  { num: "03", title: "Đơn hàng & ETD" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại.");
        return;
      }

      if (data.user?.mustChangePassword) {
        window.location.href = "/change-password";
      } else {
        window.location.href = "/";
      }
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] bg-[#EEF3F1] dark:bg-[#0B1413]">
      {/* Left Brand & Overview Panel (Desktop Split View) */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#134E4A] via-[#114642] to-[#0B322F] text-white p-10 xl:p-14">
        {/* Subtle architectural grid overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        {/* Decorative concentric rings matching split-layout style */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/4 w-72 h-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-[calc(25%+48px)] w-48 h-48 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-[#EA6A38]/12 blur-3xl"
        />

        {/* Top Brand Lockup */}
        <div className="relative z-10 flex items-center gap-3 animate-crm-stagger">
          <div className="w-10 h-10 rounded-xl bg-[#EA6A38] flex items-center justify-center p-2 shadow-[0_6px_18px_rgba(234,106,56,0.35)]">
            <img
              src="/logo.png"
              alt="TanNhienExport-CRM"
              className="w-full h-full object-contain brightness-0 invert"
            />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-white">
              TANNHIEN EXPORT CRM
            </div>
            <div className="text-[11px] text-emerald-100/75">
              Hệ thống Quản trị Kinh doanh Xuất khẩu B2B
            </div>
          </div>
        </div>

        {/* Center Hero Copy & 3-Step Strip */}
        <div className="relative z-10 max-w-lg my-auto py-8 space-y-6">
          <div
            style={{ animationDelay: "60ms" }}
            className="animate-crm-stagger inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-emerald-100"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA6A38]" />
            Cổng nội bộ doanh nghiệp
          </div>

          <h1
            style={{ animationDelay: "120ms" }}
            className="animate-crm-stagger text-3xl xl:text-[40px] font-bold leading-[1.18] tracking-tight text-white"
          >
            Quản lý khách hàng, báo giá và đơn hàng xuất khẩu tập trung.
          </h1>

          <p
            style={{ animationDelay: "180ms" }}
            className="animate-crm-stagger border-l-2 border-[#EA6A38] pl-4 text-sm text-emerald-100/80 leading-relaxed"
          >
            Theo dõi pipeline khách hàng · Kiểm tra specs &amp; biên lợi nhuận · Điều phối sản xuất, ETD và công nợ theo thời gian thực.
          </p>

          <div
            style={{ animationDelay: "240ms" }}
            className="animate-crm-stagger grid grid-cols-3 divide-x divide-white/15 rounded-2xl bg-white/[0.07] border border-white/15 backdrop-blur-xs overflow-hidden"
          >
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="px-4 py-3.5">
                <div className="text-[10px] font-mono font-bold text-[#FFB499]">
                  {step.num}
                </div>
                <div className="text-xs font-semibold text-white mt-0.5 truncate">
                  {step.title}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subtle bottom spacer for visual balance */}
        <div className="relative z-10 text-[11px] text-emerald-100/55">
          TanNhienExport-CRM · Xuất khẩu B2B
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="relative flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="fixed top-4 right-4 z-20">
          <ThemeToggle />
        </div>

        {/* Compact Mobile & Tablet Brand Header */}
        <div className="lg:hidden flex items-center gap-3 mb-5 animate-crm-stagger">
          <div className="w-10 h-10 rounded-xl bg-[#EA6A38] flex items-center justify-center p-2 shadow-sm">
            <img
              src="/logo.png"
              alt="TanNhienExport-CRM"
              className="w-full h-full object-contain brightness-0 invert"
            />
          </div>
          <div>
            <div className="text-sm font-bold text-[#0F2926]">
              TanNhienExport-CRM
            </div>
            <div className="text-[11px] text-[#6B7C78]">
              Quản trị Kinh doanh Xuất khẩu B2B
            </div>
          </div>
        </div>

        <div className="animate-crm-modal w-full max-w-[400px] bg-white rounded-3xl border border-[#E2EAE7] shadow-[0_12px_36px_rgba(15,45,42,0.08)] p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold text-[#0F2926]">Đăng nhập</h2>
              <p className="text-xs text-[#6B7C78] mt-1">
                Sử dụng tài khoản nội bộ để tiếp tục.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8] text-[11px] font-semibold hover:bg-[#D7EBE7] transition-colors shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Hướng dẫn
            </button>
          </div>

          {showGuide && (
            <div className="mb-4 p-3 rounded-2xl bg-[#F7FAF9] border border-[#DCE6E2] text-xs text-[#4B5E5A] leading-relaxed animate-crm-stagger">
              Tài khoản và mật khẩu tạm được cấp nội bộ bởi Trưởng phòng hoặc Admin. Vui lòng đổi mật khẩu ngay trong lần đăng nhập đầu tiên.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#0F2926] mb-1.5"
              >
                Email nhân viên
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8A9D98] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@tannhien.vn"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCE6E2] bg-[#F7FAF9] text-sm text-[#0F2926] placeholder:text-[#8A9D98] focus:bg-white focus:border-[#134E4A] focus:ring-2 focus:ring-[#134E4A]/15 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#0F2926] mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8A9D98] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#DCE6E2] bg-[#F7FAF9] text-sm text-[#0F2926] placeholder:text-[#8A9D98] focus:bg-white focus:border-[#134E4A] focus:ring-2 focus:ring-[#134E4A]/15 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9D98] hover:text-[#134E4A] transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-50 shadow-[0_4px_14px_rgba(19,78,74,0.24)] transition-all"
            >
              {loading ? "Đang xác thực..." : "Đăng nhập"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
