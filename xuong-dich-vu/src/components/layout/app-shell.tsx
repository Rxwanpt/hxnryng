"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Users,
  ClipboardCheck,
  Award,
  TrendingUp,
  Scale,
  Coins,
  Settings,
  Menu,
  X,
  CloudOff,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { NAV_ITEMS } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { PeriodPicker } from "@/components/shared/period-picker";
import { PeriodProvider, usePeriod } from "@/components/shared/period-context";
import { AutoBackupBar } from "@/components/shared/auto-backup-bar";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Award,
  TrendingUp,
  Scale,
  Coins,
  Settings,
};

const GROUP_LABELS: Record<string, string | null> = {
  main: null,
  workshop: "Tay nghề",
  performance: "Hiệu suất & Thưởng",
  system: "Hệ thống",
};

const PERIOD_ROUTES = ["/dashboard", "/kpi", "/labor", "/bonus"];

interface AppShellProps {
  user: SessionUser;
  companyName?: string;
  openWarningsCount: number;
  children: React.ReactNode;
}

export function AppShell(props: AppShellProps) {
  return (
    <PeriodProvider>
      <AppShellInner {...props} />
    </PeriodProvider>
  );
}

function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-[#1E2B7B] text-white shadow-[0_2px_6px_rgba(30,43,123,0.22)]",
        size === "sm" ? "h-8 w-8" : "h-9 w-9"
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    </div>
  );
}

function AppShellInner({ user, openWarningsCount, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [hubUrl, setHubUrl] = useState("http://127.0.0.1:8100/");
  const [lockEnabled, setLockEnabled] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const { year, month, locked, setLocked, setPeriod } = usePeriod();

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHubUrl(`${window.location.protocol}//${window.location.hostname}:8100/`);
    }
    fetch("/api/suite-auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.portalUrl) setHubUrl(d.portalUrl);
        if (d.lockEnabled) {
          setLockEnabled(true);
          if (!d.authenticated && pathname !== "/suite-login") {
            window.location.replace("/suite-login");
          }
        }
      })
      .catch(() => {});
  }, [pathname]);

  async function handleSuiteLogout() {
    await fetch("/api/suite-auth/logout", { method: "POST" }).catch(() => {});
    window.location.replace("/suite-login");
  }

  function openPwModal() {
    setMobileOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwError("");
    setPwSuccess("");
    setPwModalOpen(true);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");
    if (newPassword.length < 4) {
      setPwError("Mật khẩu mới phải có ít nhất 4 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Xác nhận mật khẩu mới không khớp.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch("/api/suite-auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setPwSuccess(data.message || "Đổi mật khẩu thành công.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setPwModalOpen(false), 1100);
        return;
      }
      setPwError(data.error || "Không thể đổi mật khẩu. Vui lòng thử lại.");
    } catch {
      setPwError("Lỗi kết nối máy chủ.");
    } finally {
      setPwSaving(false);
    }
  }

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    setLocked(undefined);
  }, [pathname, setLocked]);

  const showPeriodPicker = PERIOD_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));

  const visibleItems = NAV_ITEMS.filter((item) => item.visible(user.role));
  const groups = ["main", "workshop", "performance", "system"] as const;
  const mobileBottomItems = visibleItems.filter((i) => i.mobilePrimary).slice(0, 4);
  const currentNav = visibleItems.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  const headerTitle = pathname.startsWith("/jd")
    ? "Mô tả công việc"
    : (currentNav?.label ?? "Xưởng Dịch vụ");

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-5">
      {groups.map((g, gIdx) => {
        const items = visibleItems.filter((i) => i.group === g);
        if (items.length === 0) return null;
        const label = GROUP_LABELS[g];
        return (
          <div key={g} className={cn("space-y-1", gIdx > 0 && "mt-5")}>
            {label && (
              <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                {label}
              </p>
            )}
            {items.map((item) => {
              const Icon = ICONS[item.icon] ?? LayoutDashboard;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const showWarnBadge = item.href === "/settings" && openWarningsCount > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13.5px] transition-all duration-150",
                    active
                      ? "bg-gradient-to-r from-[#EEF1FA] to-[#F5F7FD] font-semibold text-[#1E2B7B] ring-1 ring-inset ring-[#C7D1F0]/85 shadow-[0_1px_2px_rgba(30,43,123,0.08)]"
                      : "font-medium text-slate-600 hover:bg-slate-100/75 hover:text-slate-900"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#1E2B7B]" />
                  )}
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active ? "text-[#1E2B7B]" : "text-slate-400 group-hover:text-slate-600"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showWarnBadge && (
                    <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-amber-800 ring-1 ring-inset ring-amber-200/80">
                      {openWarningsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const renderBrandHeader = () => (
    <div className="flex h-[58px] shrink-0 items-center gap-2.5 border-b border-[#E2E8F0] px-3.5">
      <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
        <BrandMark size="md" />
        <div className="min-w-0">
          <div className="truncate text-[14px] font-bold leading-tight tracking-tight text-[#0F172A]">
            Xưởng Dịch vụ
          </div>
          <div className="mt-0.5 truncate text-[11px] font-medium leading-tight text-[#1E2B7B]">
            Tay nghề, KPI &amp; Thưởng
          </div>
        </div>
      </Link>
    </div>
  );

  const renderHubFooter = () => (
    <div className="border-t border-[#E2E8F0] p-2.5">
      <div className="flex items-center gap-1.5">
        <a
          href={hubUrl}
          title="Về Màn hình chính"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#C7D1F0]/80 bg-[#EEF1FA]/70 px-2.5 py-2 text-[12.5px] font-semibold text-[#1E2B7B] transition-colors hover:bg-[#EEF1FA]"
        >
          <LayoutGrid className="h-4 w-4 shrink-0" />
          <span className="truncate">Màn hình chính</span>
        </a>
        {lockEnabled && (
          <>
            <button
              type="button"
              onClick={openPwModal}
              title="Đổi mật khẩu truy cập Xưởng Dịch vụ"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#C7D1F0] hover:bg-[#EEF1FA] hover:text-[#1E2B7B]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <circle cx="7.5" cy="15.5" r="4.5" />
                <path d="m21 2-9.6 9.6" />
                <path d="m15.5 7.5 3 3L22 7l-3-3" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleSuiteLogout}
              title="Đăng xuất"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FB]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-[240px] shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        {renderBrandHeader()}
        {renderNavLinks()}
        {renderHubFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 max-w-[82vw] flex-col border-r border-[#E2E8F0] bg-white shadow-2xl">
            <div className="flex h-[58px] items-center justify-between border-b border-[#E2E8F0] px-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandMark size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-bold text-[#0F172A]">Xưởng Dịch vụ</div>
                  <div className="truncate text-[11px] font-medium text-[#1E2B7B]">Tay nghề &amp; KPI</div>
                </div>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {renderHubFooter()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-[58px] items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-1.5 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-[15.5px] font-bold tracking-tight text-slate-900 sm:text-[16.5px]">{headerTitle}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isOffline && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700"
                title="Mất kết nối mạng"
              >
                <CloudOff className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">Mất mạng</span>
              </span>
            )}
            {showPeriodPicker && (
              <PeriodPicker
                year={year}
                month={month}
                locked={locked}
                compact
                onChange={(y, m) => {
                  void setPeriod(y, m);
                }}
              />
            )}
            <AutoBackupBar />
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 pb-24 lg:px-7 lg:py-6 lg:pb-10">{children}</main>

        {/* Mobile Bottom Nav */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex h-[60px] items-center justify-around border-t border-slate-200/80 bg-white/90 px-1 backdrop-blur-xl lg:hidden">
          {mobileBottomItems.map((item) => {
            const Icon = ICONS[item.icon] ?? LayoutDashboard;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                  active ? "text-[#1E2B7B] font-semibold" : "text-slate-500"
                )}
              >
                <span className={cn("flex h-6 w-10 items-center justify-center rounded-full transition-colors", active && "bg-[#EEF1FA]")}>
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium text-slate-500"
          >
            <span className="flex h-6 w-10 items-center justify-center rounded-full">
              <Menu className="h-4 w-4" />
            </span>
            <span>Thêm</span>
          </button>
        </nav>
      </div>

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          onClick={() => !pwSaving && setPwModalOpen(false)}
        >
          <div
            className="w-full max-w-[390px] rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-[#0F172A]">
                  Đổi mật khẩu truy cập
                </h2>
                <p className="mt-0.5 text-[12px] text-[#64748B]">
                  Chỉ áp dụng riêng cho phân hệ Xưởng Dịch vụ.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#334155]">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu hiện tại..."
                  className="h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#334155]">
                  Mật khẩu mới
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={4}
                  autoComplete="new-password"
                  placeholder="Tối thiểu 4 ký tự..."
                  className="h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#334155]">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={4}
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu mới..."
                  className="h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
                />
              </div>

              {pwError && (
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-semibold text-[#B91C1C]">
                  {pwError}
                </div>
              )}
              {pwSuccess && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[12.5px] font-semibold text-[#15803D]">
                  {pwSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  disabled={pwSaving}
                  className="h-9 rounded-lg border border-[#E2E8F0] px-3.5 text-[13px] font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="h-9 rounded-lg bg-[#1E2B7B] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#16205E] disabled:opacity-60"
                >
                  {pwSaving ? "Đang lưu..." : "Lưu mật khẩu mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
