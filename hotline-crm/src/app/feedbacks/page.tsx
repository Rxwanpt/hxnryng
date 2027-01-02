"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Columns,
  List,
  Plus,
  Search,
  Check,
  ArrowRight,
  X,
} from "lucide-react";
import {
  PhoneActionRow,
  PlateBadge,
  RouteBadge,
  TicketStatusBadge,
} from "@/components/ui/Badges";
import CustomerDetailDrawer from "@/components/customers/CustomerDetailDrawer";

interface FeedbackTicket {
  id: number;
  vehicle_customer_id: number;
  care_log_id: number | null;
  reported_date: string;
  workshop_branch: string;
  issue_summary: string;
  severity: string;
  ticket_status: string;
  resolution_note: string | null;
  resolved_at: string | null;
  daysOpen: number;
  isOverdue: boolean;
  vehicle_customer: {
    id: number;
    customer_name: string;
    primary_phone: string | null;
    license_plate: string | null;
    brand: string | null;
    vehicle_model: string | null;
    route_code: string | null;
  };
}

const KANBAN_COLUMNS = [
  {
    key: "MOI_GHI_NHAN",
    title: "Mới tiếp nhận",
    dotCls: "bg-red-500",
  },
  {
    key: "DANG_XU_LY",
    title: "Đang xử lý",
    dotCls: "bg-amber-500",
  },
  {
    key: "CHO_KIEM_TRA_LAI",
    title: "Chờ xác nhận",
    dotCls: "bg-brand",
  },
  {
    key: "DA_GIAI_QUYET",
    title: "Hoàn tất",
    dotCls: "bg-emerald-500",
  },
];

export default function FeedbacksPage() {
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [items, setItems] = useState<FeedbackTicket[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    pendingTotal: 0,
    overdueTotal: 0,
    byStatus: {
      MOI_GHI_NHAN: 0,
      DANG_XU_LY: 0,
      CHO_KIEM_TRA_LAI: 0,
      DA_GIAI_QUYET: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [workshopFilter, setWorkshopFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [drawerCustomerId, setDrawerCustomerId] = useState<number | null>(null);
  const [editingTicket, setEditingTicket] = useState<FeedbackTicket | null>(
    null
  );
  const [resolutionForm, setResolutionForm] = useState({
    ticket_status: "",
    workshop_branch: "",
    severity: "",
    resolution_note: "",
  });
  const [savingUpdate, setSavingUpdate] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOptions, setCustomerOptions] = useState<
    Array<{
      id: number;
      customer_name: string;
      license_plate: string | null;
      primary_phone: string | null;
    }>
  >([]);
  const [newTicketForm, setNewTicketForm] = useState({
    vehicle_customer_id: 0,
    selected_label: "",
    reported_date: new Date().toISOString().slice(0, 10),
    workshop_branch: "Xưởng Ngọc Hồi",
    severity: "CAO",
    issue_summary: "",
  });

  const fetchFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set("q", q.trim());
      if (workshopFilter) qs.set("workshop_branch", workshopFilter);
      if (overdueOnly) qs.set("overdue_only", "1");

      const res = await fetch(`/api/feedbacks?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setItems(json.items || []);
        if (json.summary) setSummary(json.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [q, workshopFilter, overdueOnly]);

  useEffect(() => {
    fetchFeedbacks();
  }, [fetchFeedbacks]);

  useEffect(() => {
    if (!showCreateModal || customerSearch.trim().length < 2) {
      setCustomerOptions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(
        `/api/customers?tab=all&pageSize=10&q=${encodeURIComponent(
          customerSearch.trim()
        )}`
      );
      if (res.ok) {
        const json = await res.json();
        setCustomerOptions(json.items || []);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [customerSearch, showCreateModal]);

  const openUpdateModal = (ticket: FeedbackTicket) => {
    setEditingTicket(ticket);
    setResolutionForm({
      ticket_status: ticket.ticket_status,
      workshop_branch: ticket.workshop_branch,
      severity: ticket.severity,
      resolution_note: ticket.resolution_note || "",
    });
  };

  const quickAdvanceStatus = async (
    ticket: FeedbackTicket,
    nextStatus: string
  ) => {
    await fetch(`/api/feedbacks/${ticket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_status: nextStatus }),
    });
    fetchFeedbacks();
  };

  const handleSaveTicketUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket) return;
    setSavingUpdate(true);
    try {
      const res = await fetch(`/api/feedbacks/${editingTicket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resolutionForm),
      });
      if (res.ok) {
        setEditingTicket(null);
        fetchFeedbacks();
      }
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleCreateNewTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketForm.vehicle_customer_id || !newTicketForm.issue_summary) {
      return;
    }
    setSavingUpdate(true);
    try {
      const res = await fetch("/api/feedbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTicketForm),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNewTicketForm({
          vehicle_customer_id: 0,
          selected_label: "",
          reported_date: new Date().toISOString().slice(0, 10),
          workshop_branch: "Xưởng Ngọc Hồi",
          severity: "CAO",
          issue_summary: "",
        });
        setCustomerSearch("");
        fetchFeedbacks();
      }
    } finally {
      setSavingUpdate(false);
    }
  };

  const severityPill = (sev: string) => {
    if (sev === "CAO") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-badge font-medium bg-red-50 text-red-700">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          Mức cao
        </span>
      );
    }
    if (sev === "THAP") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-badge font-medium bg-surface-muted text-ink-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-ink-faint" />
          Mức thấp
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-badge font-medium bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Trung bình
      </span>
    );
  };

  return (
    <div className="p-6 max-w-content-wide mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-title font-semibold tracking-tight text-ink">
          Phản hồi dịch vụ
        </h1>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-caption font-medium transition-colors ${
                viewMode === "kanban"
                  ? "bg-brand-soft text-brand-hover"
                  : "text-ink-subtle hover:text-ink"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-caption font-medium transition-colors ${
                viewMode === "table"
                  ? "bg-brand-soft text-brand-hover"
                  : "text-ink-subtle hover:text-ink"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Danh sách
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-body-sm font-medium bg-brand text-white hover:bg-brand-hover transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tạo phiếu sự cố
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-line px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap text-caption tabular-nums">
          <span className="px-2.5 py-1 rounded-md bg-surface-subtle border border-line text-ink-muted">
            Tổng phiếu:{" "}
            <strong className="text-ink">{summary.total}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 font-medium">
            Chờ xử lý: {summary.pendingTotal}
          </span>
          <button
            type="button"
            onClick={() => setOverdueOnly(!overdueOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-colors ${
              overdueOnly
                ? "bg-brand text-white"
                : "bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                overdueOnly ? "bg-white" : "bg-red-500"
              }`}
            />
            Quá hạn: {summary.overdueTotal}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-60">
            <Search className="w-3.5 h-3.5 text-ink-faint absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm biển số, tên KH, lỗi..."
              className="w-full pl-8 pr-3 py-1.5 text-body-sm rounded-lg border border-line focus:outline-none focus:border-brand"
            />
          </div>

          <select
            value={workshopFilter}
            onChange={(e) => setWorkshopFilter(e.target.value)}
            className="px-3 py-1.5 text-body-sm rounded-lg border border-line bg-white text-ink"
          >
            <option value="">Tất cả xưởng dịch vụ</option>
            <option value="Xưởng Ngọc Hồi">Xưởng Ngọc Hồi</option>
            <option value="Xưởng Chương Mỹ">Xưởng Chương Mỹ</option>
            <option value="Xưởng Mê Linh">Xưởng Mê Linh</option>
            <option value="Bảo dưỡng lưu động / Khác">Lưu động / Khác</option>
          </select>
        </div>
      </div>

      {viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {KANBAN_COLUMNS.map((col) => {
            const colItems = items.filter((t) => t.ticket_status === col.key);
            return (
              <div
                key={col.key}
                className="bg-white rounded-xl border border-line flex flex-col max-h-modal"
              >
                <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-body font-semibold text-ink">
                    <span className={`w-2 h-2 rounded-full ${col.dotCls}`} />
                    {col.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-muted text-ink-muted text-xs font-medium tabular-nums">
                    {colItems.length}
                  </span>
                </div>

                <div className="p-3 space-y-3 overflow-y-auto bg-surface-subtle/60 flex-1">
                  {loading ? (
                    <div className="h-28 bg-white rounded-lg border border-line animate-pulse" />
                  ) : colItems.length === 0 ? (
                    <div className="py-10 text-center text-caption text-ink-faint">
                      Không có phiếu
                    </div>
                  ) : (
                    colItems.map((ticket) => (
                      <div
                        key={ticket.id}
                        className={`p-3.5 rounded-xl bg-white border border-line hover:border-line-strong transition-colors space-y-2.5 text-body-sm ${
                          ticket.isOverdue
                            ? "border-l-3 border-l-red-500"
                            : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDrawerCustomerId(ticket.vehicle_customer.id)
                              }
                              className="font-semibold text-ink hover:text-brand text-left truncate block max-w-full"
                            >
                              {ticket.vehicle_customer.customer_name}
                            </button>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {ticket.vehicle_customer.license_plate && (
                                <PlateBadge
                                  plate={ticket.vehicle_customer.license_plate}
                                />
                              )}
                              <span className="text-xs text-ink-subtle">
                                {ticket.workshop_branch}
                              </span>
                            </div>
                          </div>

                          {ticket.isOverdue && (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-medium text-2xs tabular-nums">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              {ticket.daysOpen} ngày
                            </span>
                          )}
                        </div>

                        <p className="text-ink-secondary whitespace-pre-wrap leading-relaxed line-clamp-4 text-caption">
                          {ticket.issue_summary}
                        </p>

                        {ticket.resolution_note && (
                          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs">
                            <strong>Xử lý:</strong> {ticket.resolution_note}
                          </div>
                        )}

                        <div className="pt-2 flex items-center justify-between gap-2 border-t border-surface-muted">
                          {severityPill(ticket.severity)}
                          <span className="text-badge text-ink-subtle tabular-nums">
                            {new Date(ticket.reported_date).toLocaleDateString(
                              "vi-VN"
                            )}
                          </span>
                        </div>

                        <PhoneActionRow
                          phone={ticket.vehicle_customer.primary_phone}
                          compact
                        />

                        <div className="pt-1 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openUpdateModal(ticket)}
                            className="px-2.5 py-1 rounded-md border border-line bg-white hover:bg-surface-subtle text-ink font-medium text-xs"
                          >
                            Cập nhật
                          </button>

                          {ticket.ticket_status === "MOI_GHI_NHAN" && (
                            <button
                              type="button"
                              onClick={() =>
                                quickAdvanceStatus(ticket, "DANG_XU_LY")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-soft hover:bg-brand-soft-hover text-brand-hover font-medium text-xs"
                            >
                              Giao xưởng <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          {(ticket.ticket_status === "DANG_XU_LY" ||
                            ticket.ticket_status === "CHO_KIEM_TRA_LAI") && (
                            <button
                              type="button"
                              onClick={() =>
                                quickAdvanceStatus(ticket, "DA_GIAI_QUYET")
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium text-xs"
                            >
                              <Check className="w-3 h-3" /> Hoàn tất
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-line overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="sticky top-0 bg-slate-50 border-b border-line text-xs font-medium text-ink-subtle">
                <th className="py-2.5 px-4">Mã / Ngày báo</th>
                <th className="py-2.5 px-3">Khách hàng &amp; Xe</th>
                <th className="py-2.5 px-3">Xưởng &amp; Mức độ</th>
                <th className="py-2.5 px-3">Nội dung sự cố</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3">Kết quả xử lý</th>
                <th className="py-2.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-body">
              {items.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="hover:bg-surface-subtle transition-colors"
                >
                  <td className="py-3 px-4 align-top whitespace-nowrap tabular-nums">
                    <div className="font-semibold text-ink">
                      #{ticket.id}
                    </div>
                    <div className="text-xs text-ink-subtle">
                      {new Date(ticket.reported_date).toLocaleDateString(
                        "vi-VN"
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top">
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerCustomerId(ticket.vehicle_customer.id)
                      }
                      className="font-semibold text-ink hover:text-brand text-left"
                    >
                      {ticket.vehicle_customer.customer_name}
                    </button>
                    <div className="flex items-center gap-1.5 mt-1">
                      {ticket.vehicle_customer.license_plate && (
                        <PlateBadge
                          plate={ticket.vehicle_customer.license_plate}
                        />
                      )}
                      <RouteBadge code={ticket.vehicle_customer.route_code} />
                    </div>
                    <div className="mt-1">
                      <PhoneActionRow
                        phone={ticket.vehicle_customer.primary_phone}
                        compact
                      />
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    <div className="font-medium text-ink text-body-sm">
                      {ticket.workshop_branch}
                    </div>
                    <div className="mt-1">{severityPill(ticket.severity)}</div>
                  </td>
                  <td className="py-3 px-3 align-top max-w-md whitespace-pre-wrap text-ink-secondary text-body-sm">
                    {ticket.issue_summary}
                  </td>
                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    <TicketStatusBadge
                      status={ticket.ticket_status}
                      isOverdue={ticket.isOverdue}
                      daysOpen={ticket.daysOpen}
                    />
                  </td>
                  <td className="py-3 px-3 align-top max-w-xs text-caption text-ink-subtle">
                    {ticket.resolution_note || "—"}
                  </td>
                  <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openUpdateModal(ticket)}
                      className="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-surface-subtle text-ink text-caption font-medium"
                    >
                      Cập nhật
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl overflow-hidden border border-line">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-subhead font-semibold text-ink tabular-nums">
                Cập nhật Phiếu #{editingTicket.id} ·{" "}
                {editingTicket.vehicle_customer.license_plate ||
                  editingTicket.vehicle_customer.customer_name}
              </h3>
              <button
                onClick={() => setEditingTicket(null)}
                className="p-1 rounded-lg text-ink-subtle hover:bg-surface-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveTicketUpdate}
              className="p-5 space-y-4 text-xs"
            >
              <div className="p-3.5 rounded-lg bg-surface-subtle border border-line text-body-sm text-ink-secondary whitespace-pre-wrap">
                {editingTicket.issue_summary}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-ink-subtle">
                    Trạng thái xử lý
                  </label>
                  <select
                    value={resolutionForm.ticket_status}
                    onChange={(e) =>
                      setResolutionForm({
                        ...resolutionForm,
                        ticket_status: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-line bg-white text-body"
                  >
                    <option value="MOI_GHI_NHAN">Mới ghi nhận</option>
                    <option value="DANG_XU_LY">Đang xử lý</option>
                    <option value="CHO_KIEM_TRA_LAI">Chờ kiểm tra lại</option>
                    <option value="DA_GIAI_QUYET">Đã giải quyết</option>
                  </select>
                </div>

                <div>
                  <label className="font-medium text-ink-subtle">
                    Xưởng phụ trách
                  </label>
                  <select
                    value={resolutionForm.workshop_branch}
                    onChange={(e) =>
                      setResolutionForm({
                        ...resolutionForm,
                        workshop_branch: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-line bg-white text-body"
                  >
                    <option value="Xưởng Ngọc Hồi">Xưởng Ngọc Hồi</option>
                    <option value="Xưởng Chương Mỹ">Xưởng Chương Mỹ</option>
                    <option value="Xưởng Mê Linh">Xưởng Mê Linh</option>
                    <option value="Bảo dưỡng lưu động / Khác">
                      Lưu động / Khác
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-ink-subtle">
                  Kết quả xử lý / Ghi chú khắc phục
                </label>
                <textarea
                  rows={3}
                  value={resolutionForm.resolution_note}
                  onChange={(e) =>
                    setResolutionForm({
                      ...resolutionForm,
                      resolution_note: e.target.value,
                    })
                  }
                  placeholder="Ghi rõ phương án xưởng đã hỗ trợ hoặc kết quả kiểm tra lại..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTicket(null)}
                  className="px-4 py-2 rounded-lg border border-line text-ink-muted text-body-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingUpdate}
                  className="px-4 py-2 rounded-lg bg-brand text-white text-body-sm font-medium hover:bg-brand-hover"
                >
                  {savingUpdate ? "Đang lưu..." : "Lưu cập nhật"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl overflow-hidden border border-line">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-subhead font-semibold text-ink">
                Tạo phiếu phản hồi sự cố sau bảo dưỡng
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-ink-subtle hover:bg-surface-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateNewTicket}
              className="p-5 space-y-4 text-xs"
            >
              <div>
                <label className="font-medium text-ink-subtle">
                  Tìm &amp; chọn Khách hàng / Biển số xe *
                </label>
                {newTicketForm.vehicle_customer_id ? (
                  <div className="mt-1 p-2.5 rounded-lg bg-brand-soft border border-brand-border flex items-center justify-between">
                    <span className="font-medium text-brand-hover text-body-sm">
                      {newTicketForm.selected_label}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNewTicketForm({
                          ...newTicketForm,
                          vehicle_customer_id: 0,
                          selected_label: "",
                        })
                      }
                      className="text-xs text-ink-subtle hover:text-ink"
                    >
                      Đổi xe
                    </button>
                  </div>
                ) : (
                  <div className="mt-1 relative">
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Nhập biển số (VD: 19B-136.51), SĐT hoặc tên KH..."
                      className="w-full px-3 py-2 rounded-lg border border-line text-body"
                    />
                    {customerOptions.length > 0 && (
                      <div className="mt-1 border border-line rounded-lg bg-white shadow-lg max-h-44 overflow-y-auto divide-y divide-surface-muted">
                        {customerOptions.map((opt) => (
                          <button
                            type="button"
                            key={opt.id}
                            onClick={() =>
                              setNewTicketForm({
                                ...newTicketForm,
                                vehicle_customer_id: opt.id,
                                selected_label: `${opt.customer_name} ${
                                  opt.license_plate
                                    ? `(${opt.license_plate})`
                                    : ""
                                }`,
                              })
                            }
                            className="w-full px-3 py-2 text-left hover:bg-surface-subtle flex items-center justify-between text-body-sm"
                          >
                            <span className="font-medium text-ink">
                              {opt.customer_name}
                            </span>
                            <span className="font-mono text-xs text-brand tabular-nums">
                              {opt.license_plate ||
                                opt.primary_phone ||
                                `#${opt.id}`}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-ink-subtle">
                    Ngày ghi nhận
                  </label>
                  <input
                    type="date"
                    value={newTicketForm.reported_date}
                    onChange={(e) =>
                      setNewTicketForm({
                        ...newTicketForm,
                        reported_date: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-lg border border-line text-body-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink-subtle">
                    Xưởng dịch vụ
                  </label>
                  <select
                    value={newTicketForm.workshop_branch}
                    onChange={(e) =>
                      setNewTicketForm({
                        ...newTicketForm,
                        workshop_branch: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-lg border border-line bg-white text-body-sm"
                  >
                    <option value="Xưởng Ngọc Hồi">Xưởng Ngọc Hồi</option>
                    <option value="Xưởng Chương Mỹ">Xưởng Chương Mỹ</option>
                    <option value="Xưởng Mê Linh">Xưởng Mê Linh</option>
                    <option value="Bảo dưỡng lưu động / Khác">Lưu động</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-ink-subtle">Mức độ</label>
                  <select
                    value={newTicketForm.severity}
                    onChange={(e) =>
                      setNewTicketForm({
                        ...newTicketForm,
                        severity: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-lg border border-line bg-white text-body-sm"
                  >
                    <option value="CAO">Cao</option>
                    <option value="TRUNG_BINH">Trung bình</option>
                    <option value="THAP">Thấp</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-ink-subtle">
                  Mô tả sự cố khách phản ánh *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newTicketForm.issue_summary}
                  onChange={(e) =>
                    setNewTicketForm({
                      ...newTicketForm,
                      issue_summary: e.target.value,
                    })
                  }
                  placeholder="Nhập chi tiết lỗi phát sinh sau khi khách đi bảo dưỡng/sửa chữa về..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-line text-ink-muted text-body-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={
                    savingUpdate || !newTicketForm.vehicle_customer_id
                  }
                  className="px-4 py-2 rounded-lg bg-brand text-white text-body-sm font-medium hover:bg-brand-hover disabled:opacity-50"
                >
                  Tạo phiếu sự cố
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CustomerDetailDrawer
        customerId={drawerCustomerId}
        initialTab="feedback"
        onClose={() => setDrawerCustomerId(null)}
        onUpdated={fetchFeedbacks}
      />
    </div>
  );
}
