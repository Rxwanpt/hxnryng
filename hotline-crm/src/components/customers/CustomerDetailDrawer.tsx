"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Plus,
  Edit3,
  Save,
  Sparkles,
  Calendar,
  Wrench,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import {
  BrandBadge,
  CareStatusBadge,
  PhoneActionRow,
  PlateBadge,
  RouteBadge,
  TicketStatusBadge,
} from "@/components/ui/Badges";

export interface CareLogItem {
  id: number;
  care_round: number;
  care_date: string;
  care_date_raw: string | null;
  next_followup_date: string | null;
  maintenance_items: string | null;
  care_content: string;
  staff_name: string;
  has_issue: boolean;
}

export interface FeedbackItem {
  id: number;
  reported_date: string;
  workshop_branch: string;
  issue_summary: string;
  severity: string;
  ticket_status: string;
  resolution_note: string | null;
}

export interface CustomerDetailRecord {
  id: number;
  year: number | null;
  contract_no: string | null;
  contract_date: string | null;
  invoice_no: string | null;
  invoice_date: string | null;
  delivery_date: string | null;
  order_status: string | null;
  sales_staff: string | null;

  customer_name: string;
  address: string | null;
  district: string | null;
  province: string | null;
  phones_raw: string | null;
  primary_phone: string | null;
  zalo_name: string | null;
  driver_phone: string | null;

  brand: string | null;
  vehicle_model: string | null;
  body_type: string | null;
  vin_chassis: string | null;
  quantity: number;
  license_plate: string | null;
  latest_km: number | null;

  route_code: string | null;
  operation_notes: string | null;
  general_notes: string | null;

  care_status: string;
  zalo_status: string | null;
  service_status: string | null;

  last_care_date: string | null;
  last_care_summary: string | null;
  next_followup_date: string | null;

  care_logs: CareLogItem[];
  post_service_feedbacks: FeedbackItem[];
}

export type DrawerTabKey = "info" | "care" | "feedback";

export default function CustomerDetailDrawer({
  customerId,
  initialTab = "info",
  autoOpenAddCare = false,
  onClose,
  onUpdated,
}: {
  customerId: number | null;
  initialTab?: DrawerTabKey;
  autoOpenAddCare?: boolean;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [customer, setCustomer] = useState<CustomerDetailRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTabKey>(initialTab);
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string | number>>({});
  const [routeHint, setRouteHint] = useState<string | null>(null);

  const [showAddCare, setShowAddCare] = useState(false);
  const [savingCare, setSavingCare] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [careForm, setCareForm] = useState({
    care_date: new Date().toISOString().slice(0, 10),
    staff_name: "CSKH Hương",
    maintenance_items: "",
    care_content: "",
    next_followup_date: "",
    latest_km: "",
    care_status: "",
    zalo_status: "",
    service_status: "",
    create_feedback_ticket: false,
    workshop_branch: "Xưởng Ngọc Hồi",
    severity: "CAO",
    issue_summary: "",
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const prepareCareDefaults = (c: CustomerDetailRecord) => {
    const rc = (c.route_code || "").toUpperCase();
    let defaultWs = "Xưởng Ngọc Hồi";
    if (rc === "T6 CM" || rc.startsWith("T1")) defaultWs = "Xưởng Chương Mỹ";
    else if (rc === "T6 ML" || rc.startsWith("T2") || rc.startsWith("T4"))
      defaultWs = "Xưởng Mê Linh";

    setCareForm((prev) => ({
      ...prev,
      care_status: c.care_status,
      zalo_status: c.zalo_status || "",
      service_status: c.service_status || "",
      latest_km: c.latest_km ? String(c.latest_km) : "",
      workshop_branch: defaultWs,
    }));
  };

  const initEditForm = (c: CustomerDetailRecord) => {
    setEditForm({
      customer_name: c.customer_name || "",
      primary_phone: c.primary_phone || "",
      phones_raw: c.phones_raw || "",
      zalo_name: c.zalo_name || "",
      driver_phone: c.driver_phone || "",
      address: c.address || "",
      district: c.district || "",
      province: c.province || "",
      year: c.year ?? "",
      contract_no: c.contract_no || "",
      contract_date: c.contract_date || "",
      invoice_no: c.invoice_no || "",
      invoice_date: c.invoice_date || "",
      delivery_date: c.delivery_date || "",
      order_status: c.order_status || "Hoàn thành",
      sales_staff: c.sales_staff || "",
      brand: c.brand || "Dothanh",
      vehicle_model: c.vehicle_model || "",
      body_type: c.body_type || "",
      vin_chassis: c.vin_chassis || "",
      quantity: c.quantity || 1,
      license_plate: c.license_plate || "",
      latest_km: c.latest_km ?? "",
      route_code: c.route_code || "",
      care_status: c.care_status || "DANG_CHAM",
      zalo_status: c.zalo_status || "",
      service_status: c.service_status || "",
      operation_notes: c.operation_notes || "",
      general_notes: c.general_notes || "",
    });
    setRouteHint(null);
  };

  const fetchDetail = async (id: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/customers/${id}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setCustomer(json.item);
        initEditForm(json.item);
        prepareCareDefaults(json.item);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (customerId !== null) {
      setActiveTab(initialTab);
      setEditing(false);
      setShowAddCare(autoOpenAddCare);
      fetchDetail(customerId);
    } else {
      setCustomer(null);
    }
  }, [customerId, initialTab, autoOpenAddCare]);

  const triggerRouteSuggest = async (
    nextProv: string,
    nextDist: string,
    nextPlate: string
  ) => {
    try {
      const qs = new URLSearchParams({
        province: nextProv,
        district: nextDist,
        plate: nextPlate,
      });
      const res = await fetch(`/api/routes/suggest?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.route_code) {
          setEditForm((prev) => ({ ...prev, route_code: data.route_code }));
          setRouteHint(data.reason || `Tự động gợi ý: ${data.route_code}`);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        const json = await res.json();
        setCustomer(json.item);
        initEditForm(json.item);
        setEditing(false);
        showToast("Đã lưu thông tin khách hàng.");
        onUpdated();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddCareLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || !careForm.care_content.trim()) return;
    setSavingCare(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}/care-logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(careForm),
      });
      if (res.ok) {
        const json = await res.json();
        setCustomer(json.customer);
        initEditForm(json.customer);
        prepareCareDefaults(json.customer);
        setShowAddCare(false);
        setCareForm((prev) => ({
          ...prev,
          maintenance_items: "",
          care_content: "",
          next_followup_date: "",
          create_feedback_ticket: false,
          issue_summary: "",
        }));
        showToast(
          json.feedbackTicket
            ? "Đã lưu nhật ký CSKH và tạo phiếu phản hồi sau BD."
            : "Đã thêm lần chăm sóc mới."
        );
        onUpdated();
      }
    } finally {
      setSavingCare(false);
    }
  };

  if (customerId === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[680px] bg-white h-full flex flex-col overflow-hidden border-l border-[#E2E8F0] shadow-xl">
        {toastMsg && (
          <div className="bg-[#ECFDF5] text-[#047857] border-b border-[#A7F3D0] px-5 py-2.5 text-[12.5px] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Clean White Drawer Header */}
        <div className="px-6 pt-5 pb-4 bg-white border-b border-[#E2E8F0] shrink-0">
          <div className="flex items-start justify-between gap-4">
            {loading || !customer ? (
              <div className="space-y-2 py-1">
                <div className="h-5 w-56 bg-[#F1F5F9] rounded animate-pulse" />
                <div className="h-4 w-40 bg-[#F8FAFC] rounded animate-pulse" />
              </div>
            ) : (
              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[18px] font-semibold tracking-tight text-[#0F172A] truncate">
                    {customer.customer_name}
                  </h2>
                  {customer.license_plate && (
                    <PlateBadge plate={customer.license_plate} />
                  )}
                  <CareStatusBadge status={customer.care_status} />
                </div>

                <div className="flex items-center gap-3 flex-wrap text-[12.5px] text-[#64748B] tabular-nums">
                  <PhoneActionRow phone={customer.primary_phone} />
                  <span>·</span>
                  <RouteBadge code={customer.route_code} />
                  {customer.latest_km !== null && (
                    <>
                      <span>·</span>
                      <span className="text-[#0F172A] font-medium">
                        {customer.latest_km.toLocaleString("vi-VN")} km
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E2E8F0]"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3 Clear Tabs + Quick Action */}
          {customer && (
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("info")}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                    activeTab === "info"
                      ? "bg-[#EEF1FA] text-[#16205E]"
                      : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Thông tin xe &amp; HĐ
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("care")}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors inline-flex items-center gap-1.5 ${
                    activeTab === "care"
                      ? "bg-[#EEF1FA] text-[#16205E]"
                      : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Lịch sử chăm sóc
                  <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-[#F1F5F9] text-[#475569] tabular-nums">
                    {customer.care_logs.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("feedback")}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors inline-flex items-center gap-1.5 ${
                    activeTab === "feedback"
                      ? "bg-[#EEF1FA] text-[#16205E]"
                      : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  Phản hồi sau BD
                  {customer.post_service_feedbacks.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-[#FEF2F2] text-[#B91C1C] tabular-nums">
                      {customer.post_service_feedbacks.length}
                    </span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("care");
                  setShowAddCare(true);
                  prepareCareDefaults(customer);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E] shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm CS
              </button>
            </div>
          )}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#F8FAFC]">
          {loading || !customer ? (
            <div className="space-y-4">
              <div className="h-40 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
              <div className="h-40 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
            </div>
          ) : (
            <>
              {/* TAB 1: THÔNG TIN XE & HỢP ĐỒNG */}
              {activeTab === "info" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#64748B] tabular-nums">
                      Mã hồ sơ #{customer.id}{" "}
                      {customer.contract_no
                        ? `· Số HĐ: ${customer.contract_no}`
                        : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(!editing);
                        if (!editing) initEditForm(customer);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#64748B]" />
                      {editing ? "Hủy chỉnh sửa" : "Chỉnh sửa thông tin"}
                    </button>
                  </div>

                  {editing ? (
                    <form
                      onSubmit={handleSaveEdit}
                      className="p-5 rounded-xl bg-white border border-[#E2E8F0] space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-[15px] font-semibold text-[#0F172A]">
                          Cập nhật Hồ sơ Khách hàng &amp; Xe
                        </h3>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E]"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingEdit ? "Đang lưu..." : "Lưu thay đổi"}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                        <div className="sm:col-span-2">
                          <label className="font-medium text-[#64748B]">
                            Tên Khách hàng
                          </label>
                          <input
                            type="text"
                            required
                            value={editForm.customer_name}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                customer_name: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13.5px] text-[#0F172A]"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Trạng thái CSKH
                          </label>
                          <select
                            value={editForm.care_status}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                care_status: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px]"
                          >
                            <option value="DANG_CHAM">Đang chăm sóc</option>
                            <option value="KHONG_LAM_PHIEN">Chỉ nhắn Zalo</option>
                            <option value="DA_BAN_XE">Đã bán xe</option>
                            <option value="SAI_SO_THUE_BAO">Sai số / Thuê bao</option>
                            <option value="CHUA_DU_DIEU_KIEN">Chưa HT / Đại lý</option>
                          </select>
                        </div>

                        <div>
                          <label className="font-medium text-[#64748B]">
                            SĐT chính
                          </label>
                          <input
                            type="text"
                            value={editForm.primary_phone}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                primary_phone: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13.5px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Tên Zalo / Tháng KB
                          </label>
                          <div className="flex gap-1.5 mt-1">
                            <input
                              type="text"
                              placeholder="Tên Zalo"
                              value={editForm.zalo_name}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  zalo_name: e.target.value,
                                })
                              }
                              className="w-2/3 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                            <input
                              type="text"
                              placeholder="TT"
                              value={editForm.zalo_status}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  zalo_status: e.target.value,
                                })
                              }
                              className="w-1/3 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            SĐT Tài xế
                          </label>
                          <input
                            type="text"
                            value={editForm.driver_phone}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                driver_phone: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13.5px] tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="font-medium text-[#64748B]">
                            Tất cả SĐT Liên lạc (nhiều số xuống dòng)
                          </label>
                          <textarea
                            rows={2}
                            value={editForm.phones_raw}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                phones_raw: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>

                        <div>
                          <label className="font-medium text-[#64748B]">
                            Tỉnh / TP
                          </label>
                          <input
                            type="text"
                            value={editForm.province}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditForm({ ...editForm, province: val });
                              triggerRouteSuggest(
                                val,
                                String(editForm.district || ""),
                                String(editForm.license_plate || "")
                              );
                            }}
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Xã / Phường
                          </label>
                          <input
                            type="text"
                            value={editForm.district}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditForm({ ...editForm, district: val });
                              triggerRouteSuggest(
                                String(editForm.province || ""),
                                val,
                                String(editForm.license_plate || "")
                              );
                            }}
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B] flex items-center justify-between">
                            <span>Mã tuyến</span>
                            <button
                              type="button"
                              onClick={() =>
                                triggerRouteSuggest(
                                  String(editForm.province || ""),
                                  String(editForm.district || ""),
                                  String(editForm.license_plate || "")
                                )
                              }
                              className="text-[11px] text-[#1E2B7B] hover:underline inline-flex items-center gap-0.5"
                            >
                              <Sparkles className="w-3 h-3" /> Tự động
                            </button>
                          </label>
                          <input
                            type="text"
                            value={editForm.route_code}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                route_code: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#C7D1F0] bg-[#EEF1FA]/40 text-[13px] font-semibold text-[#16205E]"
                          />
                          {routeHint && (
                            <p className="text-[11px] text-[#047857] mt-0.5">
                              {routeHint}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-3">
                          <label className="font-medium text-[#64748B]">
                            Địa chỉ chi tiết
                          </label>
                          <input
                            type="text"
                            value={editForm.address}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                address: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>

                        <div>
                          <label className="font-medium text-[#64748B]">
                            Biển kiểm soát
                          </label>
                          <input
                            type="text"
                            value={editForm.license_plate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditForm({ ...editForm, license_plate: val });
                              if (val.length >= 2) {
                                triggerRouteSuggest(
                                  String(editForm.province || ""),
                                  String(editForm.district || ""),
                                  val
                                );
                              }
                            }}
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Hãng xe
                          </label>
                          <select
                            value={editForm.brand}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                brand: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px]"
                          >
                            <option value="Dothanh">Dothanh</option>
                            <option value="Hyundai">Hyundai</option>
                            <option value="Daewoo">Daewoo</option>
                            <option value="SRM">SRM</option>
                            <option value="Kimlong">Kimlong</option>
                          </select>
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Loại xe &amp; Thùng
                          </label>
                          <div className="flex gap-1.5 mt-1">
                            <input
                              type="text"
                              placeholder="IZ65..."
                              value={editForm.vehicle_model}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  vehicle_model: e.target.value,
                                })
                              }
                              className="w-3/5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                            <input
                              type="text"
                              placeholder="TMB"
                              value={editForm.body_type}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  body_type: e.target.value,
                                })
                              }
                              className="w-2/5 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="font-medium text-[#64748B]">
                            Số khung (VIN)
                          </label>
                          <input
                            type="text"
                            value={editForm.vin_chassis}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                vin_chassis: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] font-mono"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Số KM mới nhất
                          </label>
                          <input
                            type="number"
                            value={editForm.latest_km}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                latest_km: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            TT Hợp đồng
                          </label>
                          <select
                            value={editForm.order_status}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                order_status: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px]"
                          >
                            <option value="Hoàn thành">Hoàn thành</option>
                            <option value="Chưa hoàn thành">
                              Chưa hoàn thành
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="font-medium text-[#64748B]">
                            Số HĐ &amp; Năm
                          </label>
                          <div className="flex gap-1.5 mt-1">
                            <input
                              type="text"
                              placeholder="Số HĐ"
                              value={editForm.contract_no}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  contract_no: e.target.value,
                                })
                              }
                              className="w-2/3 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                            <input
                              type="number"
                              placeholder="Năm"
                              value={editForm.year}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  year: e.target.value,
                                })
                              }
                              className="w-1/3 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] tabular-nums"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Ngày giao xe
                          </label>
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            value={editForm.delivery_date}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                delivery_date: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            NV Bán / TT Dịch vụ
                          </label>
                          <div className="flex gap-1.5 mt-1">
                            <input
                              type="text"
                              placeholder="NV Bán"
                              value={editForm.sales_staff}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  sales_staff: e.target.value,
                                })
                              }
                              className="w-2/3 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                            <input
                              type="text"
                              placeholder="DV"
                              value={editForm.service_status}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  service_status: e.target.value,
                                })
                              }
                              className="w-1/3 px-2 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="font-medium text-[#64748B]">
                            Tuyến chạy, Mặt hàng chở &amp; Gara hay ghé
                          </label>
                          <textarea
                            rows={2}
                            value={editForm.operation_notes}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                operation_notes: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="font-medium text-[#64748B]">
                            Ghi chú chung
                          </label>
                          <textarea
                            rows={2}
                            value={editForm.general_notes}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                general_notes: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[13px]"
                          />
                        </div>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {/* Vehicle & Contact Grid */}
                      <div className="bg-white rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                        <div className="p-4">
                          <h3 className="text-[13px] font-semibold text-[#0F172A] mb-3">
                            Thông tin Xe &amp; Vận hành
                          </h3>
                          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4 text-[13px]">
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Hãng &amp; Loại xe
                              </dt>
                              <dd className="mt-0.5 font-medium text-[#0F172A] flex items-center gap-1.5">
                                <BrandBadge brand={customer.brand} />
                                <span>{customer.vehicle_model || "—"}</span>
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Loại thùng · SL
                              </dt>
                              <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                                {customer.body_type || "—"} · {customer.quantity} xe
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Số KM gần nhất
                              </dt>
                              <dd className="mt-0.5 font-medium text-[#0F172A] tabular-nums">
                                {customer.latest_km
                                  ? `${customer.latest_km.toLocaleString(
                                      "vi-VN"
                                    )} km`
                                  : "Chưa ghi nhận"}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="text-[12px] text-[#64748B]">
                                Số khung (VIN)
                              </dt>
                              <dd className="mt-0.5 font-mono text-[12.5px] font-medium text-[#0F172A] tabular-nums">
                                {customer.vin_chassis || "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Zalo · Dịch vụ
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A] tabular-nums">
                                Zalo:{" "}
                                <strong>
                                  {customer.zalo_status || "Chưa KB"}
                                </strong>{" "}
                                · DV:{" "}
                                <strong>
                                  {customer.service_status || "Chưa ghé"}
                                </strong>
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="p-4">
                          <h3 className="text-[13px] font-semibold text-[#0F172A] mb-3">
                            Liên hệ &amp; Địa bàn
                          </h3>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 text-[13px]">
                            <div className="sm:col-span-2">
                              <dt className="text-[12px] text-[#64748B]">
                                Địa chỉ
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {[
                                  customer.address,
                                  customer.district,
                                  customer.province,
                                ]
                                  .filter(Boolean)
                                  .join(", ") || "Chưa cập nhật"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Danh bạ SĐT lưu trữ
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A] whitespace-pre-wrap tabular-nums">
                                {customer.phones_raw ||
                                  customer.primary_phone ||
                                  "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Tên Zalo / SĐT Tài xế
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A] tabular-nums">
                                {customer.zalo_name || "—"}{" "}
                                {customer.driver_phone
                                  ? `· TX: ${customer.driver_phone}`
                                  : ""}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="p-4">
                          <h3 className="text-[13px] font-semibold text-[#0F172A] mb-3">
                            Hợp đồng &amp; Hóa đơn
                          </h3>
                          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4 text-[13px] tabular-nums">
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Năm · Số HĐ
                              </dt>
                              <dd className="mt-0.5 font-medium text-[#0F172A]">
                                {customer.year || "—"} ·{" "}
                                {customer.contract_no || "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Ngày HĐ · Giao xe
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {customer.contract_date || "—"} ·{" "}
                                {customer.delivery_date || "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Hóa đơn
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {customer.invoice_no || "—"}{" "}
                                {customer.invoice_date
                                  ? `(${customer.invoice_date})`
                                  : ""}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Nhân viên bán
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {customer.sales_staff || "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[12px] text-[#64748B]">
                                Trạng thái HĐ
                              </dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {customer.order_status || "Chưa cập nhật"}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      {/* Operation & Route Notes */}
                      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5 text-[13px]">
                        <div className="flex items-center justify-between">
                          <h3 className="text-[13px] font-semibold text-[#0F172A]">
                            Tuyến chạy, Mặt hàng chở &amp; Ghi chú
                          </h3>
                          {customer.next_followup_date && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#FFFBEB] text-[#B45309] tabular-nums">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                              Hẹn gọi:{" "}
                              {new Date(
                                customer.next_followup_date
                              ).toLocaleDateString("vi-VN")}
                            </span>
                          )}
                        </div>
                        <p className="text-[#334155] whitespace-pre-wrap">
                          <span className="text-[#64748B]">Vận hành: </span>
                          {customer.operation_notes || "Chưa có ghi chú tuyến chạy / mặt hàng chở."}
                        </p>
                        {customer.general_notes && (
                          <p className="text-[#334155] whitespace-pre-wrap">
                            <span className="text-[#64748B]">Ghi chú chung: </span>
                            {customer.general_notes}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: LỊCH SỬ CHĂM SÓC */}
              {activeTab === "care" && (
                <div className="space-y-4">
                  {showAddCare ? (
                    <form
                      onSubmit={handleAddCareLog}
                      className="p-5 rounded-xl bg-white border border-[#E2E8F0] space-y-4"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                        <h3 className="text-[15px] font-semibold text-[#0F172A]">
                          Thêm lần chăm sóc thứ {customer.care_logs.length + 1}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowAddCare(false)}
                          className="text-[12px] text-[#64748B] hover:text-[#0F172A]"
                        >
                          Đóng
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Ngày liên hệ
                          </label>
                          <input
                            type="date"
                            value={careForm.care_date}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                care_date: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            NVCS thực hiện
                          </label>
                          <input
                            type="text"
                            value={careForm.staff_name}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                staff_name: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0]"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Ngày hẹn gọi lại
                          </label>
                          <input
                            type="date"
                            value={careForm.next_followup_date}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                next_followup_date: e.target.value,
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                        <div>
                          <label className="font-medium text-[#64748B]">
                            Hạng mục bảo dưỡng / sửa chữa
                          </label>
                          <input
                            type="text"
                            value={careForm.maintenance_items}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                maintenance_items: e.target.value,
                              })
                            }
                            placeholder="VD: Thay dầu, lọc nhớt, kiểm tra phanh..."
                            className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0]"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="font-medium text-[#64748B]">
                              Số KM mới
                            </label>
                            <input
                              type="number"
                              value={careForm.latest_km}
                              onChange={(e) =>
                                setCareForm({
                                  ...careForm,
                                  latest_km: e.target.value,
                                })
                              }
                              className="mt-1 w-full px-2 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="font-medium text-[#64748B]">
                              Zalo
                            </label>
                            <input
                              type="text"
                              value={careForm.zalo_status}
                              onChange={(e) =>
                                setCareForm({
                                  ...careForm,
                                  zalo_status: e.target.value,
                                })
                              }
                              placeholder="12"
                              className="mt-1 w-full px-2 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0]"
                            />
                          </div>
                          <div>
                            <label className="font-medium text-[#64748B]">
                              Dịch vụ
                            </label>
                            <input
                              type="text"
                              value={careForm.service_status}
                              onChange={(e) =>
                                setCareForm({
                                  ...careForm,
                                  service_status: e.target.value,
                                })
                              }
                              placeholder="X"
                              className="mt-1 w-full px-2 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0]"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] font-medium text-[#64748B] mb-1">
                          Nội dung chăm sóc (NDCS) *
                        </label>
                        <textarea
                          required
                          rows={3}
                          value={careForm.care_content}
                          onChange={(e) =>
                            setCareForm({
                              ...careForm,
                              care_content: e.target.value,
                            })
                          }
                          placeholder="Ghi nhận phản hồi của khách, tình trạng vận hành, lịch hẹn vào xưởng..."
                          className="w-full px-3 py-2 text-[13.5px] rounded-lg border border-[#E2E8F0]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <div>
                          <label className="block text-[12px] font-medium text-[#64748B] mb-1">
                            Trạng thái CSKH
                          </label>
                          <select
                            value={careForm.care_status}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                care_status: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#E2E8F0] bg-white"
                          >
                            <option value="DANG_CHAM">Đang chăm sóc</option>
                            <option value="KHONG_LAM_PHIEN">Chỉ nhắn Zalo</option>
                            <option value="DA_BAN_XE">Đã bán xe</option>
                            <option value="SAI_SO_THUE_BAO">Sai số / Thuê bao</option>
                            <option value="CHUA_DU_DIEU_KIEN">Chưa HT / Đại lý</option>
                          </select>
                        </div>

                        <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={careForm.create_feedback_ticket}
                            onChange={(e) =>
                              setCareForm({
                                ...careForm,
                                create_feedback_ticket: e.target.checked,
                              })
                            }
                            className="w-4 h-4 rounded accent-[#1E2B7B]"
                          />
                          <span className="text-[12.5px] font-medium text-[#0F172A]">
                            Tạo phiếu phản hồi sự cố sau BD
                          </span>
                        </label>
                      </div>

                      {careForm.create_feedback_ticket && (
                        <div className="p-3.5 rounded-lg bg-[#FEF2F2]/60 border border-[#FECACA] space-y-3 text-[12px]">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="font-medium text-[#991B1B]">
                                Xưởng thực hiện
                              </label>
                              <select
                                value={careForm.workshop_branch}
                                onChange={(e) =>
                                  setCareForm({
                                    ...careForm,
                                    workshop_branch: e.target.value,
                                  })
                                }
                                className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#FECACA] bg-white"
                              >
                                <option value="Xưởng Ngọc Hồi">
                                  Xưởng Ngọc Hồi
                                </option>
                                <option value="Xưởng Chương Mỹ">
                                  Xưởng Chương Mỹ
                                </option>
                                <option value="Xưởng Mê Linh">
                                  Xưởng Mê Linh
                                </option>
                                <option value="Bảo dưỡng lưu động / Khác">
                                  Lưu động / Khác
                                </option>
                              </select>
                            </div>
                            <div>
                              <label className="font-medium text-[#991B1B]">
                                Mức độ ưu tiên
                              </label>
                              <select
                                value={careForm.severity}
                                onChange={(e) =>
                                  setCareForm({
                                    ...careForm,
                                    severity: e.target.value,
                                  })
                                }
                                className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#FECACA] bg-white"
                              >
                                <option value="CAO">Cao</option>
                                <option value="TRUNG_BINH">Trung bình</option>
                                <option value="THAP">Thấp</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="font-medium text-[#991B1B]">
                              Tóm tắt sự cố gửi Xưởng (tùy chọn)
                            </label>
                            <input
                              type="text"
                              value={careForm.issue_summary}
                              onChange={(e) =>
                                setCareForm({
                                  ...careForm,
                                  issue_summary: e.target.value,
                                })
                              }
                              placeholder="Để trống sẽ dùng nội dung NDCS"
                              className="mt-1 w-full px-2.5 py-1.5 text-[13px] rounded-lg border border-[#FECACA] bg-white"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddCare(false)}
                          className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-white border border-[#E2E8F0] text-[#475569]"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={savingCare}
                          className="px-4 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E] disabled:opacity-50"
                        >
                          {savingCare ? "Đang lưu..." : "Lưu nhật ký CSKH"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] text-[#64748B]">
                        Sắp xếp từ lần chăm sóc mới nhất
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddCare(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#1E2B7B]" />
                        Thêm lần chăm sóc mới
                      </button>
                    </div>
                  )}

                  {customer.care_logs.length === 0 ? (
                    <div className="p-10 rounded-xl bg-white border border-[#E2E8F0] text-center space-y-2">
                      <p className="text-[13.5px] font-medium text-[#0F172A]">
                        Chưa có lịch sử chăm sóc
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        Bấm &ldquo;Thêm lần chăm sóc mới&rdquo; để ghi nhận cuộc gọi
                        đầu tiên.
                      </p>
                    </div>
                  ) : (
                    <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#E2E8F0]">
                      {customer.care_logs.map((log) => (
                        <div key={log.id} className="relative">
                          <span
                            className={`absolute -left-[17px] top-3 w-2.5 h-2.5 rounded-full ring-4 ring-[#F8FAFC] ${
                              log.has_issue ? "bg-[#EF4444]" : "bg-[#1E2B7B]"
                            }`}
                          />
                          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 text-[12px] tabular-nums">
                                <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#0F172A] font-medium">
                                  Lần {log.care_round}
                                </span>
                                <span className="text-[#475569] inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                                  {log.care_date_raw ||
                                    new Date(log.care_date).toLocaleDateString(
                                      "vi-VN"
                                    )}
                                </span>
                                <span className="text-[#64748B]">
                                  · {log.staff_name}
                                </span>
                              </div>

                              {log.has_issue && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11.5px] font-medium bg-[#FEF2F2] text-[#B91C1C]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
                                  Phát sinh sự cố sau BD
                                </span>
                              )}
                            </div>

                            {log.maintenance_items && (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[12px] text-[#334155]">
                                <Wrench className="w-3.5 h-3.5 text-[#64748B]" />
                                {log.maintenance_items}
                              </div>
                            )}

                            <p className="text-[13.5px] text-[#0F172A] whitespace-pre-wrap leading-relaxed">
                              {log.care_content}
                            </p>

                            {log.next_followup_date && (
                              <div className="text-[12px] text-[#B45309] font-medium tabular-nums">
                                Hẹn gọi lại:{" "}
                                {new Date(
                                  log.next_followup_date
                                ).toLocaleDateString("vi-VN")}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PHẢN HỒI SAU BẢO DƯỠNG */}
              {activeTab === "feedback" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] text-[#64748B]">
                      Các phản hồi kỹ thuật phát sinh sau khi xe rời xưởng
                    </span>
                    <Link
                      href="/feedbacks"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1E2B7B] hover:underline"
                    >
                      Mở bảng quản lý Ticket
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {customer.post_service_feedbacks.length === 0 ? (
                    <div className="p-10 rounded-xl bg-white border border-[#E2E8F0] text-center space-y-1.5">
                      <p className="text-[13.5px] font-medium text-[#0F172A]">
                        Không có phản hồi sự cố sau bảo dưỡng
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        Nếu khách phàn nàn chất lượng sửa chữa, bạn có thể tạo
                        phiếu ngay khi thêm nhật ký chăm sóc.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {customer.post_service_feedbacks.map((fb) => (
                        <div
                          key={fb.id}
                          className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="text-[13px] font-semibold text-[#0F172A] tabular-nums">
                              Phiếu #{fb.id} · {fb.workshop_branch}
                            </div>
                            <TicketStatusBadge status={fb.ticket_status} />
                          </div>
                          <p className="text-[13.5px] text-[#0F172A] whitespace-pre-wrap">
                            {fb.issue_summary}
                          </p>
                          <div className="text-[12px] text-[#64748B] tabular-nums">
                            Ngày ghi nhận:{" "}
                            {new Date(fb.reported_date).toLocaleDateString(
                              "vi-VN"
                            )}
                          </div>
                          {fb.resolution_note && (
                            <div className="p-3 rounded-lg bg-[#ECFDF5] text-[#047857] text-[12.5px]">
                              <strong>Kết quả khắc phục:</strong>{" "}
                              {fb.resolution_note}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
