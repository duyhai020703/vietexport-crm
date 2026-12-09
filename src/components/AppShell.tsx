"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ProductTourButton } from "@/components/ui/ProductTourButton";
import {
  LayoutGrid,
  ClipboardCheck,
  ShoppingCart,
  Package,
  BarChart3,
  Users,
  KeyRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type { UserDTO } from "@/types/crm";
import { ROLE_LABELS } from "@/lib/constants";

interface CurrentSessionUser extends UserDTO {
  mustChangePassword?: boolean;
}

interface AppShellProps {
  children: React.ReactNode;
  onUserChanged?: (user: UserDTO) => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Khách hàng (CRM)", icon: LayoutGrid, adminOnly: false },
  { href: "/quotations", label: "Báo giá & Specs", icon: ClipboardCheck, adminOnly: false },
  { href: "/orders", label: "Đơn hàng", icon: ShoppingCart, adminOnly: false },
  { href: "/products", label: "Sản phẩm (SKU)", icon: Package, adminOnly: false },
  { href: "/dashboard", label: "Báo cáo Tháng", icon: BarChart3, adminOnly: false },
  { href: "/users", label: "Nhân sự", icon: Users, adminOnly: true },
];

export default function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<CurrentSessionUser | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const mobileNavRef = useRef<HTMLElement | null>(null);
  const [desktopPill, setDesktopPill] = useState<{ top: number; height: number } | null>(null);
  const [mobilePill, setMobilePill] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/users")
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        if (data.currentUser) {
          setCurrentUser(data.currentUser);
          if (
            data.currentUser.mustChangePassword &&
            pathname !== "/change-password"
          ) {
            router.push("/change-password");
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const isManagerOrAdmin =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.adminOnly || isManagerOrAdmin
  );

  const activeNav =
    visibleNav.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? visibleNav[0];

  const userInitial = currentUser?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  useEffect(() => {
    const updatePills = () => {
      const desktopActive = desktopNavRef.current?.querySelector<HTMLElement>(
        '[data-active="true"]'
      );
      if (desktopActive) {
        setDesktopPill({
          top: desktopActive.offsetTop,
          height: desktopActive.offsetHeight,
        });
      }
      const mobileActive = mobileNavRef.current?.querySelector<HTMLElement>(
        '[data-active="true"]'
      );
      if (mobileActive) {
        setMobilePill({
          left: mobileActive.offsetLeft,
          width: mobileActive.offsetWidth,
        });
      }
    };

    const raf = requestAnimationFrame(updatePills);
    window.addEventListener("resize", updatePills);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePills);
    };
  }, [pathname, collapsed, visibleNav.length]);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full flex bg-[#EEF3F1] text-[#0F2926]">
      {/* Desktop Forest Teal Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[#134E4A] text-white rounded-r-[22px] 2xl:rounded-r-[28px] shadow-[4px_0_24px_rgba(15,45,42,0.10)] transition-all duration-200 z-30 ${
          collapsed ? "w-[70px]" : "w-[186px] 2xl:w-[220px]"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          } pt-5 pb-4`}
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0"
            title="TanNhienExport-CRM"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#EA6A38] flex items-center justify-center shadow-sm shrink-0 p-1.5">
              <img
                src="/logo.png"
                alt="TanNhienExport-CRM"
                className="w-full h-full object-contain brightness-0 invert"
              />
            </div>
            {!collapsed && (
              <div className="leading-tight min-w-0">
                <span className="font-bold text-white text-sm tracking-tight block truncate">
                  TanNhien CRM
                </span>
                <span className="text-[11px] text-emerald-200/80 font-medium block truncate">
                  Xuất khẩu B2B
                </span>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Thu gọn menu"
              className="p-1.5 rounded-xl text-emerald-200/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Mở rộng menu"
              className="p-1.5 rounded-xl text-emerald-200/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Nav Items */}
        <nav
          ref={desktopNavRef}
          data-tour="sidebar-nav"
          className="relative flex-1 px-3 py-3 space-y-1.5 overflow-y-auto"
        >
          {desktopPill && (
            <div
              aria-hidden="true"
              style={{
                transform: `translateY(${desktopPill.top}px)`,
                height: `${desktopPill.height}px`,
              }}
              className="pointer-events-none absolute left-3 right-3 top-0 rounded-2xl bg-white/15 shadow-xs transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          )}
          {visibleNav.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive ? "true" : undefined}
                title={collapsed ? item.label : undefined}
                className={`relative z-10 flex items-center ${
                  collapsed ? "justify-center px-2" : "gap-3 px-3.5"
                } py-2.5 rounded-2xl text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? "text-white"
                    : "text-emerald-100/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isActive
                      ? "bg-[#EA6A38] text-white shadow-xs scale-105"
                      : "text-current"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="px-3 pb-5 pt-3 border-t border-white/10 space-y-1.5">
          <Link
            href="/change-password"
            title="Đổi mật khẩu"
            className={`flex items-center ${
              collapsed ? "justify-center px-2" : "gap-3 px-3.5"
            } py-2.5 rounded-2xl text-sm font-medium text-emerald-100/75 hover:bg-white/10 hover:text-white transition-colors`}
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Đổi mật khẩu</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-2" : "gap-3 px-3.5"
            } py-2.5 rounded-2xl text-sm font-medium text-emerald-100/75 hover:bg-[#EA6A38]/20 hover:text-[#FFB499] transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-screen lg:overflow-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-[#EEF3F1]/90 backdrop-blur-md border-b border-[#DCE6E2]/80">
          <div className="w-full px-2.5 sm:px-4 2xl:px-6 h-12 2xl:h-14 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
                <div className="w-8 h-8 rounded-xl bg-[#EA6A38] flex items-center justify-center p-1.5 shadow-xs">
                  <img
                    src="/logo.png"
                    alt="TanNhienExport-CRM"
                    className="w-full h-full object-contain brightness-0 invert"
                  />
                </div>
              </Link>
              <div className="min-w-0">
                <h2 className="text-sm 2xl:text-base font-bold text-[#0F2926] truncate">
                  {activeNav?.label ?? "TanNhienExport-CRM"}
                </h2>
                <p className="text-[11px] text-[#6B7C78] hidden 2xl:block">
                  TanNhienExport-CRM · Quản lý Kinh doanh Xuất khẩu
                </p>
              </div>
            </div>

            {/* Right User Pill & Utility Circle Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <ProductTourButton />
              <div data-tour="theme-toggle">
                <ThemeToggle className="w-8 h-8 sm:w-9 sm:h-9" />
              </div>

              <Link
                href="/change-password"
                title="Đổi mật khẩu"
                className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#DCE6E2] flex items-center justify-center text-[#4B5E5A] hover:text-[#134E4A] hover:border-[#134E4A]/40 transition-colors shadow-2xs"
              >
                <KeyRound className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#DCE6E2] flex items-center justify-center text-[#4B5E5A] hover:text-[#D13B3B] hover:border-rose-200 transition-colors shadow-2xs"
              >
                <LogOut className="w-4 h-4" />
              </button>

              {currentUser && (
                <div
                  data-tour="user-pill"
                  className="flex items-center gap-2 sm:gap-2.5 bg-white border border-[#DCE6E2] rounded-full pl-1 pr-2.5 sm:pl-1.5 sm:pr-3.5 py-1 shadow-[0_1px_4px_rgba(15,45,42,0.04)]"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#EA6A38] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                  <div className="leading-tight hidden sm:block">
                    <span className="text-xs font-bold text-[#0F2926] block">
                      {currentUser.name}
                    </span>
                    <span className="text-[10px] text-[#6B7C78] block">
                      {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#0F2926] sm:hidden truncate max-w-[72px]">
                    {currentUser.name}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Mobile & Tablet Nav */}
          <nav
            ref={mobileNavRef}
            data-tour="mobile-nav"
            aria-label="Điều hướng di động"
            className="relative lg:hidden border-t border-[#DCE6E2]/80 px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x bg-white/75 dark:bg-[#121E1C]/85"
          >
            {mobilePill && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translateX(${mobilePill.left}px)`,
                  width: `${mobilePill.width}px`,
                }}
                className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 sm:top-2 sm:bottom-2 rounded-full bg-[#134E4A] shadow-2xs transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            )}
            {visibleNav.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-active={isActive ? "true" : undefined}
                  className={`relative z-10 snap-start flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors duration-200 shrink-0 ${
                    isActive
                      ? "text-white"
                      : "text-[#4B5E5A] bg-white border border-[#DCE6E2] hover:bg-[#F3F7F5]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 min-h-0 w-full px-2.5 sm:px-4 py-2.5 2xl:px-6 2xl:py-4 flex flex-col overflow-y-auto overflow-x-hidden">
          <div key={pathname} className="flex-1 min-h-0 flex flex-col animate-crm-page">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
