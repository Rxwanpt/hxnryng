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
    <div className="p-6 max-w-[1400px] mx-auto space-y-5">
      <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">
        Nhập / Xuất Excel
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* IMPORT CARD */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-[15px] font-semibold text-[#0F172A] flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#1E2B7B]" />
            Nhập file Excel (.xlsx)
          </h2>

          <form onSubmit={handleImport} className="space-y-4">
            <label className="block border border-dashed border-[#CBD5E1] hover:border-[#1E2B7B] rounded-xl p-6 text-center cursor-pointer bg-[#F8FAFC] transition-colors">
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
                className="w-7 h-7 text-[#64748B] mx-auto mb-2"
                strokeWidth={1.5}
              />
              {selectedFile ? (
                <div>
                  <p className="font-semibold text-[13.5px] text-[#0F172A]">
                    {selectedFile.name}
                  </p>
                  <p className="text-[12px] text-[#64748B] mt-0.5 tabular-nums">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <p className="font-medium text-[13.5px] text-[#0F172A]">
                  Chọn file Excel (.xlsx)
                </p>
              )}
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <label
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                  mode === "merge"
                    ? "bg-[#EEF1FA]/50 border-[#1E2B7B]"
                    : "bg-white border-[#E2E8F0]"
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-[#0F172A]">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "merge"}
                    onChange={() => setMode("merge")}
                    className="accent-[#1E2B7B]"
                  />
                  Gộp thêm khách mới
                </div>
              </label>

              <label
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                  mode === "replace"
                    ? "bg-[#EEF1FA]/50 border-[#1E2B7B]"
                    : "bg-white border-[#E2E8F0]"
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-[#0F172A]">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "replace"}
                    onChange={() => setMode("replace")}
                    className="accent-[#1E2B7B]"
                  />
                  Thay thế toàn bộ
                </div>
              </label>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] text-[12.5px] text-[#B91C1C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1E2B7B] text-white font-medium text-[13.5px] hover:bg-[#16205E] disabled:opacity-50 transition-colors"
            >
              {uploading ? "Đang xử lý..." : "Nhập dữ liệu"}
            </button>
          </form>

          {report && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[13.5px] font-semibold text-[#047857] flex items-center gap-1.5 tabular-nums">
                  <CheckCircle2 className="w-4 h-4" />
                  Đã nạp xong ({(report.durationMs / 1000).toFixed(1)}s)
                </div>
                <Link
                  href="/customers"
                  className="text-[12.5px] font-medium text-[#1E2B7B] hover:underline inline-flex items-center gap-1"
                >
                  Danh sách KH <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-[12px] tabular-nums">
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Hồ sơ</div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0F172A]">
                    {report.summary.totalCustomersImported.toLocaleString(
                      "vi-VN"
                    )}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Nhật ký CSKH</div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0F172A]">
                    {report.summary.careLogsCreated.toLocaleString("vi-VN")}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Phiếu sự cố</div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0F172A]">
                    {report.summary.feedbacksCreated.toLocaleString("vi-VN")}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EXPORT CARD */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
          <h2 className="text-[15px] font-semibold text-[#0F172A] flex items-center gap-2">
            <Download className="w-4 h-4 text-[#1E2B7B]" />
            Xuất file Excel (.xlsx)
          </h2>

          <div className="space-y-2">
            {exportPresets.map((preset) => (
              <a
                key={preset.href}
                href={preset.href}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition-colors group"
              >
                <span className="font-medium text-[13.5px] text-[#0F172A] group-hover:text-[#1E2B7B]">
                  {preset.title}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {preset.tag && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[11px] font-medium">
                      {preset.tag}
                    </span>
                  )}
                  <Download className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#1E2B7B]" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
