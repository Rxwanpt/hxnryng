"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

function SuiteLoginForm() {
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next") || "/dashboard";
  const nextUrl =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") && nextRaw !== "/"
      ? nextRaw
      : "/dashboard";

  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hubUrl, setHubUrl] = useState("/");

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
    <div className="min-h-screen w-full flex items-center justify-center bg-surface p-5">
      <div className="w-full max-w-login rounded-2xl border border-line bg-white p-7 shadow-login-card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-brand text-white flex items-center justify-center shrink-0 shadow-brand">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <div>
            <div className="text-base font-bold text-ink leading-tight">
              Xưởng Dịch vụ
            </div>
            <div className="text-xs font-semibold text-brand mt-0.5">
              Tay nghề, KPI &amp; Thưởng
            </div>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-soft border border-brand-border text-brand text-badge font-semibold mb-3">
          <Lock className="w-3 h-3" />
          <span>Khu vực được bảo vệ</span>
        </div>

        <h1 className="text-xl font-bold tracking-tight text-ink mb-1.5">
          Đăng nhập Xưởng Dịch vụ
        </h1>
        <p className="text-body-sm text-ink-subtle mb-5 leading-relaxed text-balance">
          Nhập mật khẩu riêng để truy cập phân hệ{" "}
          <strong className="font-semibold text-ink-secondary whitespace-nowrap">
            Xưởng Dịch vụ &amp; Tay nghề.
          </strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="suite-pw"
              className="block text-caption font-semibold text-ink-secondary mb-1.5"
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
                className="w-full h-control rounded-lg border border-line-strong bg-white pl-3.5 pr-14 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-subtle hover:text-brand px-1.5 py-1"
              >
                {showPw ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-caption font-semibold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-control rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-brand"
          >
            {loading ? "Đang xác thực..." : "Đăng nhập"}
          </button>
        </form>

        <div className="mt-5 pt-3.5 border-t border-line flex flex-col items-center gap-2 text-center text-badge text-ink-subtle">
          <a
            href={hubUrl}
            className="inline-flex items-center gap-1.5 text-caption font-semibold text-brand hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Màn hình chính</span>
          </a>
          <span>Hệ thống Quản trị Nội bộ</span>
        </div>
      </div>
    </div>
  );
}

export default function SuiteLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <SuiteLoginForm />
    </Suspense>
  );
}
