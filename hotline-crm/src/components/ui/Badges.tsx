"use client";

import React, { useState } from "react";
import { Check, Copy, ArrowUpRight } from "lucide-react";

export function CareStatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { bg: string; text: string; dot: string; label: string }
  > = {
    DANG_CHAM: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: "Đang chăm sóc",
    },
    KHONG_LAM_PHIEN: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: "Liên hệ qua Zalo",
    },
    DA_BAN_XE: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
      label: "Đã bán xe",
    },
    SAI_SO_THUE_BAO: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
      label: "Sai số / Mất liên lạc",
    },
    CHUA_DU_DIEU_KIEN: {
      bg: "bg-surface-muted",
      text: "text-ink-muted",
      dot: "bg-ink-faint",
      label: "Chưa hoàn tất",
    },
  };

  const c = config[status] || {
    bg: "bg-surface-muted",
    text: "text-ink-muted",
    dot: "bg-ink-faint",
    label: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

export function RouteBadge({ code }: { code?: string | null }) {
  if (!code) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs text-ink-subtle bg-surface-muted whitespace-nowrap">
        Chưa phân tuyến
      </span>
    );
  }

  const upper = code.toUpperCase();
  const isHanoi = upper.startsWith("T6");

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap tabular-nums border ${
        isHanoi
          ? "bg-brand-soft text-brand-hover border-brand-soft-hover"
          : "bg-surface-subtle text-ink-secondary border-line"
      }`}
    >
      {upper}
    </span>
  );
}

export function PlateBadge({ plate }: { plate?: string | null }) {
  if (!plate) {
    return <span className="text-xs text-ink-faint">Chưa cấp biển</span>;
  }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-surface-subtle text-ink border border-line font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
      {plate}
    </span>
  );
}

export function BrandBadge({ brand }: { brand?: string | null }) {
  if (!brand) return <span className="text-xs text-ink-faint">—</span>;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-surface-muted text-ink-secondary text-badge font-medium whitespace-nowrap">
      {brand}
    </span>
  );
}

export function TicketStatusBadge({
  status,
  isOverdue,
  daysOpen,
}: {
  status: string;
  isOverdue?: boolean;
  daysOpen?: number;
}) {
  const config: Record<
    string,
    { bg: string; text: string; dot: string; label: string }
  > = {
    MOI_GHI_NHAN: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
      label: "Mới tiếp nhận",
    },
    DANG_XU_LY: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: "Đang xử lý",
    },
    CHO_KIEM_TRA_LAI: {
      bg: "bg-brand-soft",
      text: "text-brand-hover",
      dot: "bg-brand",
      label: "Chờ xác nhận",
    },
    DA_GIAI_QUYET: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: "Đã hoàn tất",
    },
  };

  const c = config[status] || {
    bg: "bg-surface-muted",
    text: "text-ink-muted",
    dot: "bg-ink-faint",
    label: status,
  };

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${c.bg} ${c.text}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
        {c.label}
      </span>
      {isOverdue && (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-badge font-medium bg-red-50 text-red-700 tabular-nums whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          {daysOpen && daysOpen <= 90
            ? `Quá hạn ${daysOpen} ngày`
            : "Quá hạn xử lý"}
        </span>
      )}
    </div>
  );
}

export function PotentialTierBadge({ tier }: { tier: string }) {
  const config: Record<
    string,
    { bg: string; text: string; dot: string; label: string }
  > = {
    HIGH: {
      bg: "bg-brand-soft",
      text: "text-brand-hover",
      dot: "bg-brand",
      label: "Tiềm năng cao",
    },
    MEDIUM: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: "Tiềm năng trung bình",
    },
    GOOD: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: "Khai thác tốt",
    },
    UNCLASSIFIED: {
      bg: "bg-surface-muted",
      text: "text-ink-muted",
      dot: "bg-ink-faint",
      label: "Chưa xác định",
    },
  };

  const c = config[tier] || config.UNCLASSIFIED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

export function FeedbackQualityBadge({ category }: { category: string }) {
  const config: Record<
    string,
    { bg: string; text: string; dot: string; label: string }
  > = {
    POSITIVE: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      label: "Phản hồi tốt",
    },
    NEUTRAL: {
      bg: "bg-brand-soft",
      text: "text-brand-hover",
      dot: "bg-brand",
      label: "Ghi nhận vận hành",
    },
    ISSUE: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
      label: "Phản ánh / Lỗi",
    },
    NO_RESPONSE: {
      bg: "bg-amber-50",
      text: "text-amber-700",
      dot: "bg-amber-500",
      label: "Không nghe máy",
    },
    NOT_CONTACTED: {
      bg: "bg-surface-muted",
      text: "text-ink-subtle",
      dot: "bg-ink-faint",
      label: "Chưa gọi",
    },
  };

  const c = config[category] || config.NOT_CONTACTED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

export const TerritorySegmentBadge = ({ segment }: { segment: string }) => (
  <PotentialTierBadge tier={segment} />
);

export function PhoneActionRow({
  phone,
  compact = false,
}: {
  phone?: string | null;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!phone) {
    return <span className="text-xs text-ink-faint">Chưa cập nhật SĐT</span>;
  }

  const cleanDigits = phone.replace(/\D/g, "");

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(cleanDigits || phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="inline-flex items-center gap-1.5 tabular-nums"
      onClick={(e) => e.stopPropagation()}
    >
      <span
        className={`${
          compact ? "text-xs" : "text-body-sm"
        } text-ink-muted font-normal tabular-nums`}
      >
        {phone}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        className="p-0.5 rounded text-ink-faint hover:text-ink hover:bg-surface-muted transition-colors"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-700" />
        ) : (
          <Copy className="w-3.5 h-3.5" />
        )}
      </button>
      {cleanDigits.length >= 9 && (
        <a
          href={`https://zalo.me/${cleanDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          title={`Mở Zalo (${cleanDigits})`}
          className="inline-flex items-center gap-0.5 text-badge font-medium text-brand hover:text-brand-hover hover:underline"
        >
          Zalo
          <ArrowUpRight className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}
