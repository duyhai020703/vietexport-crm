"use client";

import React from "react";
import { Edit2, ShoppingBag, Trash2, AlertTriangle, Clock } from "lucide-react";
import type { CustomerDTO } from "@/types/crm";
import {
  getChannelLabel,
  getExistingStatusMeta,
  getOrderStatusMeta,
  getSourceLabel,
  getStageMeta,
  isOverdueSevenDays,
} from "@/lib/constants";

interface CustomerListViewProps {
  customers: CustomerDTO[];
  canDelete?: boolean;
  onViewStageHistory: (customer: CustomerDTO) => void;
  onEdit: (customer: CustomerDTO) => void;
  onDelete: (customer: CustomerDTO) => void;
}

export default function CustomerListView({
  customers,
  canDelete = true,
  onViewStageHistory,
  onEdit,
  onDelete,
}: CustomerListViewProps) {
  if (customers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
        Không tìm thấy khách hàng nào phù hợp với bộ lọc hiện tại.
      </div>
    );
  }

  return (
    <>
      {/* Mobile & Tablet Card View */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
        {customers.map((c, idx) => {
          const isExisting = c.customerType === "EXISTING";
          const stage = isExisting
            ? getExistingStatusMeta(c.existingStatus)
            : getStageMeta(c.pipelineStage);
          const primaryPic =
            c.contacts.find((ct) => ct.isPrimary) ?? c.contacts[0];

          return (
            <div
              key={c.id}
              style={{ animationDelay: `${Math.min(idx, 12) * 28}ms` }}
              className="animate-crm-stagger bg-white rounded-xl border border-[#E5EAF2] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-[0_6px_18px_rgba(15,45,42,0.07)] transition-shadow space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="inline-block px-2 py-0.5 rounded bg-[#EBF4FF] text-[#1677FF] border border-[#BFDBFE]/60 font-mono text-[11px] font-semibold">
                      {c.customerCode}
                    </span>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        c.customerType === "EXISTING"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {c.customerType === "EXISTING" ? "Khách cũ" : "Khách mới"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEdit(c)}
                    className="block font-bold text-slate-900 text-sm text-left hover:text-[#1677FF]"
                  >
                    {c.companyName}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onViewStageHistory(c)}
                  title="Xem lịch sử chuyển trạng thái"
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 cursor-pointer hover:opacity-85 ${stage.color}`}
                >
                  {stage.label}
                </button>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3 h-3" />
                <span>
                  Chuyển giai đoạn:{" "}
                  {new Date(c.stageChangedAt || c.updatedAt).toLocaleString(
                    "vi-VN"
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[11px]">Thị trường</span>
                  <span className="font-medium text-slate-800">{c.countryRegion}</span>
                  {c.portOfDestination && (
                    <span className="block text-[11px] text-slate-500">
                      Cảng: {c.portOfDestination}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Phân loại / Nguồn</span>
                  <span className="font-medium text-slate-800">
                    {getChannelLabel(c.channel).split(" ")[0]}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    {getSourceLabel(c.source)}
                  </span>
                </div>
              </div>

              {primaryPic && (
                <div className="text-xs text-slate-700 bg-[#F8FAFC] rounded-lg px-2.5 py-1.5 border border-[#EEF2F7]">
                  <span className="font-semibold">{primaryPic.name}</span>
                  {(primaryPic.email || primaryPic.phoneWhatsAppWeChat) && (
                    <span className="text-slate-500 block truncate">
                      {primaryPic.email || primaryPic.phoneWhatsAppWeChat}
                    </span>
                  )}
                </div>
              )}

              {c.pipelineStage === "LOST" && c.lostReason && (
                <p className="text-xs text-rose-600 bg-rose-50 rounded-md px-2.5 py-1.5">
                  Lý do trượt: {c.lostReason}
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#EEF2F7]">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>
                    Sale: <strong className="text-slate-700">{c.salesRep.name}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    <ShoppingBag className="w-3 h-3 text-[#1677FF]" />
                    {c._count?.orders ?? 0} đơn
                  </span>
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(c)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-[#1677FF] hover:bg-[#EBF4FF]"
                    title="Chỉnh sửa"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:flex flex-col flex-1 min-h-0 bg-white rounded-2xl 2xl:rounded-3xl border border-[#E2EAE7] shadow-[0_2px_12px_rgba(15,45,42,0.04)] overflow-hidden">
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#F7FAF9] shadow-[0_1px_0_0_#E6EEEC]">
            <tr className="bg-[#F7FAF9] border-b border-[#E6EEEC] text-[11px] font-semibold text-[#6B7C78] uppercase tracking-wider">
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">Mã KH</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 min-w-[155px]">Công ty</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">Thị trường</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">Phân loại</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 min-w-[140px]">PIC Chính</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">Trạng thái</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 text-center whitespace-nowrap">Đơn</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">Sale</th>
              <th className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 text-right whitespace-nowrap">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F7] text-xs">
            {customers.map((c, idx) => {
              const isExisting = c.customerType === "EXISTING";
              const stage = isExisting
                ? getExistingStatusMeta(c.existingStatus)
                : getStageMeta(c.pipelineStage);
              const primaryPic =
                c.contacts.find((ct) => ct.isPrimary) ?? c.contacts[0];

              return (
                <tr
                  key={c.id}
                  style={{ animationDelay: `${Math.min(idx, 12) * 24}ms` }}
                  className="animate-crm-stagger hover:bg-[#F3F7F5] transition-colors duration-150 cursor-default"
                >
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 font-mono text-[11px] font-semibold whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8]">
                      {c.customerCode}
                    </span>
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5">
                    <button
                      type="button"
                      onClick={() => onEdit(c)}
                      className="font-semibold text-[#0F2926] hover:text-[#EA6A38] text-left transition-colors leading-snug"
                    >
                      {c.companyName}
                    </button>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                          c.customerType === "EXISTING"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {c.customerType === "EXISTING" ? "Khách cũ" : "Khách mới"}
                      </span>
                    </div>
                    {c.pipelineStage === "LOST" && c.lostReason && (
                      <p className="text-[11px] text-rose-600 mt-0.5 line-clamp-1">
                        {c.lostReason}
                      </p>
                    )}
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5">
                    <div className="text-slate-800 whitespace-nowrap">{c.countryRegion}</div>
                    {c.portOfDestination && (
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {c.portOfDestination}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">
                    <div className="text-slate-800">
                      {getChannelLabel(c.channel).split(" ")[0]}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {getSourceLabel(c.source)}
                    </div>
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5">
                    {primaryPic ? (
                      <div className="max-w-[165px]">
                        <div className="font-medium text-slate-800 truncate">
                          {primaryPic.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {primaryPic.email || primaryPic.phoneWhatsAppWeChat || "—"}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewStageHistory(c)}
                        title={`${stage.label} (${stage.viLabel}) — Bấm để xem lịch sử`}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer hover:opacity-85 transition-opacity ${stage.color}`}
                      >
                        {stage.viLabel}
                      </button>
                      {isOverdueSevenDays(c.pipelineStage, c.lastActivityAt) && (
                        <span
                          title="Quá 7 ngày chưa cập nhật"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          &gt;7d
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewStageHistory(c)}
                      className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-[#1677FF] mt-0.5 cursor-pointer"
                    >
                      <Clock className="w-2.5 h-2.5 text-slate-400" />
                      <span>
                        {new Date(
                          c.stageChangedAt || c.updatedAt
                        ).toLocaleString("vi-VN")}
                      </span>
                    </button>
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap text-center">
                    <button
                      type="button"
                      onClick={() => onEdit(c)}
                      title="Xem / quản lý đơn hàng của khách"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                        (c._count?.orders ?? 0) > 0
                          ? "bg-[#FFF1E8] text-[#D95A2B] border border-[#FAD6C4] hover:bg-[#FFE4D4]"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      <ShoppingBag className="w-3 h-3" />
                      {c._count?.orders ?? 0} đơn
                    </button>
                    {c.latestOrder && (
                      <div className="mt-0.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            getOrderStatusMeta(c.latestOrder.status).color
                          }`}
                        >
                          {getOrderStatusMeta(c.latestOrder.status).label}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 whitespace-nowrap text-slate-700">
                    {c.salesRep.name}
                  </td>
                  <td className="py-2 px-2.5 2xl:py-2.5 2xl:px-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(c)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Chỉnh sửa"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}

