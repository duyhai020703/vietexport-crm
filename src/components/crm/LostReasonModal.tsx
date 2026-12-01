"use client";

import React, { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { LOST_REASON_PRESETS } from "@/lib/constants";

interface LostReasonModalProps {
  open: boolean;
  companyName: string;
  onCancel: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}

export default function LostReasonModal({
  open,
  companyName,
  onCancel,
  onConfirm,
}: LostReasonModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Vui lòng nhập lý do trượt (Lost Reason) trước khi lưu.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onConfirm(reason.trim());
      setReason("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#DCE6E2] w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6EEEC] bg-[#FFF1E8]/70">
          <div className="flex items-center gap-2.5 text-[#D13B3B]">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-bold text-base">
              Xác nhận chuyển sang Lost
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#6B7C78] hover:text-[#0F2926] p-1.5 rounded-xl hover:bg-white/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-slate-600">
            Khách hàng{" "}
            <span className="font-semibold text-slate-900">{companyName}</span>{" "}
            đang được chuyển sang trạng thái{" "}
            <span className="font-semibold text-rose-600">Lost</span>. Vui lòng
            nhập lý do trượt để phục vụ thống kê.
          </p>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Chọn nhanh lý do (theo BRD) hoặc nhập chi tiết{" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {LOST_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    if (error) setError("");
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    reason === preset
                      ? "bg-rose-100 text-rose-800 border-rose-300"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              autoFocus
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
              placeholder="VD: Giá cao hơn đối thủ 6% (Target: $1.15/gói)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
            />
            {error && <p className="text-xs text-rose-600 mt-1.5">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Đang lưu..." : "Xác nhận Lost"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

