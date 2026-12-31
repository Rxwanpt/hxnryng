"use client";

import React, { useState } from "react";
import { Check, Copy, ArrowUpRight } from "lucide-react";

export function CareStatusBadge({ status }: { status: string }) {
  const config: Record<
    string,
    { bg: string; text: string; dot: string; label: string }
  > = {
    DANG_CHAM: {
      bg: "bg-[#ECFDF5]",
      text: "text-[#047857]",
      dot: "bg-[#10B981]",
      label: "Đang chăm sóc",
    },
    KHONG_LAM_PHIEN: {
      bg: "bg-[#FFFBEB]",
      text: "text-[#B45309]",
      dot: "bg-[#F59E0B]",
      label: "Liên hệ qua Zalo",
    },
    DA_BAN_XE: {
      bg: "bg-[#FEF2F2]",
      text: "text-[#B91C1C]",
      dot: "bg-[#EF4444]",
      label: "Đã bán xe",
    },
    SAI_SO_THUE_BAO: {
      bg: "bg-[#FEF2F2]",
      text: "text-[#B91C1C]",
      dot: "bg-[#EF4444]",
      label: "Sai số / Mất liên lạc",
    },
    CHUA_DU_DIEU_KIEN: {
      bg: "bg-[#F1F5F9]",
      text: "text-[#475569]",
      dot: "bg-[#94A3B8]",
      label: "Chưa hoàn tất",
    },
  };

  const c = config[status] || {
    bg: "bg-[#F1F5F9]",
    text: "text-[#475569]",
    dot: "bg-[#94A3B8]",
    label: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

export function RouteBadge({ code }: { code?: string | null }) {
  if (!code) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[12px] text-[#64748B] bg-[#F1F5F9] whitespace-nowrap">
        Chưa phân tuyến
      </span>
    );
  }

  const upper = code.toUpperCase();
  const isHanoi = upper.startsWith("T6");

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[12px] font-medium whitespace-nowrap tabular-nums border ${
        isHanoi
          ? "bg-[#EEF1FA] text-[#16205E] border-[#E2E8F8]"
          : "bg-[#F8FAFC] text-[#334155] border-[#E2E8F0]"
      }`}
    >
      {upper}
    </span>
  );
}

export function PlateBadge({ plate }: { plate?: string | null }) {
  if (!plate) {
    return <span className="text-[12px] text-[#94A3B8]">Chưa cấp biển</span>;
  }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0] font-mono text-[12px] font-semibold tabular-nums whitespace-nowrap">
      {plate}
    </span>
  );
}

export function BrandBadge({ brand }: { brand?: string | null }) {
  if (!brand) return <span className="text-[12px] text-[#94A3B8]">—</span>;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#334155] text-[11.5px] font-medium whitespace-nowrap">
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
      bg: "bg-[#FEF2F2]",
      text: "text-[#B91C1C]",
      dot: "bg-[#EF4444]",
      label: "Mới tiếp nhận",
    },
    DANG_XU_LY: {
      bg: "bg-[#FFFBEB]",
      text: "text-[#B45309]",
      dot: "bg-[#F59E0B]",
      label: "Đang xử lý",
    },
    CHO_KIEM_TRA_LAI: {
      bg: "bg-[#EEF1FA]",
      text: "text-[#16205E]",
      dot: "bg-[#1E2B7B]",
      label: "Chờ xác nhận",
    },
    DA_GIAI_QUYET: {
      bg: "bg-[#ECFDF5]",
      text: "text-[#047857]",
      dot: "bg-[#10B981]",
      label: "Đã hoàn tất",
    },
  };

  const c = config[status] || {
    bg: "bg-[#F1F5F9]",
    text: "text-[#475569]",
    dot: "bg-[#94A3B8]",
    label: status,
  };

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium whitespace-nowrap ${c.bg} ${c.text}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
        {c.label}
      </span>
      {isOverdue && (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11.5px] font-medium bg-[#FEF2F2] text-[#B91C1C] tabular-nums whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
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
      bg: "bg-[#EEF1FA]",
      text: "text-[#16205E]",
      dot: "bg-[#1E2B7B]",
      label: "Tiềm năng cao",
    },
    MEDIUM: {
      bg: "bg-[#FFFBEB]",
      text: "text-[#B45309]",
      dot: "bg-[#F59E0B]",
      label: "Tiềm năng trung bình",
    },
    GOOD: {
      bg: "bg-[#ECFDF5]",
      text: "text-[#047857]",
      dot: "bg-[#10B981]",
      label: "Khai thác tốt",
    },
    UNCLASSIFIED: {
      bg: "bg-[#F1F5F9]",
      text: "text-[#475569]",
      dot: "bg-[#94A3B8]",
      label: "Chưa xác định",
    },
  };

  const c = config[tier] || config.UNCLASSIFIED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium whitespace-nowrap ${c.bg} ${c.text}`}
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
      bg: "bg-[#ECFDF5]",
      text: "text-[#047857]",
      dot: "bg-[#10B981]",
      label: "Phản hồi tốt",
    },
    NEUTRAL: {
      bg: "bg-[#EEF1FA]",
      text: "text-[#16205E]",
      dot: "bg-[#1E2B7B]",
      label: "Ghi nhận vận hành",
    },
    ISSUE: {
      bg: "bg-[#FEF2F2]",
      text: "text-[#B91C1C]",
      dot: "bg-[#EF4444]",
      label: "Phản ánh / Lỗi",
    },
    NO_RESPONSE: {
      bg: "bg-[#FFFBEB]",
      text: "text-[#B45309]",
      dot: "bg-[#F59E0B]",
      label: "Không nghe máy",
    },
    NOT_CONTACTED: {
      bg: "bg-[#F1F5F9]",
      text: "text-[#64748B]",
      dot: "bg-[#94A3B8]",
      label: "Chưa gọi",
    },
  };

  const c = config[category] || config.NOT_CONTACTED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium whitespace-nowrap ${c.bg} ${c.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {c.label}
    </span>
  );
}

// Keep backward-compatible alias if referenced elsewhere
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
    return <span className="text-[12px] text-[#94A3B8]">Chưa cập nhật SĐT</span>;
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
          compact ? "text-[12px]" : "text-[13px]"
        } text-[#475569] font-normal tabular-nums`}
      >
        {phone}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        title="Sao chép số điện thoại"
        className="p-0.5 rounded text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-[#047857]" />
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
          className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[#1E2B7B] hover:text-[#16205E] hover:underline"
        >
          Zalo
          <ArrowUpRight className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}
