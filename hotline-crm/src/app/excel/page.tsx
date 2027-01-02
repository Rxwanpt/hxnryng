"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

interface ImportReport {
  mode: string;
  durationMs: number;
  summary: {
    totalRowsScanned: number;
    skippedEmptyOrYearOnlyRows: number;
    totalCustomersImported: number;
    activeCareCount: number;
    doNotDisturbCount: number;
    soldVehicleCount: number;
    wrongNumberCount: number;
    ineligibleOrDealerCount: number;
    appendedFromActiveSheetOnly: number;
    careLogsCreated: number;
    feedbacksCreated: number;
    brandTyposFixed: number;
    orderStatusTyposFixed: number;
    phonesRestoredLeadingZero: number;
    routesAutoSuggested: number;
  };
}

export default function ExcelImportExportPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setError(null);
    setReport(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("mode", mode);

      const res = await fetch("/api/excel/import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể xử lý file Excel");
      } else {
        setReport(json);
      }
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setUploading(false);
    }
  };

  const exportPresets = [
    {
      title: "Khách hàng đang chăm sóc",
      href: "/api/excel/export?tab=active",
      tag: "Mặc định",
    },
    {
      title: "Toàn bộ danh sách khách hàng",
      href: "/api/excel/export?tab=all",
      tag: "Đầy đủ",
    },
    {
      title: "Hà Nội — Xưởng Mê Linh (T6 ML)",
      href: "/api/excel/export?tab=active&route_code=T6%20ML",
    },
    {
      title: "Hà Nội — Xưởng Chương Mỹ (T6 CM)",
      href: "/api/excel/export?tab=active&route_code=T6%20CM",
    },
    {
      title: "Hà Nội — Xưởng Ngọc Hồi (T6 NH)",
      href: "/api/excel/export?tab=active&route_code=T6%20NH",
    },
    {
      title: "Khách hàng đã bán xe",
      href: "/api/excel/export?tab=all&care_status=DA_BAN_XE",
    },
  ];

  return (
    <div className="p-6 max-w-content-narrow mx-auto space-y-5">
      <h1 className="text-title font-semibold tracking-tight text-ink">
        Nhập / Xuất Excel
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white rounded-xl border border-line p-6 space-y-4">
          <h2 className="text-subhead font-semibold text-ink flex items-center gap-2">
            <Upload className="w-4 h-4 text-brand" />
            Nhập file Excel (.xlsx)
          </h2>

          <form onSubmit={handleImport} className="space-y-4">
            <label className="block border border-dashed border-line-strong hover:border-brand rounded-xl p-6 text-center cursor-pointer bg-surface-subtle transition-colors">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                  setReport(null);
                  setError(null);
                }}
                className="hidden"
              />
              <FileSpreadsheet
                className="w-7 h-7 text-ink-subtle mx-auto mb-2"
                strokeWidth={1.5}
              />
              {selectedFile ? (
                <div>
                  <p className="font-semibold text-body text-ink">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-ink-subtle mt-0.5 tabular-nums">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <p className="font-medium text-body text-ink">
                  Chọn file Excel (.xlsx)
                </p>
              )}
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
              <label
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                  mode === "merge"
                    ? "bg-brand-soft/50 border-brand"
                    : "bg-white border-line"
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-ink">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "merge"}
                    onChange={() => setMode("merge")}
                    className="accent-brand"
                  />
                  Gộp thêm khách mới
                </div>
              </label>

              <label
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                  mode === "replace"
                    ? "bg-brand-soft/50 border-brand"
                    : "bg-white border-line"
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-ink">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "replace"}
                    onChange={() => setMode("replace")}
                    className="accent-brand"
                  />
                  Thay thế toàn bộ
                </div>
              </label>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-caption text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="w-full py-2.5 px-4 rounded-lg bg-brand text-white font-medium text-body hover:bg-brand-hover disabled:opacity-50 transition-colors"
            >
              {uploading ? "Đang xử lý..." : "Nhập dữ liệu"}
            </button>
          </form>

          {report && (
            <div className="p-4 rounded-xl bg-surface-subtle border border-line space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-body font-semibold text-emerald-700 flex items-center gap-1.5 tabular-nums">
                  <CheckCircle2 className="w-4 h-4" />
                  Đã nạp xong ({(report.durationMs / 1000).toFixed(1)}s)
                </div>
                <Link
                  href="/customers"
                  className="text-caption font-medium text-brand hover:underline inline-flex items-center gap-1"
                >
                  Danh sách KH <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
                <div className="p-2.5 rounded-lg bg-white border border-line">
                  <div className="text-ink-subtle">Hồ sơ</div>
                  <div className="mt-0.5 text-subhead font-semibold text-ink">
                    {report.summary.totalCustomersImported.toLocaleString(
                      "vi-VN"
                    )}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-line">
                  <div className="text-ink-subtle">Nhật ký CSKH</div>
                  <div className="mt-0.5 text-subhead font-semibold text-ink">
                    {report.summary.careLogsCreated.toLocaleString("vi-VN")}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-line">
                  <div className="text-ink-subtle">Phiếu sự cố</div>
                  <div className="mt-0.5 text-subhead font-semibold text-ink">
                    {report.summary.feedbacksCreated.toLocaleString("vi-VN")}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-line p-6 space-y-4">
          <h2 className="text-subhead font-semibold text-ink flex items-center gap-2">
            <Download className="w-4 h-4 text-brand" />
            Xuất file Excel (.xlsx)
          </h2>

          <div className="space-y-2">
            {exportPresets.map((preset) => (
              <a
                key={preset.href}
                href={preset.href}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-line hover:bg-surface-subtle hover:border-line-strong transition-colors group"
              >
                <span className="font-medium text-body text-ink group-hover:text-brand">
                  {preset.title}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {preset.tag && (
                    <span className="px-2 py-0.5 rounded-full bg-surface-muted text-ink-muted text-2xs font-medium">
                      {preset.tag}
                    </span>
                  )}
                  <Download className="w-3.5 h-3.5 text-ink-faint group-hover:text-brand" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
