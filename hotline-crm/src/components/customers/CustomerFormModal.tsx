"use client";

import React, { useState } from "react";
import { X, Sparkles } from "lucide-react";

export default function CustomerFormModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (newId: number) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routeHint, setRouteHint] = useState<string | null>(null);

  const [form, setForm] = useState({
    year: new Date().getFullYear(),
    contract_no: "",
    contract_date: "",
    customer_name: "",
    primary_phone: "",
    phones_raw: "",
    zalo_name: "",
    driver_phone: "",
    province: "",
    district: "",
    address: "",
    brand: "Dothanh",
    vehicle_model: "",
    body_type: "TMB",
    vin_chassis: "",
    license_plate: "",
    quantity: 1,
    latest_km: "",
    order_status: "Hoàn thành",
    sales_staff: "",
    route_code: "",
    care_status: "DANG_CHAM",
    operation_notes: "",
    general_notes: "",
  });

  if (!open) return null;

  const autoSuggestRoute = async (
    nextProv: string,
    nextDist: string,
    nextPlate: string
  ) => {
    if (!nextProv && !nextDist && !nextPlate) return;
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
          setForm((prev) => ({ ...prev, route_code: data.route_code }));
          setRouteHint(data.reason);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể tạo mới hồ sơ");
      } else {
        onCreated(json.item.id);
        onClose();
      }
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden border border-[#E2E8F0]">
        <div className="px-6 py-4 bg-white border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#0F172A]">
            Thêm hồ sơ Khách hàng &amp; Xe mới
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F8FAFC] text-[#64748B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-4 text-[12px]"
        >
          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] text-[#B91C1C] font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="font-medium text-[#64748B]">
                Tên Khách hàng / Doanh nghiệp *
              </label>
              <input
                required
                type="text"
                value={form.customer_name}
                onChange={(e) =>
                  setForm({ ...form, customer_name: e.target.value })
                }
                placeholder="VD: Nguyễn Văn An / Công ty Vận tải..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
              />
            </div>
            <div>
              <label className="font-medium text-[#64748B]">
                SĐT Liên hệ chính
              </label>
              <input
                type="text"
                value={form.primary_phone}
                onChange={(e) =>
                  setForm({ ...form, primary_phone: e.target.value })
                }
                placeholder="098..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] tabular-nums"
              />
            </div>

            <div>
              <label className="font-medium text-[#64748B]">
                Tỉnh / Thành phố
              </label>
              <input
                type="text"
                value={form.province}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, province: val });
                  autoSuggestRoute(val, form.district, form.license_plate);
                }}
                placeholder="Hà Nội, Sơn La..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
              />
            </div>
            <div>
              <label className="font-medium text-[#64748B]">Xã / Phường</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, district: val });
                  autoSuggestRoute(form.province, val, form.license_plate);
                }}
                placeholder="Phù Đổng, Hạ Bằng..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
              />
            </div>
            <div>
              <label className="font-medium text-[#64748B] flex items-center justify-between">
                <span>Mã Tuyến</span>
                <span className="text-[11px] text-[#1E2B7B] inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3" /> Tự động
                </span>
              </label>
              <input
                type="text"
                value={form.route_code}
                onChange={(e) =>
                  setForm({ ...form, route_code: e.target.value })
                }
                placeholder="T6 CM, T6 ML..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#C7D1F0] bg-[#EEF1FA]/40 font-semibold text-[#16205E] text-[13.5px]"
              />
              {routeHint && (
                <p className="text-[11px] text-[#047857] mt-0.5">{routeHint}</p>
              )}
            </div>

            <div className="sm:col-span-3">
              <label className="font-medium text-[#64748B]">
                Địa chỉ chi tiết
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Số nhà, thôn/xóm, xã/phường..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
              />
            </div>

            <div>
              <label className="font-medium text-[#64748B]">
                Biển kiểm soát
              </label>
              <input
                type="text"
                value={form.license_plate}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, license_plate: val });
                  if (val.length >= 2) {
                    autoSuggestRoute(form.province, form.district, val);
                  }
                }}
                placeholder="29H-123.45"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="font-medium text-[#64748B]">Hãng xe</label>
              <select
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] bg-white"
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
                  value={form.vehicle_model}
                  onChange={(e) =>
                    setForm({ ...form, vehicle_model: e.target.value })
                  }
                  placeholder="IZ65"
                  className="w-3/5 px-2.5 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
                />
                <input
                  type="text"
                  value={form.body_type}
                  onChange={(e) =>
                    setForm({ ...form, body_type: e.target.value })
                  }
                  placeholder="TMB"
                  className="w-2/5 px-2.5 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
                />
              </div>
            </div>

            <div>
              <label className="font-medium text-[#64748B]">Số khung</label>
              <input
                type="text"
                value={form.vin_chassis}
                onChange={(e) =>
                  setForm({ ...form, vin_chassis: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] font-mono"
              />
            </div>
            <div>
              <label className="font-medium text-[#64748B]">
                Số HĐ &amp; Năm
              </label>
              <div className="flex gap-1.5 mt-1">
                <input
                  type="text"
                  value={form.contract_no}
                  onChange={(e) =>
                    setForm({ ...form, contract_no: e.target.value })
                  }
                  placeholder="123/HĐKT"
                  className="w-2/3 px-2.5 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
                />
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) =>
                    setForm({ ...form, year: Number(e.target.value) })
                  }
                  className="w-1/3 px-2 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-[#64748B]">
                Số KM hiện tại
              </label>
              <input
                type="number"
                value={form.latest_km}
                onChange={(e) =>
                  setForm({ ...form, latest_km: e.target.value })
                }
                placeholder="15000"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px] tabular-nums"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="font-medium text-[#64748B]">
                Tuyến chạy, Mặt hàng chở &amp; Gara khách hay ghé
              </label>
              <input
                type="text"
                value={form.operation_notes}
                onChange={(e) =>
                  setForm({ ...form, operation_notes: e.target.value })
                }
                placeholder="VD: Chở nông sản tuyến Sơn La - Hà Nội, hay bảo dưỡng tại Chương Mỹ..."
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-[13.5px]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[13px] font-medium border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#1E2B7B] text-white hover:bg-[#16205E] disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu hồ sơ khách hàng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
