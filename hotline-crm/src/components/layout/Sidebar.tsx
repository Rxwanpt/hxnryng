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
  const [hubUrl, setHubUrl] = useState("http://127.0.0.1:8100/");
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
        // ignore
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
          badgeStyle: "bg-[#F1F5F9] text-[#475569]",
        },
        {
          href: "/feedbacks",
          label: "Phản hồi dịch vụ",
          icon: Wrench,
          badge:
            counts.pendingTickets > 0
              ? String(counts.pendingTickets)
              : undefined,
          badgeStyle: "bg-[#FEF2F2] text-[#B91C1C]",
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
          collapsed ? "w-[68px]" : "w-[240px]"
        } shrink-0 bg-white border-r border-[#E2E8F0] sticky top-0 h-screen flex flex-col transition-[width] duration-200 select-none z-20`}
      >
        <div className="h-[58px] px-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 overflow-hidden"
          >
            <div className="w-9 h-9 rounded-lg bg-[#1E2B7B] text-white flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(30,43,123,0.22)]">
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
                <div className="text-[14px] font-bold tracking-tight text-[#0F172A] truncate leading-tight">
                  Quản lý CRM
                </div>
                <div className="text-[11px] font-medium text-[#1E2B7B] truncate leading-tight mt-0.5">
                  Hotline &amp; Chăm sóc KH
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors shrink-0"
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
                <div className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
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
                      } py-2 rounded-lg text-[13.5px] transition-colors ${
                        isActive
                          ? "bg-[#EEF1FA] text-[#1E2B7B] font-semibold ring-1 ring-inset ring-[#C7D1F0]/70"
                          : "text-[#475569] hover:bg-[#F5F7FB] hover:text-[#0F172A] font-medium"
                      }`}
                    >
                      {isActive && !collapsed && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#1E2B7B]" />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-[#1E2B7B]" : "text-[#64748B]"
                          }`}
                          strokeWidth={1.85}
                        />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>

                      {!collapsed && item.badge && (
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-full tabular-nums ${item.badgeStyle}`}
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

        <div className="p-2.5 border-t border-[#E2E8F0]">
          <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
            <a
              href={hubUrl}
              title="Về Màn hình chính"
              className={`flex-1 min-w-0 flex items-center ${
                collapsed ? "justify-center px-2 w-full" : "gap-2 px-2.5"
              } py-2 rounded-lg text-[12.5px] font-semibold text-[#1E2B7B] bg-[#EEF1FA]/70 hover:bg-[#EEF1FA] border border-[#C7D1F0]/80 transition-colors`}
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
                  className="w-9 h-9 shrink-0 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#EEF1FA] hover:border-[#C7D1F0] hover:text-[#1E2B7B] flex items-center justify-center transition-colors"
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
                  className="w-9 h-9 shrink-0 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] flex items-center justify-center transition-colors"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          onClick={() => !pwSaving && setPwModalOpen(false)}
        >
          <div
            className="w-full max-w-[390px] rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#0F172A]">
                  Đổi mật khẩu truy cập
                </h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Chỉ áp dụng riêng cho phân hệ Quản lý CRM.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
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
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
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
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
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
                  className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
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
                  className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] text-[13px] font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="h-9 px-4 rounded-lg bg-[#1E2B7B] hover:bg-[#16205E] disabled:opacity-60 text-white text-[13px] font-semibold transition-colors"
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
