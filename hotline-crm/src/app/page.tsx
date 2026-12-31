"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  FeedbackQualityBadge,
  PhoneActionRow,
  PlateBadge,
} from "@/components/ui/Badges";
import CustomerDetailDrawer from "@/components/customers/CustomerDetailDrawer";

type QualityFilter =
  | "ALL_ATTEMPTED"
  | "POSITIVE"
  | "NEUTRAL"
  | "ISSUE"
  | "NO_RESPONSE";

interface TrendPoint {
  key: string;
  label: string;
  attempted: number;
  responded: number;
  noResponse: number;
  responseRate: number;
  positive: number;
  neutral: number;
  issue: number;
}

interface QualityBucket {
  category: "POSITIVE" | "NEUTRAL" | "ISSUE" | "NO_RESPONSE";
  label: string;
  count: number;
  rateOfResponded: number;
  rateOfAttempted: number;
}

interface FeedbackRowItem {
  id: number;
  year: number | null;
  delivery_date: string | null;
  customer_name: string;
  primary_phone: string | null;
  district: string | null;
  province: string | null;
  brand: string | null;
  vehicle_model: string | null;
  license_plate: string | null;
  last_care_summary: string | null;
  operation_notes: string | null;
  feedbackText: string;
  feedbackCategory: string;
  feedbackLabel: string;
}

interface HotlineReportData {
  timeMode: "year" | "month";
  yearFilterKey: string;
  selectedMonth: number | null;
  availableYears: number[];
  kpis: {
    totalVehicles: number;
    attemptedCount: number;
    respondedCount: number;
    noResponseCount: number;
    notContactedCount: number;
    responseRate: number;
    noResponseRate: number;
    positiveCount: number;
    positiveRate: number;
    neutralCount: number;
    neutralRate: number;
    issueCount: number;
    issueRate: number;
    pendingTicketsCount: number;
    overdueTicketsCount: number;
    followupWeekCount: number;
    dealerServiceCount: number;
    outsideServiceCount: number;
  };
  trendSeries: TrendPoint[];
  qualityBreakdown: QualityBucket[];
  items: FeedbackRowItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

const QUALITY_BAR_STYLES: Record<
  string,
  { bar: string; badgeBg: string; badgeText: string }
> = {
  POSITIVE: {
    bar: "bg-[#10B981]",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#047857]",
  },
  NEUTRAL: {
    bar: "bg-[#1E2B7B]",
    badgeBg: "bg-[#EEF1FA]",
    badgeText: "text-[#16205E]",
  },
  ISSUE: {
    bar: "bg-[#EF4444]",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#B91C1C]",
  },
  NO_RESPONSE: {
    bar: "bg-[#F59E0B]",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
  },
};

export default function HotlineReportPage() {
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [qualityFilter, setQualityFilter] =
    useState<QualityFilter>("ALL_ATTEMPTED");
  const [page, setPage] = useState<number>(1);

  const [data, setData] = useState<HotlineReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null
  );

  const buildParams = useCallback(
    (overridePage?: number) => {
      const qs = new URLSearchParams();
      qs.set("year", yearFilter);
      if (monthFilter !== "all") qs.set("month", monthFilter);
      qs.set("quality", qualityFilter);
      qs.set("page", String(overridePage ?? page));
      qs.set("pageSize", "10");
      return qs;
    },
    [yearFilter, monthFilter, qualityFilter, page]
  );

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildParams();
      const res = await fetch(`/api/hotline-report?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportExcel = () => {
    const qs = buildParams(1);
    qs.set("export", "1");
    window.location.href = `/api/hotline-report?${qs.toString()}`;
  };

  if (loading && !data) {
    return (
      <div className="p-6 max-w-[1440px] mx-auto space-y-5">
        <div className="h-8 w-56 bg-[#E2E8F0] rounded-lg animate-pulse" />
        <div className="h-24 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
        <div className="h-72 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center text-[#64748B]">
        Không thể tải dữ liệu báo cáo.
      </div>
    );
  }

  const { kpis, trendSeries, qualityBreakdown, items, pagination } = data;

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      {/* 1. CLEAN HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">
          Báo cáo Phản hồi
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13px] font-medium text-[#0F172A] bg-white focus:outline-none focus:border-[#1E2B7B] tabular-nums"
          >
            <option value="all">Tất cả năm</option>
            {data.availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                Năm {yr}
              </option>
            ))}
            <option value="LE_2020">≤ 2020</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13px] font-medium text-[#0F172A] bg-white focus:outline-none focus:border-[#1E2B7B] tabular-nums"
          >
            <option value="all">Cả năm</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m)}>
                Tháng {m}
              </option>
            ))}
          </select>

          <Link
            href="/territories"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Biểu đồ khu vực
            <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
          </Link>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* 2. FOUR CORE HOTLINE KPIS */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] tabular-nums">
        <div className="p-4">
          <div className="text-[12px] font-medium text-[#64748B]">
            Tỷ lệ phản hồi
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[25px] leading-7 font-semibold text-[#1E2B7B]">
              {kpis.responseRate}%
            </span>
            <span className="text-[12.5px] text-[#334155]">
              ({kpis.respondedCount.toLocaleString("vi-VN")}/
              {kpis.attemptedCount.toLocaleString("vi-VN")})
            </span>
          </div>
          <div className="mt-1 text-[12px] text-[#64748B]">
            Không nghe máy: {kpis.noResponseCount.toLocaleString("vi-VN")} (
            {kpis.noResponseRate}%)
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setQualityFilter("POSITIVE");
            setPage(1);
          }}
          className="p-4 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <div className="text-[12px] font-medium text-[#64748B]">
            Phản hồi tốt
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[25px] leading-7 font-semibold text-[#047857]">
              {kpis.positiveRate}%
            </span>
            <span className="text-[12.5px] text-[#334155]">
              ({kpis.positiveCount.toLocaleString("vi-VN")} khách)
            </span>
          </div>
          <div className="mt-1 text-[12px] text-[#64748B]">
            Ghi nhận vận hành: {kpis.neutralCount.toLocaleString("vi-VN")}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setQualityFilter("ISSUE");
            setPage(1);
          }}
          className="p-4 text-left hover:bg-[#F8FAFC] transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#64748B]">
              Phản ánh / Lỗi
            </span>
            {kpis.pendingTicketsCount > 0 && (
              <Link
                href="/feedbacks"
                onClick={(e) => e.stopPropagation()}
                className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF2F2] text-[#B91C1C] hover:underline"
              >
                {kpis.pendingTicketsCount} phiếu sự cố
              </Link>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[25px] leading-7 font-semibold text-[#B91C1C]">
              {kpis.issueCount.toLocaleString("vi-VN")}
            </span>
            <span className="text-[12.5px] text-[#64748B]">
              ({kpis.issueRate}%)
            </span>
          </div>
          <div className="mt-1 text-[12px] text-[#64748B]">
            Cần theo dõi xử lý
          </div>
        </button>

        <div className="p-4">
          <div className="text-[12px] font-medium text-[#64748B]">
            Đã liên hệ
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[25px] leading-7 font-semibold text-[#0F172A]">
              {kpis.attemptedCount.toLocaleString("vi-VN")}
            </span>
            <span className="text-[12.5px] text-[#64748B]">
              / {kpis.totalVehicles.toLocaleString("vi-VN")} xe
            </span>
          </div>
          <div className="mt-1 text-[12px] text-[#64748B]">
            Qua xưởng: {kpis.dealerServiceCount.toLocaleString("vi-VN")} · Gần
            nhà: {kpis.outsideServiceCount.toLocaleString("vi-VN")}
          </div>
        </div>
      </div>

      {/* 3. TWO CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E2E8F0] p-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A] mb-3">
            Phản hồi theo {data.timeMode === "year" ? "năm" : "tháng"}
          </h2>

          <div className="h-[248px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trendSeries}
                margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748B" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11.5, fill: "#64748B" }}
                />
                <Tooltip
                  cursor={{ fill: "#F8FAFC" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const p: TrendPoint = payload[0].payload;
                    return (
                      <div className="bg-white p-3 rounded-lg border border-[#E2E8F0] shadow-md text-[12px] space-y-1 tabular-nums">
                        <div className="font-semibold text-[#0F172A]">
                          {data.timeMode === "year"
                            ? `Năm ${p.label}`
                            : `Tháng ${p.key}`}
                        </div>
                        <div className="text-[#1E2B7B] font-medium">
                          Phản hồi: {p.responseRate}% ({p.responded}/
                          {p.attempted})
                        </div>
                        <div className="text-[#047857]">• Tốt: {p.positive}</div>
                        <div className="text-[#475569]">
                          • Vận hành: {p.neutral}
                        </div>
                        <div className="text-[#B91C1C]">
                          • Phản ánh: {p.issue}
                        </div>
                        <div className="text-[#B45309]">
                          • Không nghe máy: {p.noResponse}
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }}
                />
                <Bar
                  dataKey="responded"
                  name="Đã phản hồi"
                  stackId="a"
                  fill="#1E2B7B"
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="noResponse"
                  name="Không nghe máy"
                  stackId="a"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E2E8F0] p-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A] mb-3">
            Chất lượng phản hồi
          </h2>

          <div className="space-y-3 tabular-nums">
            {qualityBreakdown.map((q) => {
              const st =
                QUALITY_BAR_STYLES[q.category] || QUALITY_BAR_STYLES.NEUTRAL;
              const isSelected = qualityFilter === q.category;

              return (
                <button
                  key={q.category}
                  type="button"
                  onClick={() => {
                    setQualityFilter((prev) =>
                      prev === q.category ? "ALL_ATTEMPTED" : q.category
                    );
                    setPage(1);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                    isSelected
                      ? "border-[#1E2B7B] bg-[#EEF1FA]/40"
                      : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#0F172A]">{q.label}</span>
                    <span className="flex items-center gap-2">
                      <strong className="text-[#0F172A]">
                        {q.count.toLocaleString("vi-VN")}
                      </strong>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11.5px] font-medium ${st.badgeBg} ${st.badgeText}`}
                      >
                        {q.rateOfAttempted}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${st.bar}`}
                      style={{
                        width: `${Math.min(100, Math.max(2, q.rateOfAttempted))}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. FEEDBACK LIST */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Danh sách phản hồi
          </h2>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] flex-wrap tabular-nums">
            {[
              {
                id: "ALL_ATTEMPTED",
                label: `Tất cả (${kpis.attemptedCount.toLocaleString("vi-VN")})`,
              },
              {
                id: "POSITIVE",
                label: `Tốt (${kpis.positiveCount.toLocaleString("vi-VN")})`,
              },
              {
                id: "ISSUE",
                label: `Phản ánh (${kpis.issueCount.toLocaleString("vi-VN")})`,
              },
              {
                id: "NEUTRAL",
                label: `Vận hành (${kpis.neutralCount.toLocaleString("vi-VN")})`,
              },
              {
                id: "NO_RESPONSE",
                label: `Không nghe máy (${kpis.noResponseCount.toLocaleString("vi-VN")})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setQualityFilter(tab.id as QualityFilter);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  qualityFilter === tab.id
                    ? "bg-white text-[#1E2B7B] shadow-sm border border-[#E2E8F0]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
                <th className="py-2.5 px-4 w-[22%]">Khách hàng</th>
                <th className="py-2.5 px-3 w-[22%]">Xe &amp; Khu vực</th>
                <th className="py-2.5 px-3 w-[17%]">Phân loại</th>
                <th className="py-2.5 px-4 w-[39%]">Nội dung phản hồi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px] tabular-nums">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-[#64748B]">
                    Không có dữ liệu.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedCustomerId(item.id)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-[#0F172A] truncate">
                        {item.customer_name}
                      </div>
                      <div className="mt-0.5">
                        <PhoneActionRow phone={item.primary_phone} />
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <PlateBadge plate={item.license_plate} />
                        <span className="font-medium text-[#0F172A]">
                          {item.vehicle_model || item.brand || "—"}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#64748B] mt-0.5 truncate">
                        {[item.district, item.province]
                          .filter(Boolean)
                          .join(", ") || "—"}
                        {item.year ? ` · ${item.year}` : ""}
                      </div>
                    </td>

                    <td className="py-3 px-3 align-top">
                      <FeedbackQualityBadge category={item.feedbackCategory} />
                    </td>

                    <td className="py-3 px-4 align-top">
                      <div className="space-y-0.5">
                        {item.feedbackText && (
                          <div className="text-[#0F172A] line-clamp-2">
                            {item.feedbackText}
                          </div>
                        )}
                        {item.operation_notes &&
                          item.operation_notes !== item.feedbackText && (
                            <div className="text-[12px] text-[#64748B] line-clamp-1">
                              {item.operation_notes}
                            </div>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#E2E8F0] flex items-center justify-between text-[12.5px] text-[#64748B] tabular-nums">
            <span>
              Trang {pagination.page} / {pagination.totalPages} (
              {pagination.total.toLocaleString("vi-VN")})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <CustomerDetailDrawer
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
        onUpdated={fetchReport}
      />
    </div>
  );
}
