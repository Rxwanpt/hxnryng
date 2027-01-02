"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Edit3,
  Save,
  X,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { RouteBadge } from "@/components/ui/Badges";

interface RouteConfigItem {
  id: number;
  route_group: number;
  route_code: string;
  province_name: string;
  plate_prefix: string | null;
  workshop_point: string | null;
  districts: string[];
  notes: string | null;
  totalCustomers: number;
  activeCustomers: number;
}

export default function RoutesDirectoryPage() {
  const [routes, setRoutes] = useState<RouteConfigItem[]>([]);
  const [unassignedTotal, setUnassignedTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [editingRoute, setEditingRoute] = useState<RouteConfigItem | null>(
    null
  );
  const [editForm, setEditForm] = useState({
    province_name: "",
    plate_prefix: "",
    workshop_point: "",
    districts_text: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [testInput, setTestInput] = useState({
    province: "Hà Nội",
    district: "Chương Mỹ",
    plate: "",
  });
  const [testResult, setTestResult] = useState<{
    route_code: string | null;
    reason: string | null;
    workshop_point: string | null;
  } | null>(null);

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/routes", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setRoutes(json.items || []);
        setUnassignedTotal(json.unassignedTotal || 0);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const qs = new URLSearchParams({
        province: testInput.province,
        district: testInput.district,
        plate: testInput.plate,
      });
      const res = await fetch(`/api/routes/suggest?${qs.toString()}`);
      if (res.ok) {
        setTestResult(await res.json());
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [testInput]);

  const startEdit = (item: RouteConfigItem) => {
    setEditingRoute(item);
    setEditForm({
      province_name: item.province_name,
      plate_prefix: item.plate_prefix || "",
      workshop_point: item.workshop_point || "",
      districts_text: item.districts.join(", "),
      notes: item.notes || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoute) return;
    setSaving(true);
    try {
      const districts = editForm.districts_text
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/routes/${editingRoute.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          province_name: editForm.province_name,
          plate_prefix: editForm.plate_prefix,
          workshop_point: editForm.workshop_point,
          districts,
          notes: editForm.notes,
        }),
      });
      if (res.ok) {
        setEditingRoute(null);
        setToast(`Đã lưu cấu hình tuyến ${editingRoute.route_code}.`);
        setTimeout(() => setToast(null), 3000);
        fetchRoutes();
      }
    } finally {
      setSaving(false);
    }
  };

  const hanoiWorkshops = routes.filter((r) => r.route_group === 6);
  const groupNumbers = [1, 2, 3, 4, 5, 7];

  return (
    <div className="p-6 max-w-content-wide mx-auto space-y-5">
      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-body-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <h1 className="text-title font-semibold tracking-tight text-ink">
        Danh mục Tuyến
      </h1>

      <div className="bg-white rounded-xl border border-line p-5 space-y-3">
        <div className="flex items-center gap-1.5 text-body font-semibold text-ink">
          <Sparkles className="w-4 h-4 text-brand" />
          Tra cứu tuyến nhanh
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="text-xs font-medium text-ink-subtle">
              Tỉnh / Thành phố
            </label>
            <input
              type="text"
              value={testInput.province}
              onChange={(e) =>
                setTestInput({ ...testInput, province: e.target.value })
              }
              placeholder="Hà Nội, Phú Thọ..."
              className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-medium text-ink-subtle">
              Xã / Phường
            </label>
            <input
              type="text"
              value={testInput.district}
              onChange={(e) =>
                setTestInput({ ...testInput, district: e.target.value })
              }
              placeholder="Thường Tín, Chương Mỹ, Đông Anh..."
              className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-ink-subtle">
              Biển kiểm soát
            </label>
            <input
              type="text"
              value={testInput.plate}
              onChange={(e) =>
                setTestInput({ ...testInput, plate: e.target.value })
              }
              placeholder="19B-136.51"
              className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body font-mono tabular-nums"
            />
          </div>
          <div className="md:col-span-4 px-3.5 py-2.5 rounded-lg bg-surface-subtle border border-line flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink-subtle">Kết quả:</span>
                {testResult?.route_code ? (
                  <RouteBadge code={testResult.route_code} />
                ) : (
                  <span className="text-caption text-ink-faint">
                    Chưa đủ dữ liệu
                  </span>
                )}
              </div>
              {testResult?.reason && (
                <div className="text-badge text-ink-muted truncate mt-0.5">
                  {testResult.reason}
                </div>
              )}
            </div>
            {testResult?.route_code && (
              <Link
                href={`/customers?tab=active&route_code=${encodeURIComponent(
                  testResult.route_code
                )}`}
                className="px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-xs font-medium text-white shrink-0"
              >
                Lọc KH
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-subhead font-semibold text-ink">
          Hà Nội — 3 Xưởng dịch vụ
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {loading
            ? [1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-52 bg-white rounded-xl border border-line animate-pulse"
                />
              ))
            : hanoiWorkshops.map((ws) => (
                <div
                  key={ws.id}
                  className="bg-white rounded-xl border border-line p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <RouteBadge code={ws.route_code} />
                          <span className="text-subhead font-semibold text-ink">
                            {ws.workshop_point || ws.province_name}
                          </span>
                        </div>
                        <p className="text-xs text-ink-subtle mt-1">
                          {ws.province_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(ws)}
                        className="p-1.5 rounded-lg border border-line text-ink-subtle hover:text-ink hover:bg-surface-subtle"
                        title="Chỉnh sửa khu vực"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <div className="text-badge font-medium text-ink-subtle mb-2 tabular-nums">
                        Khu vực phụ trách ({ws.districts.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ws.districts.map((d) => (
                          <Link
                            key={d}
                            href={`/customers?tab=active&route_code=${encodeURIComponent(
                              ws.route_code
                            )}&district=${encodeURIComponent(d)}`}
                            className="px-2 py-0.5 rounded-md bg-surface-subtle border border-line hover:border-brand hover:text-brand text-ink-secondary text-xs transition-colors"
                          >
                            {d}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between text-caption tabular-nums">
                    <div className="text-ink-subtle">
                      Đang chăm:{" "}
                      <strong className="text-ink font-semibold">
                        {ws.activeCustomers.toLocaleString("vi-VN")}
                      </strong>{" "}
                      / {ws.totalCustomers.toLocaleString("vi-VN")} xe
                    </div>
                    <Link
                      href={`/customers?tab=active&route_code=${encodeURIComponent(
                        ws.route_code
                      )}`}
                      className="inline-flex items-center gap-0.5 font-medium text-brand hover:underline"
                    >
                      Danh sách KH <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {groupNumbers.map((grp) => {
          const grpRoutes = routes.filter((r) => r.route_group === grp);
          const grpActiveSum = grpRoutes.reduce(
            (s, r) => s + r.activeCustomers,
            0
          );
          const grpTotalSum = grpRoutes.reduce(
            (s, r) => s + r.totalCustomers,
            0
          );

          return (
            <div
              key={grp}
              className="bg-white rounded-xl border border-line overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                <div className="text-subhead font-semibold text-ink tabular-nums">
                  Tuyến {grp}{" "}
                  <span className="text-xs font-normal text-ink-subtle ml-1.5">
                    {grpActiveSum.toLocaleString("vi-VN")} đang chăm /{" "}
                    {grpTotalSum.toLocaleString("vi-VN")} tổng xe
                  </span>
                </div>
                <Link
                  href={`/customers?tab=active&route_code=${
                    grp === 7 ? "T7_ALL" : `T${grp}`
                  }`}
                  className="text-caption font-medium text-brand hover:underline"
                >
                  Lọc Tuyến {grp} →
                </Link>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-line text-xs font-medium text-ink-subtle">
                    <th className="py-2 px-4">Mã tuyến</th>
                    <th className="py-2 px-3">Tỉnh / Khu vực</th>
                    <th className="py-2 px-3">Đầu biển số</th>
                    <th className="py-2 px-3 text-right">Đang chăm / Tổng</th>
                    <th className="py-2 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-body">
                  {grpRoutes.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-surface-subtle transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <RouteBadge code={r.route_code} />
                      </td>
                      <td className="py-2.5 px-3 font-medium text-ink">
                        {r.province_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-caption text-ink-subtle tabular-nums">
                        {r.plate_prefix || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-body-sm">
                        <span className="font-medium text-ink">
                          {r.activeCustomers.toLocaleString("vi-VN")}
                        </span>{" "}
                        <span className="text-ink-faint">
                          / {r.totalCustomers.toLocaleString("vi-VN")}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3 text-caption">
                        <button
                          type="button"
                          onClick={() => startEdit(r)}
                          className="text-ink-subtle hover:text-ink"
                        >
                          Sửa
                        </button>
                        <Link
                          href={`/customers?tab=active&route_code=${encodeURIComponent(
                            r.route_code
                          )}`}
                          className="font-medium text-brand hover:underline"
                        >
                          Xem KH
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      {unassignedTotal > 0 && (
        <div className="p-4 rounded-xl bg-white border border-line flex items-center justify-between text-body-sm tabular-nums">
          <span className="text-ink-muted">
            Có{" "}
            <strong className="text-ink font-semibold">
              {unassignedTotal.toLocaleString("vi-VN")}
            </strong>{" "}
            hồ sơ chưa gán mã tuyến do thiếu Tỉnh/TP hoặc Biển kiểm soát.
          </span>
          <Link
            href="/customers?tab=all&route_code=CHUA_PHAN_TUYEN"
            className="font-medium text-brand hover:underline"
          >
            Rà soát hồ sơ chưa gán tuyến →
          </Link>
        </div>
      )}

      {editingRoute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl overflow-hidden border border-line">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-subhead font-semibold text-ink">
                Chỉnh sửa Quy ước Tuyến {editingRoute.route_code}
              </h3>
              <button
                onClick={() => setEditingRoute(null)}
                className="p-1 rounded-lg text-ink-subtle hover:bg-surface-subtle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="p-5 space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-ink-subtle">
                    Tên Tỉnh / Khu vực
                  </label>
                  <input
                    required
                    type="text"
                    value={editForm.province_name}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        province_name: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink-subtle">
                    Đầu Biển số (cách nhau dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={editForm.plate_prefix}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        plate_prefix: e.target.value,
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body font-mono tabular-nums"
                  />
                </div>
              </div>

              {editingRoute.route_group === 6 && (
                <>
                  <div>
                    <label className="font-medium text-ink-subtle">
                      Tên Điểm Xưởng phụ trách
                    </label>
                    <input
                      type="text"
                      value={editForm.workshop_point}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          workshop_point: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-ink-subtle">
                      Danh sách khu vực (cách nhau bởi dấu phẩy)
                    </label>
                    <textarea
                      rows={4}
                      value={editForm.districts_text}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          districts_text: e.target.value,
                        })
                      }
                      className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="font-medium text-ink-subtle">
                  Ghi chú tuyến
                </label>
                <input
                  type="text"
                  value={editForm.notes}
                  onChange={(e) =>
                    setEditForm({ ...editForm, notes: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-line text-body"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRoute(null)}
                  className="px-4 py-2 rounded-lg border border-line text-ink-muted text-body-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand text-white text-body-sm font-medium hover:bg-brand-hover"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Đang lưu..." : "Lưu cấu hình"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
