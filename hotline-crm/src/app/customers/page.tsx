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

  // Optional columns toggle (off by default to guarantee zero horizontal overflow on 1366x768)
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

  // Close popovers on outside click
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
    <div className="p-6 max-w-[1600px] mx-auto space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">
          Khách hàng
        </h1>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] transition-colors tabular-nums"
          >
            <Download className="w-3.5 h-3.5 text-[#64748B]" />
            Xuất Excel ({total.toLocaleString("vi-VN")})
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Thêm mới
          </button>
        </div>
      </div>

      {/* Main White Card Container */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] flex flex-col">
        {/* Compact 1-Row Toolbar: Tabs + Search + Quick Route + Popover Filters + Column Customizer */}
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          {/* Left: Segmented Tabs */}
          <div className="inline-flex items-center p-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                setTab("active");
                setFilters((f) => ({ ...f, care_status: "" }));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors inline-flex items-center gap-2 ${
                tab === "active"
                  ? "bg-white text-[#1E2B7B] shadow-sm border border-[#E2E8F0]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <span>Đang chăm</span>
              <span className="text-[11.5px] text-[#64748B] tabular-nums">
                {tabCounts.active.toLocaleString("vi-VN")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab("all");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors inline-flex items-center gap-2 ${
                tab === "all"
                  ? "bg-white text-[#1E2B7B] shadow-sm border border-[#E2E8F0]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <span>Tất cả</span>
              <span className="text-[11.5px] text-[#64748B] tabular-nums">
                {tabCounts.all.toLocaleString("vi-VN")}
              </span>
            </button>
          </div>

          {/* Right: Search, Quick Route, Advanced Filter Popover, Column Customizer */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-48 xl:w-64">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tên KH, SĐT, Biển số..."
                className="w-full pl-8 pr-7 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] bg-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1E2B7B]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Route Select */}
            <select
              value={filters.route_code}
              onChange={(e) => updateFilter("route_code", e.target.value)}
              className="hidden lg:block px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] max-w-[145px]"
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

            {/* Advanced Filter Popover */}
            <div className="relative" ref={filterPopRef}>
              <button
                type="button"
                onClick={() => setShowFilterPopover(!showFilterPopover)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
                  activeFilterCount > 0 || showFilterPopover
                    ? "bg-[#EEF1FA] text-[#16205E] border-[#C7D1F0]"
                    : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Bộ lọc</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#1E2B7B] text-white text-[11px] tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {showFilterPopover && (
                <div className="absolute right-0 mt-2 w-[340px] sm:w-[540px] bg-white rounded-xl border border-[#E2E8F0] shadow-xl p-4 z-30 space-y-3.5 text-[12px]">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                    <span className="text-[13.5px] font-semibold text-[#0F172A]">
                      Bộ lọc đa điều kiện
                    </span>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-[12px] text-[#1E2B7B] hover:underline inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Đặt lại mặc định
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-medium text-[#64748B]">
                        Năm mua
                      </label>
                      <select
                        value={filters.year}
                        onChange={(e) => updateFilter("year", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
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
                      <label className="font-medium text-[#64748B]">
                        Hãng xe
                      </label>
                      <select
                        value={filters.brand}
                        onChange={(e) => updateFilter("brand", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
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
                      <label className="font-medium text-[#64748B]">
                        Loại thùng
                      </label>
                      <input
                        type="text"
                        value={filters.body_type}
                        onChange={(e) =>
                          updateFilter("body_type", e.target.value)
                        }
                        placeholder="TMB, TK, TL..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px]"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        Tỉnh / TP
                      </label>
                      <input
                        type="text"
                        value={filters.province}
                        onChange={(e) =>
                          updateFilter("province", e.target.value)
                        }
                        placeholder="Hà Nội, Hải Phòng..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px]"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        Xã / Phường
                      </label>
                      <input
                        type="text"
                        value={filters.district}
                        onChange={(e) =>
                          updateFilter("district", e.target.value)
                        }
                        placeholder="Phù Đổng, Hạ Bằng, Thanh Liệt..."
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px]"
                      />
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        Tuyến đường
                      </label>
                      <select
                        value={filters.route_code}
                        onChange={(e) =>
                          updateFilter("route_code", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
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
                      <label className="font-medium text-[#64748B]">
                        Trạng thái CSKH
                      </label>
                      <select
                        value={filters.care_status}
                        onChange={(e) =>
                          updateFilter("care_status", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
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
                      <label className="font-medium text-[#64748B]">
                        Kết nối Zalo
                      </label>
                      <select
                        value={filters.has_zalo}
                        onChange={(e) =>
                          updateFilter("has_zalo", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
                      >
                        <option value="">Tất cả</option>
                        <option value="yes">Đã kết bạn Zalo</option>
                        <option value="no">Chưa kết bạn Zalo</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        Lịch sử Xưởng DV
                      </label>
                      <select
                        value={filters.has_service}
                        onChange={(e) =>
                          updateFilter("has_service", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
                      >
                        <option value="">Tất cả</option>
                        <option value="yes">Đã ghé Dịch vụ</option>
                        <option value="no">Chưa ghé Dịch vụ</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        TT Hợp đồng
                      </label>
                      <select
                        value={filters.order_status}
                        onChange={(e) =>
                          updateFilter("order_status", e.target.value)
                        }
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
                      >
                        <option value="">Tất cả</option>
                        <option value="Hoàn thành">Hoàn thành</option>
                        <option value="Chưa hoàn thành">Chưa hoàn thành</option>
                        <option value="CHUA_CAP_NHAT">Chưa cập nhật</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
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
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px] tabular-nums"
                        />
                        <input
                          type="number"
                          placeholder="Đến"
                          value={filters.max_km}
                          onChange={(e) =>
                            updateFilter("max_km", e.target.value)
                          }
                          className="w-1/2 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[12.5px] tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-medium text-[#64748B]">
                        Sắp xếp theo
                      </label>
                      <select
                        value={filters.sortBy}
                        onChange={(e) => updateFilter("sortBy", e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[12.5px]"
                      >
                        <option value="year_desc">Năm mua mới nhất</option>
                        <option value="last_care_desc">Mới CSKH gần đây</option>
                        <option value="followup_asc">Lịch hẹn gần nhất</option>
                        <option value="km_desc">Số KM cao → thấp</option>
                        <option value="year_asc">Năm mua cũ → mới</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowFilterPopover(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#1E2B7B] text-white text-[12.5px] font-medium hover:bg-[#16205E]"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Column Customizer Popover */}
            <div className="relative" ref={colPopRef}>
              <button
                type="button"
                onClick={() => setShowColumnPopover(!showColumnPopover)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
                  extraColCount > 0 || showColumnPopover
                    ? "bg-[#EEF1FA] text-[#16205E] border-[#C7D1F0]"
                    : "bg-white text-[#0F172A] border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cột</span>
              </button>

              {showColumnPopover && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#E2E8F0] shadow-xl p-3.5 z-30 space-y-2.5 text-[12.5px]">
                  <div className="font-semibold text-[#0F172A] pb-1.5 border-b border-[#E2E8F0]">
                    Hiển thị thêm cột phụ
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-[#334155]">
                    <input
                      type="checkbox"
                      checked={extraCols.contract}
                      onChange={(e) =>
                        setExtraCols({
                          ...extraCols,
                          contract: e.target.checked,
                        })
                      }
                      className="rounded accent-[#1E2B7B]"
                    />
                    <span>Hợp đồng (Số &amp; Ngày HĐ)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[#334155]">
                    <input
                      type="checkbox"
                      checked={extraCols.invoiceSales}
                      onChange={(e) =>
                        setExtraCols({
                          ...extraCols,
                          invoiceSales: e.target.checked,
                        })
                      }
                      className="rounded accent-[#1E2B7B]"
                    />
                    <span>Số Hóa đơn &amp; NV Bán</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[#334155]">
                    <input
                      type="checkbox"
                      checked={extraCols.vin}
                      onChange={(e) =>
                        setExtraCols({ ...extraCols, vin: e.target.checked })
                      }
                      className="rounded accent-[#1E2B7B]"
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
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12.5px] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {/* Clean 7-Column Enterprise Table */}
        <div className="overflow-x-auto">
          <table
            className={`w-full text-left border-collapse ${
              extraColCount === 0 ? "table-fixed" : "table-auto"
            }`}
          >
            <thead>
              <tr className="sticky top-0 z-10 bg-slate-50 border-b border-[#E2E8F0] text-[12px] font-medium text-[#64748B]">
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
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={totalColSpan} className="py-3 px-4">
                      <div className="h-9 bg-[#F8FAFC] rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="py-14 text-center text-[13.5px] text-[#64748B]"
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
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                    >
                      {/* 1. Khách hàng */}
                      <td className="py-3 px-3.5 align-top overflow-hidden">
                        <div
                          className="font-semibold text-[#0F172A] truncate"
                          title={row.customer_name}
                        >
                          {row.customer_name}
                        </div>
                        <div className="mt-0.5 truncate">
                          <PhoneActionRow phone={row.primary_phone} compact />
                        </div>
                      </td>

                      {/* 2. Xe & Biển số */}
                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <PlateBadge plate={row.license_plate} />
                          <span className="font-medium text-[#0F172A] truncate text-[13px]">
                            {row.vehicle_model || ""}
                          </span>
                        </div>
                        <div className="mt-1 text-[12px] text-[#64748B] truncate tabular-nums">
                          {[row.brand, row.body_type, row.year]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </div>
                      </td>

                      {/* 3. Địa bàn */}
                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        <div>
                          <RouteBadge code={row.route_code} />
                        </div>
                        <div
                          className="mt-1 text-[12px] text-[#64748B] truncate"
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

                      {/* 4. Vận hành */}
                      <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums overflow-hidden">
                        <div className="font-medium text-[#0F172A] text-[13px]">
                          {row.latest_km
                            ? `${row.latest_km.toLocaleString("vi-VN")} km`
                            : "—"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11.5px]">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              hasZalo ? "text-[#047857]" : "text-[#94A3B8]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                hasZalo ? "bg-[#10B981]" : "bg-[#CBD5E1]"
                              }`}
                            />
                            Zalo{hasZalo ? ` T${row.zalo_status}` : ""}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              hasSv
                                ? "text-[#16205E] font-medium"
                                : "text-[#94A3B8]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                hasSv ? "bg-[#1E2B7B]" : "bg-[#CBD5E1]"
                              }`}
                            />
                            {hasSv ? "Ghé DV" : "Dịch vụ"}
                          </span>
                        </div>
                      </td>

                      {/* Optional extra columns */}
                      {extraCols.contract && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums text-[12.5px]">
                          <div className="font-medium text-[#0F172A]">
                            {row.contract_no || "—"}
                          </div>
                          <div className="text-[11.5px] text-[#64748B]">
                            {row.contract_date || "—"}
                          </div>
                        </td>
                      )}
                      {extraCols.invoiceSales && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap tabular-nums text-[12.5px]">
                          <div className="text-[#0F172A]">
                            {row.invoice_no || "—"}
                          </div>
                          <div className="text-[11.5px] text-[#64748B]">
                            {row.sales_staff || "—"}
                          </div>
                        </td>
                      )}
                      {extraCols.vin && (
                        <td className="py-3 px-2.5 align-top whitespace-nowrap font-mono text-[12px] text-[#334155]">
                          {row.vin_chassis || "—"}
                        </td>
                      )}

                      {/* 5. Trạng thái CSKH */}
                      <td className="py-3 px-2.5 align-top whitespace-nowrap overflow-hidden">
                        <CareStatusBadge status={row.care_status} />
                      </td>

                      {/* 6. CS gần nhất */}
                      <td className="py-3 px-2.5 align-top overflow-hidden">
                        {row._count.care_logs > 0 ? (
                          <div>
                            <div className="flex items-center gap-1 text-[12px] text-[#64748B] tabular-nums truncate">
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
                                  className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0"
                                  title="Có phản hồi sau BD"
                                />
                              )}
                            </div>
                            <div
                              className="mt-0.5 text-[12.5px] text-[#334155] truncate"
                              title={row.last_care_summary || ""}
                            >
                              {row.last_care_summary}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[12px] text-[#94A3B8]">
                            Chưa liên hệ
                          </span>
                        )}
                      </td>

                      {/* 7. Thao tác */}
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
                            className="px-2 py-1 rounded-md text-[12px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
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

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12.5px] text-[#64748B] tabular-nums">
          <div className="flex items-center gap-3">
            <span>
              Hiển thị{" "}
              <strong className="text-[#0F172A] font-medium">
                {total === 0 ? 0 : (page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, total)}
              </strong>{" "}
              /{" "}
              <strong className="text-[#0F172A] font-medium">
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
              className="px-2 py-1 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A]"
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
              className="px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              Đầu
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-medium text-[#0F172A]">
              {page} / {totalPages.toLocaleString("vi-VN")}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              Cuối
            </button>
          </div>
        </div>
      </div>

      {/* 3-Tab Right Drawer */}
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
        <div className="p-6 text-[13px] text-[#64748B]">
          Đang tải danh sách khách hàng...
        </div>
      }
    >
      <CustomersPageContent />
    </Suspense>
  );
}
