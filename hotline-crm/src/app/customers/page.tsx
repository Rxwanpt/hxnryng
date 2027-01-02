"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  Download,
  Plus,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Columns3,
  X,
} from "lucide-react";
import {
  CareStatusBadge,
  PhoneActionRow,
  PlateBadge,
  RouteBadge,
} from "@/components/ui/Badges";
import CustomerDetailDrawer, {
  DrawerTabKey,
} from "@/components/customers/CustomerDetailDrawer";
import CustomerFormModal from "@/components/customers/CustomerFormModal";

interface CustomerRow {
  id: number;
  year: number | null;
  contract_no: string | null;
  contract_date: string | null;
  invoice_no: string | null;
  invoice_date: string | null;
  order_status: string | null;
  sales_staff: string | null;
  customer_name: string;
  address: string | null;
  district: string | null;
  province: string | null;
  primary_phone: string | null;
  phones_raw: string | null;
  zalo_name: string | null;
  brand: string | null;
  vehicle_model: string | null;
  body_type: string | null;
  vin_chassis: string | null;
  license_plate: string | null;
  latest_km: number | null;
  route_code: string | null;
  care_status: string;
  zalo_status: string | null;
  service_status: string | null;
  last_care_date: string | null;
  last_care_summary: string | null;
  next_followup_date: string | null;
  _count: {
    care_logs: number;
    post_service_feedbacks: number;
  };
}

interface FilterOptions {
  years: number[];
  brands: string[];
  routes: Array<{
    route_group: number;
    route_code: string;
    province_name: string;
    workshop_point: string | null;
  }>;
  provinces: string[];
  bodyTypes: string[];
}

function CustomersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<"active" | "all">(
    searchParams.get("tab") === "all" ? "all" : "active"
  );
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");

  const [showFilterPopover, setShowFilterPopover] = useState(false);
  const [showColumnPopover, setShowColumnPopover] = useState(false);
  const filterPopRef = useRef<HTMLDivElement>(null);
  const colPopRef = useRef<HTMLDivElement>(null);

  const [extraCols, setExtraCols] = useState({
    contract: false,
    invoiceSales: false,
    vin: false,
  });

  const [filters, setFilters] = useState({
    year: searchParams.get("year") || "",
    brand: searchParams.get("brand") || "",
    body_type: searchParams.get("body_type") || "",
    route_code: searchParams.get("route_code") || "",
    province: searchParams.get("province") || "",
    district: searchParams.get("district") || "",
    order_status: searchParams.get("order_status") || "",
    care_status: searchParams.get("care_status") || "",
    has_zalo: searchParams.get("has_zalo") || "",
    has_service: searchParams.get("has_service") || "",
    min_km: searchParams.get("min_km") || "",
    max_km: searchParams.get("max_km") || "",
    followup_due: searchParams.get("followup_due") || "",
    sortBy: searchParams.get("sortBy") || "year_desc",
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [items, setItems] = useState<CustomerRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [tabCounts, setTabCounts] = useState({ active: 0, all: 0 });
  const [meta, setMeta] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);

  const [drawerState, setDrawerState] = useState<{
    id: number | null;
    tab: DrawerTabKey;
    addCare: boolean;
  }>({
    id: searchParams.get("openId")
      ? parseInt(searchParams.get("openId")!, 10)
      : null,
    tab: "info",
    addCare: false,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        filterPopRef.current &&
        !filterPopRef.current.contains(e.target as Node)
      ) {
        setShowFilterPopover(false);
      }
      if (colPopRef.current && !colPopRef.current.contains(e.target as Node)) {
        setShowColumnPopover(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab === "all" || urlTab === "active") setTab(urlTab);
    const urlRoute = searchParams.get("route_code");
    const urlBrand = searchParams.get("brand");
    const urlCare = searchParams.get("care_status");
    const urlZalo = searchParams.get("has_zalo");
    const urlService = searchParams.get("has_service");
    const urlProv = searchParams.get("province");
    const urlDist = searchParams.get("district");
    const urlFollowup = searchParams.get("followup_due");
    const urlSort = searchParams.get("sortBy");

    if (
      urlRoute ||
      urlBrand ||
      urlCare ||
      urlZalo ||
      urlService ||
      urlProv ||
      urlDist ||
      urlFollowup ||
      urlSort
    ) {
      setFilters((prev) => ({
        ...prev,
        route_code: urlRoute ?? prev.route_code,
        brand: urlBrand ?? prev.brand,
        care_status: urlCare ?? prev.care_status,
        has_zalo: urlZalo ?? prev.has_zalo,
        has_service: urlService ?? prev.has_service,
        province: urlProv ?? prev.province,
        district: urlDist ?? prev.district,
        followup_due: urlFollowup ?? prev.followup_due,
        sortBy: urlSort ?? prev.sortBy,
      }));
    }
    const openId = searchParams.get("openId");
    if (openId) {
      const parsed = parseInt(openId, 10);
      if (!isNaN(parsed)) {
        setDrawerState({ id: parsed, tab: "info", addCare: false });
      }
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(
    (includePagination = true, includeMetaFlag = false) => {
      const qs = new URLSearchParams();
      qs.set("tab", tab);
      if (debouncedQ.trim()) qs.set("q", debouncedQ.trim());
      Object.entries(filters).forEach(([k, v]) => {
        if (v) qs.set(k, v);
      });
      if (includePagination) {
        qs.set("page", String(page));
        qs.set("pageSize", String(pageSize));
      }
      if (includeMetaFlag) qs.set("meta", "1");
      return qs.toString();
    },
    [tab, debouncedQ, filters, page, pageSize]
  );

  const fetchCustomers = useCallback(
    async (needMeta = false) => {
      setLoading(true);
      try {
        const qs = buildQueryString(true, needMeta || !meta);
        const res = await fetch(`/api/customers?${qs}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          setItems(json.items || []);
          setTotal(json.pagination?.total || 0);
          setTotalPages(json.pagination?.totalPages || 1);
          if (json.tabCounts) setTabCounts(json.tabCounts);
          if (json.filterOptions) setMeta(json.filterOptions);
        }
      } finally {
        setLoading(false);
      }
    },
    [buildQueryString, meta]
  );

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const updateFilter = (key: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const resetAllFilters = () => {
    setSearchInput("");
    setDebouncedQ("");
    setFilters({
      year: "",
      brand: "",
      body_type: "",
      route_code: "",
      province: "",
      district: "",
      order_status: "",
      care_status: "",
      has_zalo: "",
      has_service: "",
      min_km: "",
      max_km: "",
      followup_due: "",
      sortBy: "year_desc",
    });
    setPage(1);
    router.replace(`/customers?tab=${tab}`);
  };

  const activeFilterCount = Object.entries(filters).filter(
    ([k, v]) => k !== "sortBy" && Boolean(v)
  ).length;

  const extraColCount = Object.values(extraCols).filter(Boolean).length;
  const totalColSpan = 7 + extraColCount;

  const handleExportExcel = () => {
    const qs = buildQueryString(false, false);
    window.location.href = `/api/excel/export?${qs}`;
  };

  return (
    <div className="p-6 max-w-content-wide mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-title font-semibold tracking-tight text-ink">
          Khách hàng
        </h1>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-body-sm font-medium bg-white border border-line text-ink hover:bg-surface-subtle transition-colors tabular-nums"
          >
            <Download className="w-3.5 h-3.5 text-ink-subtle" />
            Xuất Excel ({total.toLocaleString("vi-VN")})
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-body-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors"
          >
            <Plus className="w-4 h-4" />
            Thêm mới
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-line flex flex-col">
        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-surface-subtle border border-line">
            <button
              type="button"
              onClick={() => {
                setTab("active");
                setFilters((f) => ({ ...f, care_status: "" }));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-body-sm font-medium transition-colors inline-flex items-center gap-2 ${
                tab === "active"
                  ? "bg-white text-brand shadow-sm border border-line"
                  : "text-ink-subtle hover:text-ink"
              }`}
            >
              <span>Đang chăm</span>
              <span className="text-badge text-ink-subtle tabular-nums">
                {tabCounts.active.toLocaleString("vi-VN")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab("all");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-body-sm font-medium transition-colors inline-flex items-center gap-2 ${
                tab === "all"
                  ? "bg-white text-brand shadow-sm border border-line"
                  : "text-ink-subtle hover:text-ink"
              }`}
            >
              <span>Tất cả</span>
              <span className="text-badge text-ink-subtle tabular-nums">
                {tabCounts.all.toLocaleString("vi-VN")}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-48 xl:w-64">
              <Search className="w-3.5 h-3.5 text-ink-faint absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tên KH, SĐT, Biển số..."
                className="w-full pl-8 pr-7 py-1.5 text-body-sm rounded-lg border border-line bg-white placeholder:text-ink-faint focus:outline-none focus:border-brand"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={filters.route_code}
              onChange={(e) => updateFilter("route_code", e.target.value)}
              className="hidden lg:block px-2.5 py-1.5 text-body-sm rounded-lg border border-line bg-white text-ink max-w-cell-trunc"
            >
              <option value="">Tất cả tuyến</option>
              <optgroup label="3 Xưởng Hà Nội">
                <option value="T6 ML">T6 ML · Mê Linh</option>
                <option value="T6 CM">T6 CM · Chương Mỹ</option>
                <option value="T6 NH">T6 NH · Ngọc Hồi</option>
                <option value="T6">Toàn bộ Hà Nội (T6)</option>
              </optgroup>
              <optgroup label="Nhóm Tuyến">
                <option value="T1">Tuyến 1 (Tây Bắc)</option>
                <option value="T2">Tuyến 2 (BN-BG-TN)</option>
                <option value="T3">Tuyến 3 (QL5-Đông Bắc)</option>
                <option value="T4">Tuyến 4 (Trung du)</option>
                <option value="T5">Tuyến 5 (Nam ĐB-Bắc Trung)</option>
                <option value="T7_ALL">Tuyến 7 (Vùng cao &amp; Xa)</option>
              </optgroup>
              <optgroup label="Mã Tuyến chi tiết">
                {meta?.routes
                  .filter((r) => r.route_group !== 6)
                  .map((r) => (
                    <option key={r.route_code} value={r.route_code}>
                      {r.route_code} · {r.province_name}
                    </option>
                  ))}
                <option value="CHUA_PHAN_TUYEN">Chưa gán tuyến</option>
              </optgroup>
            </select>

            <div className="relative" ref={filterPopRef}>
              <button
                type="button"
                onClick={() => setShowFilterPopover(!showFilterPopover)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-body-sm font-medium border transition-colors ${
                  activeFilterCount > 0 || showFilterPopover
                    ? "bg-brand-soft text-brand-hover border-brand-border"
                    : "bg-white text-ink border-line hover:bg-surface-subtle"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Bộ lọc</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-brand text-white text-2xs tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {showFilterPopover && (
                <div className="absolute right-0 mt-2 w-drawer-sm sm:w-drawer-md bg-white rounded-xl border border-line shadow-xl p-4 z-30 space-y-3.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-line">
                    <span className="text-body font-semibold text-ink">
                      Bộ lọc đa điều kiện
                    </span>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs text-brand hover:underline inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Đặt lại mặc định
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-medium text-ink-subtle">
                        Năm mua
                      </label>
                      <select
                        value={filters.year}
                        onChange={(e) => updateFilter("year", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả năm</option>
                        {meta?.years.map((y) => (
                          <option key={y} value={String(y)}>
                            Năm {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Hãng xe
                      </label>
                      <select
                        value={filters.brand}
                        onChange={(e) => updateFilter("brand", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả hãng</option>
                        <option value="Dothanh">Dothanh</option>
                        <option value="Hyundai">Hyundai</option>
                        <option value="Daewoo">Daewoo</option>
                        <option value="SRM">SRM</option>
                        <option value="Kimlong">Kimlong</option>
                        <option value="CHUA_RO">Khác / Chưa rõ</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Loại thùng
                      </label>
                      <input
                        type="text"
                        value={filters.body_type}
                        onChange={(e) =>
                          updateFilter("body_type", e.target.value)
                        }
                        placeholder="TMB, TK, TL..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line text-caption"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Tỉnh / TP
                      </label>
                      <input
                        type="text"
                        value={filters.province}
                        onChange={(e) =>
                          updateFilter("province", e.target.value)
                        }
                        placeholder="Hà Nội, Hải Phòng..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line text-caption"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Xã / Phường
                      </label>
                      <input
                        type="text"
                        value={filters.district}
                        onChange={(e) =>
                          updateFilter("district", e.target.value)
                        }
                        placeholder="Phù Đổng, Hạ Bằng, Thanh Liệt..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line text-caption"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Tuyến đường
                      </label>
                      <select
                        value={filters.route_code}
                        onChange={(e) =>
                          updateFilter("route_code", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả tuyến</option>
                        <option value="T6 ML">T6 ML · Mê Linh</option>
                        <option value="T6 CM">T6 CM · Chương Mỹ</option>
                        <option value="T6 NH">T6 NH · Ngọc Hồi</option>
                        {meta?.routes
                          .filter((r) => r.route_group !== 6)
                          .map((r) => (
                            <option key={r.route_code} value={r.route_code}>
                              {r.route_code} · {r.province_name}
                            </option>
                          ))}
                        <option value="CHUA_PHAN_TUYEN">Chưa gán tuyến</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Trạng thái CSKH
                      </label>
                      <select
                        value={filters.care_status}
                        onChange={(e) =>
                          updateFilter("care_status", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Theo Tab hiện tại</option>
                        <option value="DANG_CHAM">Đang chăm sóc</option>
                        <option value="KHONG_LAM_PHIEN">Chỉ nhắn Zalo</option>
                        <option value="DA_BAN_XE">Đã bán xe</option>
                        <option value="SAI_SO_THUE_BAO">Sai số / Thuê bao</option>
                        <option value="CHUA_DU_DIEU_KIEN">Chưa HT / Đại lý</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Kết nối Zalo
                      </label>
                      <select
                        value={filters.has_zalo}
                        onChange={(e) =>
                          updateFilter("has_zalo", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả</option>
                        <option value="yes">Đã kết bạn Zalo</option>
                        <option value="no">Chưa kết bạn Zalo</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Lịch sử Xưởng DV
                      </label>
                      <select
                        value={filters.has_service}
                        onChange={(e) =>
                          updateFilter("has_service", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả</option>
                        <option value="yes">Đã ghé Dịch vụ</option>
                        <option value="no">Chưa ghé Dịch vụ</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        TT Hợp đồng
                      </label>
                      <select
                        value={filters.order_status}
                        onChange={(e) =>
                          updateFilter("order_status", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="">Tất cả</option>
                        <option value="Hoàn thành">Hoàn thành</option>
                        <option value="Chưa hoàn thành">Chưa hoàn thành</option>
                        <option value="CHUA_CAP_NHAT">Chưa cập nhật</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Khoảng KM
                      </label>
                      <div className="flex gap-1.5 mt-1">
                        <input
                          type="number"
                          placeholder="Từ"
                          value={filters.min_km}
                          onChange={(e) =>
                            updateFilter("min_km", e.target.value)
                          }
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-line text-caption tabular-nums"
                        />
                        <input
                          type="number"
                          placeholder="Đến"
                          value={filters.max_km}
                          onChange={(e) =>
                            updateFilter("max_km", e.target.value)
                          }
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-line text-caption tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-medium text-ink-subtle">
                        Sắp xếp theo
                      </label>
                      <select
                        value={filters.sortBy}
                        onChange={(e) => updateFilter("sortBy", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-caption"
                      >
                        <option value="year_desc">Năm mua mới nhất</option>
                        <option value="last_care_desc">Mới CSKH gần đây</option>
                        <option value="followup_asc">Lịch hẹn gần nhất</option>
                        <option value="km_desc">Số KM cao → thấp</option>
                        <option value="year_asc">Năm mua cũ → mới</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-line flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowFilterPopover(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-brand text-white text-caption font-medium hover:bg-brand-hover"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={colPopRef}>
              <button
                type="button"
                onClick={() => setShowColumnPopover(!showColumnPopover)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-body-sm font-medium border transition-colors ${
                  extraColCount > 0 || showColumnPopover
                    ? "bg-brand-soft text-brand-hover border-brand-border"
                    : "bg-white text-ink border-line hover:bg-surface-subtle"
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cột</span>
              </button>

              {showColumnPopover && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-line shadow-xl p-3.5 z-30 space-y-2.5 text-caption">
                  <div className="font-semibold text-ink pb-1.5 border-b border-line">
                    Hiển thị thêm cột phụ
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={extraCols.contract}
                      onChange={(e) =>
                        setExtraCols({
                          ...extraCols,
                          contract: e.target.checked,
                        })
                      }
                      className="rounded accent-brand"
                    />
                    <span>Hợp đồng (Số &amp; Ngày HĐ)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={extraCols.invoiceSales}
                      onChange={(e) =>
                        setExtraCols({
                          ...extraCols,
                          invoiceSales: e.target.checked,
                        })
                      }
                      className="rounded accent-brand"
                    />
                    <span>Số Hóa đơn &amp; NV Bán</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={extraCols.vin}
                      onChange={(e) =>
                        setExtraCols({ ...extraCols, vin: e.target.checked })
                      }
                      className="rounded accent-brand"
                    />
                    <span>Số khung (VIN đầy đủ)</span>
                  </label>
                </div>
              )}
            </div>

            {(activeFilterCount > 0 || debouncedQ) && (
              <button
                type="button"
                onClick={resetAllFilters}
                title="Xóa tất cả bộ lọc"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-caption text-ink-subtle hover:text-ink hover:bg-surface-subtle"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table
            className={`w-full text-left border-collapse ${
              extraColCount === 0 ? "table-fixed" : "table-auto"
            }`}
          >
            <thead>
              <tr className="sticky top-0 z-10 bg-slate-50 border-b border-line text-xs font-medium text-ink-subtle">
                <th
                  className={`py-2.5 px-3.5 ${
                    extraColCount === 0 ? "w-[21%]" : ""
                  }`}
                >
                  Khách hàng
                </th>
                <th
                  className={`py-2.5 px-2.5 ${
                    extraColCount === 0 ? "w-[17%]" : ""
                  }`}
                >
                  Xe &amp; Biển số
                </th>
                <th
                  className={`py-2.5 px-2.5 ${
                    extraColCount === 0 ? "w-[13%]" : ""
                  }`}
                >
                  Địa bàn
                </th>
                <th
                  className={`py-2.5 px-2.5 ${
                    extraColCount === 0 ? "w-[12%]" : ""
                  }`}
                >
                  Vận hành
                </th>
                {extraCols.contract && (
                  <th className="py-2.5 px-2.5">Hợp đồng</th>
                )}
                {extraCols.invoiceSales && (
                  <th className="py-2.5 px-2.5">Hóa đơn / NV</th>
                )}
                {extraCols.vin && <th className="py-2.5 px-2.5">Số khung</th>}
                <th
                  className={`py-2.5 px-2.5 ${
                    extraColCount === 0 ? "w-[13%]" : ""
                  }`}
                >
                  Trạng thái CSKH
                </th>
                <th
                  className={`py-2.5 px-2.5 ${
                    extraColCount === 0 ? "w-[14%]" : ""
                  }`}
                >
                  CS gần nhất
                </th>
                <th
                  className={`py-2.5 px-3.5 text-right ${
                    extraColCount === 0 ? "w-[10%]" : ""
                  }`}
                >
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-body">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={totalColSpan} className="py-3 px-4">
                      <div className="h-9 bg-surface-subtle rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="py-14 text-center text-body text-ink-subtle"
                  >
                    Không tìm thấy hồ sơ khách hàng khớp với điều kiện lọc hiện
                    tại.
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const hasZalo =
                    row.zalo_status &&
                    !["", "Chưa KB", "Bị chặn", "Không dùng"].includes(
                      row.zalo_status
                    );
                  const hasSv =
                    row.service_status &&
                    !["", "0", "Chưa ghé"].includes(row.service_status);

                  return (
                    <tr
                      key={row.id}
                      onClick={() =>
                        setDrawerState({
                          id: row.id,
                          tab: "info",
                          addCare: false,
                        })
                      }
                      className="cursor-pointer transition-colors hover:bg-surface-subtle"
                    >
                      <td className="py-3 px-3.5 align-top overflow-hidden">
                        <div
                          className="font-semibold text-ink truncate"
                          title={row.customer_name}
                        >
                          {row.customer_name}
                        </div>
                        <div className="mt-0.5 truncate">
                          <PhoneActionRow phone={row.primary_phone} compact />
                        </div>
                      </td>

                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <PlateBadge plate={row.license_plate} />
                          <span className="font-medium text-ink truncate text-body-sm">
                            {row.vehicle_model || ""}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-ink-subtle truncate tabular-nums">
                          {[row.brand, row.body_type, row.year]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        <div>
                          <RouteBadge code={row.route_code} />
                        </div>
                        <div
                          className="mt-1 text-xs text-ink-subtle truncate"
                          title={
                            [row.district, row.province]
                              .filter(Boolean)
                              .join(", ") ||
                            row.address ||
                            ""
                          }
                        >
                          {[row.district, row.province]
                            .filter(Boolean)
                            .join(", ") ||
                            row.address ||
                            "—"}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums overflow-hidden">
                        <div className="font-medium text-ink text-body-sm">
                          {row.latest_km
                            ? `${row.latest_km.toLocaleString("vi-VN")} km`
                            : "—"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-badge">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              hasZalo ? "text-emerald-700" : "text-ink-faint"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                hasZalo ? "bg-emerald-500" : "bg-line-strong"
                              }`}
                            />
                            Zalo{hasZalo ? ` T${row.zalo_status}` : ""}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              hasSv
                                ? "text-brand-hover font-medium"
                                : "text-ink-faint"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                hasSv ? "bg-brand" : "bg-line-strong"
                              }`}
                            />
                            {hasSv ? "Ghé DV" : "Dịch vụ"}
                          </span>
                        </div>
                      </td>

                      {extraCols.contract && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums text-caption">
                          <div className="font-medium text-ink">
                            {row.contract_no || "—"}
                          </div>
                          <div className="text-badge text-ink-subtle">
                            {row.contract_date || "—"}
                          </div>
                        </td>
                      )}
                      {extraCols.invoiceSales && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums text-caption">
                          <div className="text-ink">
                            {row.invoice_no || "—"}
                          </div>
                          <div className="text-badge text-ink-subtle">
                            {row.sales_staff || "—"}
                          </div>
                        </td>
                      )}
                      {extraCols.vin && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap font-mono text-xs text-ink-secondary">
                          {row.vin_chassis || "—"}
                        </td>
                      )}

                      <td className="py-3 px-2.5 align-top whitespace-nowrap overflow-hidden">
                        <CareStatusBadge status={row.care_status} />
                      </td>

                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        {row._count.care_logs > 0 ? (
                          <div>
                            <div className="flex items-center gap-1 text-xs text-ink-subtle tabular-nums truncate">
                              <span>
                                {row.last_care_date
                                  ? new Date(
                                      row.last_care_date
                                    ).toLocaleDateString("vi-VN")
                                  : `Lần ${row._count.care_logs}`}
                              </span>
                              <span>· {row._count.care_logs} lần</span>
                              {row._count.post_service_feedbacks > 0 && (
                                <span
                                  className="w-2 h-2 rounded-full bg-red-500 shrink-0"
                                  title="Có phản hồi sau BD"
                                />
                              )}
                            </div>
                            <div
                              className="mt-0.5 text-caption text-ink-secondary truncate"
                              title={row.last_care_summary || ""}
                            >
                              {row.last_care_summary}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-faint">
                            Chưa liên hệ
                          </span>
                        )}
                      </td>

                      <td
                        className="py-3 px-3.5 align-top text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setDrawerState({
                                id: row.id,
                                tab: "info",
                                addCare: false,
                              })
                            }
                            className="px-2 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted"
                          >
                            Chi tiết
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-caption text-ink-subtle tabular-nums">
          <div className="flex items-center gap-3">
            <span>
              Hiển thị{" "}
              <strong className="text-ink font-medium">
                {total === 0 ? 0 : (page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, total)}
              </strong>{" "}
              /{" "}
              <strong className="text-ink font-medium">
                {total.toLocaleString("vi-VN")}
              </strong>{" "}
              hồ sơ
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded-md border border-line bg-white text-ink"
            >
              <option value={25}>25 / trang</option>
              <option value={50}>50 / trang</option>
              <option value={100}>100 / trang</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(1)}
              className="px-2.5 py-1 rounded-md border border-line bg-white text-ink hover:bg-surface-subtle disabled:opacity-40"
            >
              Đầu
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded-md border border-line bg-white text-ink hover:bg-surface-subtle disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-medium text-ink">
              {page} / {totalPages.toLocaleString("vi-VN")}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded-md border border-line bg-white text-ink hover:bg-surface-subtle disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2.5 py-1 rounded-md border border-line bg-white text-ink hover:bg-surface-subtle disabled:opacity-40"
            >
              Cuối
            </button>
          </div>
        </div>
      </div>

      <CustomerDetailDrawer
        customerId={drawerState.id}
        initialTab={drawerState.tab}
        autoOpenAddCare={drawerState.addCare}
        onClose={() =>
          setDrawerState({ id: null, tab: "info", addCare: false })
        }
        onUpdated={() => fetchCustomers()}
      />

      <CustomerFormModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(newId) => {
          fetchCustomers();
          setDrawerState({ id: newId, tab: "info", addCare: false });
        }}
      />
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-body-sm text-ink-subtle">
          Đang tải danh sách khách hàng...
        </div>
      }
    >
      <CustomersPageContent />
    </Suspense>
  );
}
