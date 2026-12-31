"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function SuiteLoginForm() {
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next") || "/";
  const nextUrl =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hubUrl, setHubUrl] = useState("http://127.0.0.1:8100/");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHubUrl(`${window.location.protocol}//${window.location.hostname}:8100/`);
    }
    fetch("/api/suite-auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.portalUrl) setHubUrl(d.portalUrl);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/suite-auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        window.location.replace(nextUrl);
        return;
      }
      setError(data.error || "Mật khẩu không đúng. Vui lòng thử lại.");
    } catch {
      setError("Không kết nối được máy chủ xác thực.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F7FB] p-5">
      <div className="w-full max-w-[410px] rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-[0_18px_40px_-16px_rgba(30,43,123,0.18)]">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-[#1E2B7B] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_-2px_rgba(30,43,123,0.35)]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
          <div>
            <div className="text-[16px] font-bold text-[#0F172A] leading-tight">
              Quản lý CRM
            </div>
            <div className="text-[12px] font-semibold text-[#1E2B7B] mt-0.5">
              Hotline &amp; Chăm sóc KH
            </div>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF1FA] border border-[#C7D1F0] text-[#1E2B7B] text-[11.5px] font-semibold mb-3">
          <Lock className="w-3 h-3" />
          <span>Khu vực được bảo vệ</span>
        </div>

        <h1 className="text-[20px] font-bold tracking-tight text-[#0F172A] mb-1.5">
          Đăng nhập CRM
        </h1>
        <p className="text-[13px] text-[#64748B] mb-5 leading-relaxed">
          Nhập mật khẩu riêng để truy cập phân hệ{" "}
          <strong className="text-[#334155]">CRM &amp; Hotline</strong>.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="suite-pw"
              className="block text-[12.5px] font-semibold text-[#334155] mb-1.5"
            >
              Mật khẩu truy cập
            </label>
            <div className="relative">
              <input
                id="suite-pw"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
                autoComplete="current-password"
                placeholder="Nhập mật khẩu..."
                className="w-full h-[42px] rounded-lg border border-[#CBD5E1] bg-white pl-3.5 pr-14 text-[14px] text-[#0F172A] outline-none focus:border-[#1E2B7B] focus:ring-2 focus:ring-[#1E2B7B]/15"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-[#64748B] hover:text-[#1E2B7B] px-1.5 py-1"
              >
                {showPw ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-semibold text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[42px] rounded-lg bg-[#1E2B7B] hover:bg-[#16205E] disabled:opacity-60 text-white text-[14px] font-semibold transition-colors shadow-[0_4px_12px_-2px_rgba(30,43,123,0.32)]"
          >
            {loading ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>

        <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] flex flex-col items-center gap-2 text-center text-[11.5px] text-[#64748B]">
          <a
            href={hubUrl}
            className="text-[12.5px] font-semibold text-[#1E2B7B] hover:underline"
          >
            ← Quay lại Màn hình chính
          </a>
          <span>Hệ thống Quản trị Nội bộ</span>
        </div>
      </div>
    </div>
  );
}

export default function SuiteLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FB]" />}>
      <SuiteLoginForm />
    </Suspense>
  );
}
