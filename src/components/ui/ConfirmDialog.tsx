"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  variant = "primary",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div className="animate-crm-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-[#0F2926]/50 backdrop-blur-xs p-4">
      <div className="animate-crm-modal bg-white rounded-3xl shadow-2xl border border-[#DCE6E2] w-full max-w-md overflow-hidden">
        <div
          className={`flex items-center justify-between px-6 py-4 border-b border-[#E6EEEC] ${
            isDanger ? "bg-[#FEECEB]/70" : "bg-[#F7FAF9]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                isDanger
                  ? "bg-[#FFE4E6] text-[#D13B3B]"
                  : "bg-[#E8F3F1] text-[#134E4A]"
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
            <h3 className="text-base font-bold text-[#0F2926]">{title}</h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="text-[#6B7C78] hover:text-[#0F2926] p-1.5 rounded-xl hover:bg-white/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-[#4B5E5A] leading-relaxed">{message}</p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-[#4B5E5A] bg-[#F3F6F5] hover:bg-[#E6EEEC] transition-colors disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className={`px-5 py-2 rounded-xl text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50 ${
                isDanger
                  ? "bg-[#D13B3B] hover:bg-[#B91C1C]"
                  : "bg-[#134E4A] hover:bg-[#0F3F3C]"
              }`}
            >
              {loading ? "Đang xử lý..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

