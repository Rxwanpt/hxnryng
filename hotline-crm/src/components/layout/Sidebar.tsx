"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  BarChart3,
  Users,
  Wrench,
  MapPin,
  FileSpreadsheet,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LucideIcon,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [hubUrl, setHubUrl] = useState("/");
  const [lockEnabled, setLockEnabled] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [counts, setCounts] = useState({
    pendingTickets: 0,
    activeCustomers: 0,
  });

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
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

  async function handleLogout() {
    await fetch("/api/suite-auth/logout", { method: "POST" }).catch(() => {});
    window.location.replace("/suite-login");
  }

  function openPwModal() {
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
    if (pathname === "/suite-login") return;
    let mounted = true;
    const loadCounts = async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (mounted && data?.kpis) {
          setCounts({
            pendingTickets: data.kpis.pendingFeedbacksCount || 0,
            activeCustomers: data.kpis.activeCareCount || 0,
          });
        }
      } catch {
      }
    };
    loadCounts();
    const timer = setInterval(loadCounts, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [pathname]);

  const groups: Array<{
    title: string;
    items: Array<{
      href: string;
      label: string;
      icon: LucideIcon;
      badge?: string;
      badgeStyle?: string;
    }>;
  }> = [
    {
      title: "Báo cáo Hotline",
      items: [
        {
          href: "/",
          label: "Báo cáo phản hồi",
          icon: LayoutDashboard,
        },
        {
          href: "/territories",
          label: "Biểu đồ khu vực",
          icon: BarChart3,
        },
      ],
    },
    {
      title: "Quản lý CSKH",
      items: [
        {
          href: "/customers",
          label: "Khách hàng",
          icon: Users,
          badge:
            counts.activeCustomers > 0
              ? counts.activeCustomers.toLocaleString("vi-VN")
              : undefined,
          badgeStyle: "bg-surface-muted text-ink-muted",
        },
        {
          href: "/feedbacks",
          label: "Phản hồi dịch vụ",
          icon: Wrench,
          badge:
            counts.pendingTickets > 0
              ? String(counts.pendingTickets)
              : undefined,
          badgeStyle: "bg-red-50 text-red-700",
        },
      ],
    },
    {
      title: "Danh mục & Dữ liệu",
      items: [
        {
          href: "/routes",
          label: "Danh mục tuyến",
          icon: MapPin,
        },
        {
          href: "/excel",
          label: "Nhập / Xuất Excel",
          icon: FileSpreadsheet,
        },
      ],
    },
  ];

  if (pathname === "/suite-login") {
    return null;
  }

  return (
    <>
      <aside
        className={`${
          collapsed ? "w-sidebar-collapsed" : "w-sidebar"
        } shrink-0 bg-white border-r border-line sticky top-0 h-screen flex flex-col transition-width duration-200 select-none z-20`}
      >
        <div className="h-header px-3.5 border-b border-line flex items-center justify-between gap-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 overflow-hidden"
          >
            <div className="w-9 h-9 rounded-lg bg-brand text-white flex items-center justify-center shrink-0 shadow-brand-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-ink truncate leading-tight">
                  Quản lý CRM
                </div>
                <div className="text-2xs font-medium text-brand truncate leading-tight mt-0.5">
                  Hotline &amp; Chăm sóc KH
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            className="p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-subtle transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-2xs font-medium uppercase tracking-wider text-ink-faint">
                  {group.title}
                </div>
              )}
              <div className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={`relative flex items-center ${
                        collapsed ? "justify-center px-2" : "justify-between px-3"
                      } py-2 rounded-lg text-body transition-colors ${
                        isActive
                          ? "bg-brand-soft text-brand font-semibold ring-1 ring-inset ring-brand-border/70"
                          : "text-ink-muted hover:bg-surface hover:text-ink font-medium"
                      }`}
                    >
                      {isActive && !collapsed && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-indicator rounded-r-full bg-brand" />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-brand" : "text-ink-subtle"
                          }`}
                          strokeWidth={1.85}
                        />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>

                      {!collapsed && item.badge && (
                        <span
                          className={`px-2 py-0.5 text-2xs font-medium rounded-full tabular-nums ${item.badgeStyle}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2.5 border-t border-line">
          <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
            <a
              href={hubUrl}
              title="Về Màn hình chính"
              className={`flex-1 min-w-0 flex items-center ${
                collapsed ? "justify-center px-2 w-full" : "gap-2 px-2.5"
              } py-2 rounded-lg text-caption font-semibold text-brand bg-brand-soft/70 hover:bg-brand-soft border border-brand-border/80 transition-colors`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Màn hình chính</span>}
            </a>
            {lockEnabled && (
              <>
                <button
                  type="button"
                  onClick={openPwModal}
                  title="Đổi mật khẩu truy cập CRM"
                  className="w-9 h-9 shrink-0 rounded-lg border border-line bg-white text-ink-subtle hover:bg-brand-soft hover:border-brand-border hover:text-brand flex items-center justify-center transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <circle cx="7.5" cy="15.5" r="4.5" />
                    <path d="m21 2-9.6 9.6" />
                    <path d="m15.5 7.5 3 3L22 7l-3-3" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="w-9 h-9 shrink-0 rounded-lg border border-line bg-white text-ink-subtle hover:bg-red-50 hover:border-red-200 hover:text-red-600 flex items-center justify-center transition-colors"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4"
          onClick={() => !pwSaving && setPwModalOpen(false)}
        >
          <div
            className="w-full max-w-modal-sm rounded-2xl border border-line bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Đổi mật khẩu truy cập
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Chỉ áp dụng riêng cho phân hệ Quản lý CRM.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="p-1.5 rounded-lg text-ink-subtle hover:bg-surface-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">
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
                  className="w-full h-10 rounded-lg border border-line-strong px-3 text-body text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">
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
                  className="w-full h-10 rounded-lg border border-line-strong px-3 text-body text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">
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
                  className="w-full h-10 rounded-lg border border-line-strong px-3 text-body text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              {pwError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-caption font-semibold text-red-700">
                  {pwError}
                </div>
              )}
              {pwSuccess && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-caption font-semibold text-green-700">
                  {pwSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  disabled={pwSaving}
                  className="h-9 px-3.5 rounded-lg border border-line text-body-sm font-semibold text-ink-muted hover:bg-surface-subtle"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="h-9 px-4 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-body-sm font-semibold transition-colors"
                >
                  {pwSaving ? "Đang lưu..." : "Lưu mật khẩu mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
