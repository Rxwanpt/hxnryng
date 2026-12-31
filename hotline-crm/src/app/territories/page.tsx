"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Download,
  Search,
  X,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
  Legend,
} from "recharts";
import {
  FeedbackQualityBadge,
  PhoneActionRow,
  PlateBadge,
} from "@/components/ui/Badges";
import CustomerDetailDrawer from "@/components/customers/CustomerDetailDrawer";

type GeoLevel = "province" | "ward";
type GraphMetric = "hotline" | "vehicles";
type LeftSubChartTab = "wards" | "time";

interface MatrixColumnDef {
  key: string;
  label: string;
}

interface ProvinceOption {
  key: string;
  name: string;
  count: number;
  attemptedCount: number;
}

interface SubWardStatItem {
  key: string;
  name: string;
  total: number;
  attemptedCount: number;
  respondedCount: number;
  noResponseCount: number;
  responseRate: number;
  positiveCount: number;
  issueCount: number;
}

interface LocationGraphRow {
  key: string;
  name: string;
  parentLabel: string;
  provinceKey: string;
  provinceName: string;
  isUnknownLocation: boolean;
  cells: Record<string, number>;
  respondedCells: Record<string, number>;
  noResponseCells: Record<string, number>;
  total: number;
  sharePercent: number;
  attemptedCount: number;
  respondedCount: number;
  noResponseCount: number;
  notContactedCount: number;
  responseRate: number;
  positiveCount: number;
  neutralCount: number;
  issueCount: number;
  positiveRate: number;
  neutralRate: number;
  issueRate: number;
  dealerServiceCount: number;
  outsideServiceCount: number;
  topModelsText: string;
  cargoTags: string[];
  topWards: SubWardStatItem[];
}

interface GraphApiResponse {
  geoLevel: GeoLevel;
  effectiveProvinceKey: string;
  timeMode: "year" | "month";
  yearFilterKey: string;
  selectedMonth: number | null;
  availableYears: number[];
  columns: MatrixColumnDef[];
  provinceOptions: ProvinceOption[];
  summary: {
    totalLocations: number;
    totalVehicles: number;
    attemptedCount: number;
    respondedCount: number;
    noResponseCount: number;
    responseRate: number;
  };
  rows: LocationGraphRow[];
}

interface DetailCustomerItem {
  id: number;
  year: number | null;
  contract_date: string | null;
  delivery_date: string | null;
  customer_name: string;
  primary_phone: string | null;
  address: string | null;
  province: string | null;
  ward_display: string;
  brand: string | null;
  vehicle_model: string | null;
  license_plate: string | null;
  operation_notes: string | null;
  last_care_summary: string | null;
  feedbackCategory: string;
  latestFeedback: string;
}

function RegionalGraphExplorer() {
  const [geoLevel, setGeoLevel] = useState<GeoLevel>("province");
  const [provinceKey, setProvinceKey] = useState<string>("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [graphMetric, setGraphMetric] = useState<GraphMetric>("hotline");

  const [data, setData] = useState<GraphApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [leftSubTab, setLeftSubTab] = useState<LeftSubChartTab>("wards");
  const [subWardKey, setSubWardKey] = useState<string>("");
  const [subWardName, setSubWardName] = useState<string>("");

  const [detailQuality, setDetailQuality] = useState<string>("ALL_ATTEMPTED");
  const [detailPeriodKey, setDetailPeriodKey] = useState<string>("");
  const [detailItems, setDetailItems] = useState<DetailCustomerItem[]>([]);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailPage, setDetailPage] = useState<number>(1);
  const [detailTotal, setDetailTotal] = useState<number>(0);
  const [detailTotalPages, setDetailTotalPages] = useState<number>(1);

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null
  );

  const buildQueryParams = useCallback(() => {
    const qs = new URLSearchParams();
    qs.set("geoLevel", geoLevel);
    qs.set("year", yearFilter);
    if (monthFilter !== "all") qs.set("month", monthFilter);
    if (geoLevel === "ward" && provinceKey) {
      qs.set("provinceKey", provinceKey);
    }
    return qs;
  }, [geoLevel, yearFilter, monthFilter, provinceKey]);

  const fetchGraphData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildQueryParams();
      const res = await fetch(`/api/analytics/territories?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json: GraphApiResponse = await res.json();
        setData(json);
        if (
          geoLevel === "ward" &&
          !provinceKey &&
          json.effectiveProvinceKey
        ) {
          setProvinceKey(json.effectiveProvinceKey);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams, geoLevel, provinceKey]);

  useEffect(() => {
    fetchGraphData();
    setSelectedKey(null);
    setSubWardKey("");
    setSubWardName("");
    setDetailPeriodKey("");
  }, [fetchGraphData]);

  const fetchRegionCustomers = useCallback(
    async (
      locKey: string,
      page: number,
      qCat: string,
      pKey: string,
      wKey: string
    ) => {
      setDetailLoading(true);
      try {
        const qs = buildQueryParams();
        qs.set("locationKey", locKey);
        if (wKey) qs.set("wardKey", wKey);
        qs.set("quality", qCat);
        if (pKey) qs.set("periodKey", pKey);
        qs.set("page", String(page));
        qs.set("pageSize", "8");
        const res = await fetch(
          `/api/analytics/territories/customers?${qs.toString()}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const json = await res.json();
          setDetailItems(json.items || []);
          setDetailTotal(json.pagination?.total || 0);
          setDetailTotalPages(json.pagination?.totalPages || 1);
        }
      } finally {
        setDetailLoading(false);
      }
    },
    [buildQueryParams]
  );

  const selectRegion = (row: LocationGraphRow) => {
    const defaultQuality = row.attemptedCount > 0 ? "ALL_ATTEMPTED" : "ALL";
    setSelectedKey(row.key);
    setLeftSubTab(
      geoLevel === "province" && row.topWards.length > 0 ? "wards" : "time"
    );
    setSubWardKey("");
    setSubWardName("");
    setDetailQuality(defaultQuality);
    setDetailPeriodKey("");
    setDetailPage(1);
    setSearchQuery("");
    fetchRegionCustomers(row.key, 1, defaultQuality, "", "");
  };

  const knownRows = useMemo(() => {
    if (!data) return [];
    const list = data.rows.filter((r) => !r.isUnknownLocation);
    if (graphMetric === "vehicles") {
      return [...list].sort((a, b) => b.total - a.total);
    }
    return [...list].sort(
      (a, b) => b.attemptedCount - a.attemptedCount || b.total - a.total
    );
  }, [data, graphMetric]);

  const topGraphData = useMemo(() => {
    const limit = geoLevel === "ward" ? 10 : 12;
    return knownRows.slice(0, limit).map((r) => {
      const compactLabel = r.name
        .replace(/^Phường\s+/i, "P. ")
        .replace(/^Thị trấn\s+/i, "TT. ");
      const shortName =
        compactLabel.length > 14
          ? compactLabel.slice(0, 13) + "…"
          : compactLabel;
      return {
        key: r.key,
        shortName,
        fullName:
          geoLevel === "province" ? r.name : `${r.name} — ${r.provinceName}`,
        responded: r.respondedCount,
        noResponse: r.noResponseCount,
        attempted: r.attemptedCount,
        responseRate: r.responseRate,
        responseRateLabel: r.attemptedCount > 0 ? `${r.responseRate}%` : "",
        total: r.total,
        positive: r.positiveCount,
        issue: r.issueCount,
        rowRef: r,
      };
    });
  }, [knownRows, geoLevel]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return knownRows
      .filter((r) => r.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [knownRows, searchQuery]);

  const selectedRow = useMemo(() => {
    if (!data || !selectedKey) return null;
    return data.rows.find((r) => r.key === selectedKey) || null;
  }, [data, selectedKey]);

  const selectedRegionTrend = useMemo(() => {
    if (!data || !selectedRow) return [];
    return data.columns.map((c) => ({
      key: c.key,
      label: c.label,
      responded: selectedRow.respondedCells[c.key] || 0,
      total: selectedRow.cells[c.key] || 0,
    }));
  }, [data, selectedRow]);

  const subWardsChartData = useMemo(() => {
    if (!selectedRow || !selectedRow.topWards) return [];
    const list =
      graphMetric === "vehicles"
        ? [...selectedRow.topWards].sort((a, b) => b.total - a.total)
        : selectedRow.topWards;
    return list.slice(0, 8).map((w) => ({
      key: w.key,
      shortName: w.name.length > 16 ? w.name.slice(0, 15) + "…" : w.name,
      fullName: w.name,
      val: graphMetric === "hotline" ? w.attemptedCount : w.total,
      responded: w.respondedCount,
      attempted: w.attemptedCount,
      responseRate: w.responseRate,
      total: w.total,
    }));
  }, [selectedRow, graphMetric]);

  const activeProvinceOption = useMemo(() => {
    if (!data) return null;
    const targetKey = provinceKey || data.effectiveProvinceKey;
    return data.provinceOptions.find((p) => p.key === targetKey) || null;
  }, [data, provinceKey]);

  const handleExportRegionExcel = (row: LocationGraphRow) => {
    const qs = buildQueryParams();
    qs.set("locationKey", subWardKey || row.key);
    qs.set("quality", detailQuality);
    if (detailPeriodKey) qs.set("periodKey", detailPeriodKey);
    qs.set("label", subWardName ? `${subWardName}_${row.name}` : row.name);
    window.location.href = `/api/analytics/territories/export?${qs.toString()}`;
  };

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      {/* 1. CLEAN SINGLE-ROW HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">
          Biểu đồ Khu vực
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                setGeoLevel("province");
                setProvinceKey("");
              }}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                geoLevel === "province"
                  ? "bg-[#EEF1FA] text-[#16205E]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Tỉnh / Thành phố
            </button>
            <button
              type="button"
              onClick={() => {
                const defaultProv =
                  selectedRow?.provinceKey ||
                  provinceKey ||
                  data?.provinceOptions[0]?.key ||
                  "";
                setProvinceKey(defaultProv);
                setGeoLevel("ward");
              }}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                geoLevel === "ward"
                  ? "bg-[#EEF1FA] text-[#16205E]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Xã / Phường
            </button>
          </div>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13px] font-medium text-[#0F172A] bg-white focus:outline-none focus:border-[#1E2B7B] tabular-nums"
          >
            <option value="all">Tất cả năm</option>
            {(data?.availableYears || [2026, 2025, 2024, 2023, 2022, 2021]).map(
              (yr) => (
                <option key={yr} value={String(yr)}>
                  Năm {yr}
                </option>
              )
            )}
            <option value="LE_2020">≤ 2020</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13px] font-medium text-[#0F172A] bg-white focus:outline-none focus:border-[#1E2B7B] tabular-nums"
          >
            <option value="all">Cả năm</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m)}>
                Tháng {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. GRAPH CARD */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-4">
        {/* City Selector Bar when viewing Xã / Phường */}
        {geoLevel === "ward" && data && (
          <div className="pb-3 border-b border-[#E2E8F0] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap tabular-nums">
              <button
                type="button"
                onClick={() => {
                  setGeoLevel("province");
                  setProvinceKey("");
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#475569] hover:bg-[#F8FAFC] border border-[#E2E8F0] mr-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Tỉnh / TP
              </button>
              {data.provinceOptions.slice(0, 8).map((p) => {
                const isCurr =
                  (provinceKey || data.effectiveProvinceKey) === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setProvinceKey(p.key)}
                    className={`px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors ${
                      isCurr
                        ? "bg-[#1E2B7B] text-white"
                        : "bg-[#F8FAFC] text-[#334155] border border-[#E2E8F0] hover:bg-[#EEF1FA]"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <select
              value={provinceKey || data.effectiveProvinceKey}
              onChange={(e) => setProvinceKey(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px] font-medium text-[#0F172A] bg-white focus:outline-none focus:border-[#1E2B7B] tabular-nums"
            >
              {data.provinceOptions.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name} ({p.count})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            {geoLevel === "province"
              ? "Tỉnh / Thành phố"
              : `Xã / Phường thuộc ${activeProvinceOption?.name || ""}`}
          </h2>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  geoLevel === "province"
                    ? "Tìm tỉnh / thành phố..."
                    : "Tìm xã / phường..."
                }
                className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px] focus:outline-none focus:border-[#1E2B7B]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {searchMatches.length > 0 && (
                <div className="absolute right-0 mt-1 w-60 bg-white rounded-lg border border-[#E2E8F0] shadow-lg z-30 py-1 max-h-60 overflow-y-auto">
                  {searchMatches.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => selectRegion(m)}
                      className="w-full px-3 py-2 text-left text-[12.5px] hover:bg-[#F8FAFC] flex items-center justify-between gap-2 tabular-nums"
                    >
                      <span className="truncate font-medium text-[#0F172A]">
                        {m.name}
                      </span>
                      <span className="text-[11.5px] text-[#64748B] shrink-0">
                        {m.attemptedCount > 0
                          ? `${m.responseRate}%`
                          : `${m.total} xe`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[12px]">
              <button
                type="button"
                onClick={() => setGraphMetric("hotline")}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  graphMetric === "hotline"
                    ? "bg-white text-[#1E2B7B] shadow-sm border border-[#E2E8F0]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                Phản hồi
              </button>
              <button
                type="button"
                onClick={() => setGraphMetric("vehicles")}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  graphMetric === "vehicles"
                    ? "bg-white text-[#1E2B7B] shadow-sm border border-[#E2E8F0]"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                Tổng xe
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Graph */}
        <div className="h-[310px]">
          {loading && !data ? (
            <div className="h-full bg-[#F8FAFC] rounded-lg animate-pulse" />
          ) : topGraphData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[13px] text-[#64748B]">
              Không có dữ liệu.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topGraphData}
                margin={{ top: 22, right: 12, left: -8, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="shortName"
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#0F172A", fontWeight: 500 }}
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
                    const item = payload[0].payload;
                    return (
                      <div className="bg-white p-2.5 rounded-lg border border-[#E2E8F0] shadow-md text-[12px] space-y-1 tabular-nums">
                        <div className="font-semibold text-[#0F172A]">
                          {item.fullName}
                        </div>
                        <div className="text-[#1E2B7B] font-medium">
                          Phản hồi: {item.responseRate}% ({item.responded}/
                          {item.attempted})
                        </div>
                        <div className="text-[#047857]">
                          • Tốt: {item.positive} · Phản ánh: {item.issue}
                        </div>
                        <div className="text-[#64748B]">
                          • Không nghe máy: {item.noResponse} · Tổng:{" "}
                          {item.total.toLocaleString("vi-VN")} xe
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

                {graphMetric === "hotline" ? (
                  <>
                    <Bar
                      dataKey="responded"
                      name="Đã phản hồi"
                      stackId="hotline"
                      maxBarSize={44}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(bar) => {
                        if (bar?.rowRef) selectRegion(bar.rowRef);
                      }}
                    >
                      {topGraphData.map((entry) => {
                        const active =
                          !selectedKey || selectedKey === entry.key;
                        return (
                          <Cell
                            key={entry.key}
                            fill={active ? "#1E2B7B" : "#93C5FD"}
                          />
                        );
                      })}
                    </Bar>
                    <Bar
                      dataKey="noResponse"
                      name="Không nghe máy"
                      stackId="hotline"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={44}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(bar) => {
                        if (bar?.rowRef) selectRegion(bar.rowRef);
                      }}
                    >
                      {topGraphData.map((entry) => {
                        const active =
                          !selectedKey || selectedKey === entry.key;
                        return (
                          <Cell
                            key={entry.key}
                            fill={active ? "#CBD5E1" : "#E2E8F0"}
                          />
                        );
                      })}
                      <LabelList
                        dataKey="responseRateLabel"
                        position="top"
                        style={{
                          fontSize: "11.5px",
                          fill: "#1E40AF",
                          fontWeight: 600,
                        }}
                      />
                    </Bar>
                  </>
                ) : (
                  <Bar
                    dataKey="total"
                    name="Tổng xe"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                    className="cursor-pointer"
                    onClick={(bar) => {
                      if (bar?.rowRef) selectRegion(bar.rowRef);
                    }}
                  >
                    {topGraphData.map((entry) => {
                      const active =
                        !selectedKey || selectedKey === entry.key;
                      return (
                        <Cell
                          key={entry.key}
                          fill={active ? "#1E2B7B" : "#CBD5E1"}
                        />
                      );
                    })}
                    <LabelList
                      dataKey="total"
                      position="top"
                      formatter={(val: number) => val.toLocaleString("vi-VN")}
                      style={{
                        fontSize: "11.5px",
                        fill: "#334155",
                        fontWeight: 600,
                      }}
                    />
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Clean Clickable Pills */}
        {topGraphData.length > 0 && (
          <div className="pt-3 border-t border-[#E2E8F0] flex items-center gap-1.5 flex-wrap tabular-nums">
            {topGraphData.map((item) => {
              const isSelected = selectedKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectRegion(item.rowRef)}
                  className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                    isSelected
                      ? "bg-[#1E2B7B] text-white border-[#1E2B7B]"
                      : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#EEF1FA] hover:text-[#16205E]"
                  }`}
                >
                  {item.rowRef.name}
                  {item.attempted > 0 ? ` (${item.responseRate}%)` : ""}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. REGIONAL DETAIL PANEL */}
      {!selectedRow ? (
        <div className="bg-white rounded-xl border border-dashed border-[#CBD5E1] py-5 px-6 flex items-center justify-center gap-2 text-[13px] text-[#64748B]">
          <MousePointerClick className="w-4 h-4 text-[#1E2B7B]" />
          <span>Chọn một khu vực trên biểu đồ để xem chi tiết</span>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[16px] font-semibold text-[#0F172A]">
                {selectedRow.name}
              </h2>
              {geoLevel === "ward" && (
                <span className="text-[13px] text-[#64748B]">
                  · {selectedRow.provinceName}
                </span>
              )}
              {selectedRow.cargoTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white border border-[#E2E8F0] text-[#475569]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {geoLevel === "province" && (
                <button
                  type="button"
                  onClick={() => {
                    setProvinceKey(selectedRow.provinceKey);
                    setGeoLevel("ward");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50"
                >
                  Xã / Phường ({selectedRow.name})
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleExportRegionExcel(selectedRow)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E]"
              >
                <Download className="w-3.5 h-3.5" />
                Xuất Excel
              </button>

              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                title="Đóng"
                className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4 Compact Regional KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] border-b border-[#E2E8F0] tabular-nums">
            <div className="p-4">
              <div className="text-[12px] font-medium text-[#64748B]">
                Tỷ lệ phản hồi
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-semibold text-[#1E2B7B]">
                  {selectedRow.responseRate}%
                </span>
                <span className="text-[12px] text-[#334155]">
                  ({selectedRow.respondedCount}/{selectedRow.attemptedCount})
                </span>
              </div>
              <div className="mt-1 text-[11.5px] text-[#64748B]">
                Không nghe máy: {selectedRow.noResponseCount}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[12px] font-medium text-[#64748B]">
                Phản hồi tốt
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-semibold text-[#047857]">
                  {selectedRow.positiveCount}
                </span>
                <span className="text-[12px] text-[#047857]">
                  ({selectedRow.positiveRate}%)
                </span>
              </div>
              <div className="mt-1 text-[11.5px] text-[#64748B]">
                Ghi nhận vận hành: {selectedRow.neutralCount}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[12px] font-medium text-[#64748B]">
                Phản ánh / Lỗi
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-semibold text-[#B91C1C]">
                  {selectedRow.issueCount}
                </span>
                <span className="text-[12px] text-[#64748B]">
                  ({selectedRow.issueRate}%)
                </span>
              </div>
              <div className="mt-1 text-[11.5px] text-[#64748B]">
                Qua xưởng: {selectedRow.dealerServiceCount} · Gần nhà:{" "}
                {selectedRow.outsideServiceCount}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[12px] font-medium text-[#64748B]">
                Tổng xe
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-semibold text-[#0F172A]">
                  {selectedRow.total.toLocaleString("vi-VN")}
                </span>
                <span className="text-[12px] text-[#64748B]">
                  ({selectedRow.sharePercent}%)
                </span>
              </div>
              <div className="mt-1 text-[11.5px] text-[#64748B] truncate">
                {selectedRow.topModelsText}
              </div>
            </div>
          </div>

          {/* Left Sub-Chart + Right Customer Feedbacks */}
          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 border border-[#E2E8F0] rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                  {geoLevel === "province" && leftSubTab === "wards"
                    ? `Xã / Phường thuộc ${selectedRow.name}`
                    : data?.timeMode === "year"
                    ? "Theo năm"
                    : "Theo tháng"}
                </h3>

                {geoLevel === "province" && selectedRow.topWards.length > 0 && (
                  <div className="inline-flex items-center p-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setLeftSubTab("wards")}
                      className={`px-2 py-0.5 rounded font-medium ${
                        leftSubTab === "wards"
                          ? "bg-white text-[#1E2B7B] shadow-sm"
                          : "text-[#64748B]"
                      }`}
                    >
                      Xã / Phường
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftSubTab("time")}
                      className={`px-2 py-0.5 rounded font-medium ${
                        leftSubTab === "time"
                          ? "bg-white text-[#1E2B7B] shadow-sm"
                          : "text-[#64748B]"
                      }`}
                    >
                      {data?.timeMode === "year" ? "Năm" : "Tháng"}
                    </button>
                  </div>
                )}
              </div>

              {geoLevel === "province" &&
              leftSubTab === "wards" &&
              subWardsChartData.length > 0 ? (
                <div className="h-[244px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subWardsChartData}
                      layout="vertical"
                      margin={{ top: 2, right: 34, left: 2, bottom: 2 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10.5, fill: "#64748B" }}
                      />
                      <YAxis
                        type="category"
                        dataKey="shortName"
                        interval={0}
                        width={114}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11.5, fill: "#0F172A" }}
                      />
                      <Tooltip
                        cursor={{ fill: "#F8FAFC" }}
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) {
                            return null;
                          }
                          const w = payload[0].payload;
                          return (
                            <div className="bg-white p-2 rounded-lg border border-[#E2E8F0] shadow-md text-[11.5px] space-y-0.5 tabular-nums">
                              <div className="font-semibold text-[#0F172A]">
                                {w.fullName}
                              </div>
                              <div className="text-[#1E2B7B]">
                                Phản hồi: {w.responseRate}% ({w.responded}/
                                {w.attempted})
                              </div>
                              <div className="text-[#64748B]">
                                Tổng: {w.total} xe
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="val"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={18}
                        isAnimationActive={false}
                        className="cursor-pointer"
                        onClick={(bar) => {
                          if (!bar?.key) return;
                          const isSame = subWardKey === bar.key;
                          const nextW = isSame ? "" : bar.key;
                          const nextName = isSame ? "" : bar.fullName;
                          setSubWardKey(nextW);
                          setSubWardName(nextName);
                          setDetailPage(1);
                          fetchRegionCustomers(
                            selectedRow.key,
                            1,
                            detailQuality,
                            detailPeriodKey,
                            nextW
                          );
                        }}
                      >
                        {subWardsChartData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={
                              !subWardKey || subWardKey === entry.key
                                ? "#1E2B7B"
                                : "#CBD5E1"
                            }
                          />
                        ))}
                        <LabelList
                          dataKey="val"
                          position="right"
                          style={{ fontSize: "11px", fill: "#475569" }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[244px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={selectedRegionTrend}
                      margin={{ top: 14, right: 4, left: -20, bottom: 0 }}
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
                        tick={{ fontSize: 11, fill: "#64748B" }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "#64748B" }}
                      />
                      <Tooltip
                        cursor={{ fill: "#F8FAFC" }}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #E2E8F0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey={
                          graphMetric === "hotline" ? "responded" : "total"
                        }
                        name={
                          graphMetric === "hotline" ? "Đã phản hồi" : "Tổng xe"
                        }
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                        isAnimationActive={false}
                        className="cursor-pointer"
                        onClick={(bar) => {
                          if (!bar?.key) return;
                          const nextP =
                            detailPeriodKey === bar.key ? "" : bar.key;
                          setDetailPeriodKey(nextP);
                          setDetailPage(1);
                          fetchRegionCustomers(
                            selectedRow.key,
                            1,
                            detailQuality,
                            nextP,
                            subWardKey
                          );
                        }}
                      >
                        {selectedRegionTrend.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={
                              !detailPeriodKey || detailPeriodKey === entry.key
                                ? "#1E2B7B"
                                : "#C7D1F0"
                            }
                          />
                        ))}
                        <LabelList
                          dataKey={
                            graphMetric === "hotline" ? "responded" : "total"
                          }
                          position="top"
                          formatter={(v: number) => (v > 0 ? String(v) : "")}
                          style={{ fontSize: "10.5px", fill: "#475569" }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
              <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] bg-slate-50/70 flex items-center justify-between gap-2 flex-wrap tabular-nums">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-[#E2E8F0] text-[11.5px] flex-wrap">
                  {[
                    {
                      id: "ALL_ATTEMPTED",
                      label: `Đã gọi (${selectedRow.attemptedCount})`,
                    },
                    {
                      id: "POSITIVE",
                      label: `Tốt (${selectedRow.positiveCount})`,
                    },
                    {
                      id: "ISSUE",
                      label: `Phản ánh (${selectedRow.issueCount})`,
                    },
                    {
                      id: "NO_RESPONSE",
                      label: `Không nghe máy (${selectedRow.noResponseCount})`,
                    },
                    {
                      id: "ALL",
                      label: `Tất cả (${selectedRow.total})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setDetailQuality(f.id);
                        setDetailPage(1);
                        fetchRegionCustomers(
                          selectedRow.key,
                          1,
                          f.id,
                          detailPeriodKey,
                          subWardKey
                        );
                      }}
                      className={`px-2 py-1 rounded font-medium ${
                        detailQuality === f.id
                          ? "bg-[#EEF1FA] text-[#16205E]"
                          : "text-[#64748B] hover:text-[#0F172A]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {subWardName && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubWardKey("");
                      setSubWardName("");
                      setDetailPage(1);
                      fetchRegionCustomers(
                        selectedRow.key,
                        1,
                        detailQuality,
                        detailPeriodKey,
                        ""
                      );
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEF1FA] text-[#16205E] text-[11.5px] font-medium"
                  >
                    {subWardName}
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full table-fixed text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E2E8F0] text-[11.5px] font-medium text-[#64748B]">
                      <th className="py-2 px-3 w-[25%]">Khách hàng</th>
                      <th className="py-2 px-2.5 w-[22%]">Xe &amp; Xã/Phường</th>
                      <th className="py-2 px-2.5 w-[19%]">Phân loại</th>
                      <th className="py-2 px-3 w-[34%]">Nội dung phản hồi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[12.5px] tabular-nums">
                    {detailLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i}>
                          <td colSpan={4} className="py-2.5 px-3">
                            <div className="h-6 bg-[#F8FAFC] rounded animate-pulse" />
                          </td>
                        </tr>
                      ))
                    ) : detailItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-[#64748B]"
                        >
                          Không có dữ liệu.
                        </td>
                      </tr>
                    ) : (
                      detailItems.map((c) => (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedCustomerId(c.id)}
                          className="hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-medium text-[#0F172A] truncate">
                              {c.customer_name}
                            </div>
                            <div className="mt-0.5">
                              <PhoneActionRow
                                phone={c.primary_phone}
                                compact
                              />
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 align-top">
                            <div className="flex items-center gap-1 flex-wrap">
                              <PlateBadge plate={c.license_plate} />
                              <span className="font-medium text-[#0F172A]">
                                {c.vehicle_model || c.brand || "—"}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5 truncate">
                              {c.ward_display || "—"}
                              {c.year ? ` · ${c.year}` : ""}
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5 align-top">
                            <FeedbackQualityBadge
                              category={c.feedbackCategory}
                            />
                          </td>

                          <td className="py-2.5 px-3 align-top">
                            {c.latestFeedback || c.operation_notes ? (
                              <div className="space-y-0.5">
                                {c.latestFeedback && (
                                  <div className="text-[#0F172A] line-clamp-2">
                                    {c.latestFeedback}
                                  </div>
                                )}
                                {c.operation_notes &&
                                  c.operation_notes !== c.latestFeedback && (
                                    <div className="text-[11.5px] text-[#64748B] line-clamp-1">
                                      {c.operation_notes}
                                    </div>
                                  )}
                              </div>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {detailTotalPages > 1 && (
                <div className="px-3.5 py-2 border-t border-[#E2E8F0] bg-slate-50/60 flex items-center justify-between text-[12px] text-[#64748B] tabular-nums">
                  <span>
                    Trang {detailPage}/{detailTotalPages} (
                    {detailTotal.toLocaleString("vi-VN")})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={detailPage <= 1}
                      onClick={() => {
                        const p = detailPage - 1;
                        setDetailPage(p);
                        fetchRegionCustomers(
                          selectedRow.key,
                          p,
                          detailQuality,
                          detailPeriodKey,
                          subWardKey
                        );
                      }}
                      className="px-2 py-1 rounded border border-[#E2E8F0] bg-white disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={detailPage >= detailTotalPages}
                      onClick={() => {
                        const p = detailPage + 1;
                        setDetailPage(p);
                        fetchRegionCustomers(
                          selectedRow.key,
                          p,
                          detailQuality,
                          detailPeriodKey,
                          subWardKey
                        );
                      }}
                      className="px-2 py-1 rounded border border-[#E2E8F0] bg-white disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <CustomerDetailDrawer
        customerId={selectedCustomerId}
        onClose={() => setSelectedCustomerId(null)}
        onUpdated={() => {
          fetchGraphData();
          if (selectedRow) {
            fetchRegionCustomers(
              selectedRow.key,
              detailPage,
              detailQuality,
              detailPeriodKey,
              subWardKey
            );
          }
        }}
      />
    </div>
  );
}

export default function RegionalGraphPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-[1440px] mx-auto">
          <div className="h-96 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
        </div>
      }
    >
      <RegionalGraphExplorer />
    </Suspense>
  );
}
