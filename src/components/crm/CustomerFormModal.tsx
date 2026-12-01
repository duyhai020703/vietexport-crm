"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Plus,
  ShoppingCart,
  Star,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import CustomerOrdersTab from "@/components/crm/CustomerOrdersTab";
import CustomSelect from "@/components/ui/CustomSelect";
import CustomDatePicker from "@/components/ui/CustomDatePicker";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import type {
  CustomerActivityDTO,
  CustomerContactDTO,
  CustomerDTO,
  UserDTO,
} from "@/types/crm";
import {
  CHANNEL_OPTIONS,
  EXISTING_CUSTOMER_STATUSES,
  PIPELINE_STAGES,
  SOURCE_OPTIONS,
} from "@/lib/constants";

interface CustomerFormModalProps {
  open: boolean;
  customer: CustomerDTO | null;
  currentUser: UserDTO | null;
  users: UserDTO[];
  onClose: () => void;
  onSaved: () => void;
}

const EMPTY_CONTACT: CustomerContactDTO = {
  name: "",
  position: "",
  email: "",
  phoneWhatsAppWeChat: "",
  isPrimary: true,
};

export default function CustomerFormModal({
  open,
  customer,
  currentUser,
  users,
  onClose,
  onSaved,
}: CustomerFormModalProps) {
  const isEdit = Boolean(customer);
  const canReassign =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";

  const [companyName, setCompanyName] = useState("");
  const [countryRegion, setCountryRegion] = useState("");
  const [portOfDestination, setPortOfDestination] = useState("");
  const [channel, setChannel] = useState<CustomerDTO["channel"]>("IMPORTER");
  const [source, setSource] = useState<CustomerDTO["source"]>("TRADE_FAIR");
  const [salesRepId, setSalesRepId] = useState("");
  const [pipelineStage, setPipelineStage] =
    useState<CustomerDTO["pipelineStage"]>("NEW_LEAD");
  const [accountStatus, setAccountStatus] = useState<string>("");
  const [lostReason, setLostReason] = useState("");
  const [contacts, setContacts] = useState<CustomerContactDTO[]>([
    { ...EMPTY_CONTACT },
  ]);

  const [duplicateWarning, setDuplicateWarning] = useState<{
    customerCode: string;
    companyName: string;
    salesRepName: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Activity Log state
  const [activities, setActivities] = useState<CustomerActivityDTO[]>([]);
  const [actChannel, setActChannel] = useState("Email");
  const [actSummary, setActSummary] = useState("");
  const [actFollowUp, setActFollowUp] = useState("");
  const [actSaving, setActSaving] = useState(false);

  // Modal Tabs (info vs orders)
  const [activeTab, setActiveTab] = useState<"info" | "orders">("info");
  const [ordersCount, setOrdersCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    setError("");
    setDuplicateWarning(null);
    setActiveTab("info");
    if (customer) {
      setOrdersCount(customer._count?.orders ?? 0);
      setCompanyName(customer.companyName);
      setCountryRegion(customer.countryRegion);
      setPortOfDestination(customer.portOfDestination ?? "");
      setChannel(customer.channel);
      setSource(customer.source);
      setSalesRepId(customer.salesRepId);
      setPipelineStage(customer.pipelineStage);
      setAccountStatus(customer.accountStatus ?? "");
      setLostReason(customer.lostReason ?? "");
      setContacts(
        customer.contacts.length > 0
          ? customer.contacts.map((c) => ({
              name: c.name,
              position: c.position ?? "",
              email: c.email ?? "",
              phoneWhatsAppWeChat: c.phoneWhatsAppWeChat ?? "",
              isPrimary: c.isPrimary,
            }))
          : [{ ...EMPTY_CONTACT }]
      );
      setActivities(customer.activities ?? []);
      setActSummary("");
      setActFollowUp(
        customer.nextFollowUpDate
          ? customer.nextFollowUpDate.slice(0, 10)
          : ""
      );
    } else {
      setCompanyName("");
      setCountryRegion("");
      setPortOfDestination("");
      setChannel("IMPORTER");
      setSource("TRADE_FAIR");
      setSalesRepId(currentUser?.id ?? "");
      setPipelineStage("NEW_LEAD");
      setLostReason("");
      setContacts([{ ...EMPTY_CONTACT }]);
    }
  }, [open, customer, currentUser]);

  // Real-time duplicate company name check
  useEffect(() => {
    if (!open) return;
    const trimmed = companyName.trim();
    if (trimmed.length < 2) {
      setDuplicateWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ companyName: trimmed });
        if (customer?.id) params.set("excludeId", customer.id);
        const res = await fetch(`/api/customers/check-duplicate?${params}`);
        const data = await res.json();
        if (data.exists && data.match) {
          setDuplicateWarning(data.match);
        } else {
          setDuplicateWarning(null);
        }
      } catch {
        // ignore network check errors
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [companyName, customer?.id, open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  function addContactRow() {
    setContacts((prev) => [
      ...prev,
      {
        name: "",
        position: "",
        email: "",
        phoneWhatsAppWeChat: "",
        isPrimary: prev.length === 0,
      },
    ]);
  }

  function removeContactRow(index: number) {
    setContacts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((c) => c.isPrimary)) {
        next[0].isPrimary = true;
      }
      return next;
    });
  }

  function updateContact(
    index: number,
    field: keyof CustomerContactDTO,
    value: string | boolean
  ) {
    setContacts((prev) =>
      prev.map((c, i) => {
        if (field === "isPrimary" && value === true) {
          return { ...c, isPrimary: i === index };
        }
        if (i === index) {
          return { ...c, [field]: value };
        }
        return c;
      })
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!companyName.trim() || !countryRegion.trim()) {
      setError("Vui lòng nhập Tên công ty và Quốc gia/Khu vực.");
      return;
    }

    if (pipelineStage === "LOST" && !lostReason.trim()) {
      setError("Bắt buộc nhập Lý do trượt khi chọn trạng thái Lost.");
      return;
    }

    setConfirmState({
      title: isEdit ? "Xác nhận cập nhật khách hàng" : "Xác nhận tạo khách hàng mới",
      message: isEdit
        ? `Lưu thay đổi thông tin cho khách hàng "${companyName.trim()}"?`
        : `Tạo khách hàng mới "${companyName.trim()}"?`,
      confirmLabel: isEdit ? "Lưu thay đổi" : "Tạo khách hàng",
      onConfirm: executeSubmit,
    });
  }

  async function executeSubmit() {
    setSaving(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        countryRegion: countryRegion.trim(),
        portOfDestination: portOfDestination.trim() || null,
        channel,
        source,
        ...(canReassign && salesRepId ? { salesRepId } : {}),
        pipelineStage,
        ...(isEdit && customer?.customerType === "EXISTING"
          ? { accountStatus: accountStatus || null }
          : {}),
        lostReason: pipelineStage === "LOST" ? lostReason.trim() : null,
        contacts: contacts.filter((c) => c.name.trim()),
      };

      const url = isEdit
        ? `/api/customers/${customer!.id}`
        : "/api/customers";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Không thể lưu thông tin khách hàng.");
        return;
      }

      onSaved();
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  function handleAddActivity() {
    if (!customer || !actSummary.trim()) return;
    setConfirmState({
      title: "Xác nhận lưu nhật ký chăm sóc",
      message: `Lưu ghi chú chăm sóc qua ${actChannel} cho khách hàng "${customer.companyName}"?`,
      confirmLabel: "Lưu ghi chú",
      onConfirm: async () => {
        setActSaving(true);
        try {
          const res = await fetch(`/api/customers/${customer.id}/activities`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              channel: actChannel,
              summary: actSummary.trim(),
              nextFollowUpDate: actFollowUp || null,
            }),
          });
          const data = await res.json();
          if (res.ok && data.activity) {
            setActivities((prev) => [data.activity, ...prev]);
            setActSummary("");
            onSaved();
          }
        } finally {
          setActSaving(false);
        }
      },
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs sm:p-4">
      <div className="bg-white w-full h-full sm:max-w-5xl sm:h-[92vh] sm:rounded-3xl sm:border sm:border-[#DCE6E2] sm:shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-[#E6EEEC] bg-[#F7FAF9]">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 rounded-full bg-[#EA6A38] shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-[#0F2926]">
                {isEdit
                  ? `Cập nhật Khách hàng (${customer?.companyName})`
                  : "Thêm Khách hàng Xuất khẩu Mới"}
              </h2>
              <p className="text-xs text-[#6B7C78] mt-0.5">
                {isEdit
                  ? `Mã khách hàng: ${customer?.customerCode}`
                  : "Mã khách hàng sẽ được tự động sinh theo định dạng CUS-XXX"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6B7C78] hover:text-[#0F2926] p-1.5 rounded-xl hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isEdit && (
          <div className="flex items-center gap-2 px-4 sm:px-8 pt-2.5 border-b border-[#E6EEEC] bg-white">
            <button
              type="button"
              onClick={() => setActiveTab("info")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === "info"
                  ? "border-[#134E4A] text-[#134E4A]"
                  : "border-transparent text-[#6B7C78] hover:text-[#0F2926]"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Hồ sơ &amp; Nhật ký
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === "orders"
                  ? "border-[#134E4A] text-[#134E4A]"
                  : "border-transparent text-[#6B7C78] hover:text-[#0F2926]"
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              Đơn hàng
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "orders"
                    ? "bg-[#E8F3F1] text-[#134E4A]"
                    : "bg-[#F3F6F5] text-[#6B7C78]"
                }`}
              >
                {ordersCount}
              </span>
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={
            activeTab === "info"
              ? "flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-5"
              : "hidden"
          }
        >
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Company info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tên công ty <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="VD: Pacific Rim Foods LLC"
                className={`w-full rounded-lg border px-3.5 py-2 text-sm focus:outline-none focus:ring-2 ${
                  duplicateWarning
                    ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/20"
                    : "border-slate-300 focus:border-blue-500 focus:ring-blue-500/20"
                }`}
              />
              {duplicateWarning && (
                <div className="mt-1.5 flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Cảnh báo trùng lặp: Công ty{" "}
                    <strong>{duplicateWarning.companyName}</strong> (
                    {duplicateWarning.customerCode}) đã tồn tại — Phụ trách:{" "}
                    <strong>{duplicateWarning.salesRepName}</strong>.
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quốc gia / Khu vực <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={countryRegion}
                onChange={(e) => setCountryRegion(e.target.value)}
                placeholder="VD: Đức - Châu Âu, Mỹ - Bắc Mỹ, Hàn Quốc - Châu Á"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Cảng đến (Port of Destination)
              </label>
              <input
                type="text"
                value={portOfDestination}
                onChange={(e) => setPortOfDestination(e.target.value)}
                placeholder="VD: Rotterdam, Los Angeles, Busan"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phân loại khách hàng
              </label>
              <CustomSelect
                value={channel}
                onChange={(val) =>
                  setChannel(val as CustomerDTO["channel"])
                }
                options={CHANNEL_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nguồn khách
              </label>
              <CustomSelect
                value={source}
                onChange={(val) =>
                  setSource(val as CustomerDTO["source"])
                }
                options={SOURCE_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Giai đoạn Pipeline
              </label>
              <CustomSelect
                value={pipelineStage}
                onChange={(val) =>
                  setPipelineStage(val as CustomerDTO["pipelineStage"])
                }
                options={PIPELINE_STAGES.map((st) => ({
                  value: st.key,
                  label: `${st.label} (${st.viLabel})`,
                }))}
              />
            </div>

            {isEdit && customer?.customerType === "EXISTING" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Trạng thái Khách cũ
                </label>
                <CustomSelect
                  value={accountStatus}
                  onChange={(val) => setAccountStatus(val)}
                  options={[
                    { value: "", label: "Tự động theo đơn hàng" },
                    ...EXISTING_CUSTOMER_STATUSES.map((st) => ({
                      value: st.key,
                      label: `${st.viLabel} (${st.label})`,
                    })),
                  ]}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Sale phụ trách
              </label>
              <CustomSelect
                disabled={!canReassign}
                value={salesRepId}
                onChange={(val) => setSalesRepId(val)}
                searchable={users.length > 6}
                options={users.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.role})`,
                }))}
              />
              {!canReassign && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Chỉ Manager/Admin mới có quyền chuyển giao khách hàng.
                </p>
              )}
            </div>

            {pipelineStage === "LOST" && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-rose-700 mb-1">
                  Lý do trượt (Lost Reason) <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  placeholder="Nhập bắt buộc lý do không chốt được khách hàng..."
                  className="w-full rounded-lg border border-rose-300 px-3.5 py-2 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* PIC / Customer Contacts */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Thông tin người liên hệ (PIC)
                </h3>
                <p className="text-xs text-slate-500">
                  Một công ty có thể có nhiều PIC (Mua hàng, Logistics, Giám đốc...)
                </p>
              </div>
              <button
                type="button"
                onClick={addContactRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm PIC
              </button>
            </div>

            <div className="space-y-3">
              {contacts.map((contact, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => updateContact(idx, "isPrimary", true)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                        contact.isPrimary
                          ? "bg-amber-100 text-amber-800"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          contact.isPrimary ? "fill-amber-500 text-amber-500" : ""
                        }`}
                      />
                      {contact.isPrimary ? "Liên hệ chính" : "Đặt làm chính"}
                    </button>

                    {contacts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeContactRow(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-md"
                        title="Xóa người liên hệ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder="Họ tên PIC *"
                      value={contact.name}
                      onChange={(e) =>
                        updateContact(idx, "name", e.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Chức vụ (VD: Buyer)"
                      value={contact.position}
                      onChange={(e) =>
                        updateContact(idx, "position", e.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      value={contact.email}
                      onChange={(e) =>
                        updateContact(idx, "email", e.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="SĐT / WhatsApp / WeChat"
                      value={contact.phoneWhatsAppWeChat}
                      onChange={(e) =>
                        updateContact(
                          idx,
                          "phoneWhatsAppWeChat",
                          e.target.value
                        )
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Log (Nhật ký tương tác & Hẹn chăm sóc theo BRD) */}
          {isEdit && (
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Nhật ký tương tác (Activity Log) &amp; Lịch hẹn chăm sóc
                </h3>
                <p className="text-xs text-slate-500">
                  Ghi nhận trao đổi mới để cập nhật trạng thái và đặt lịch Next Follow-up
                </p>
              </div>

              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <CustomSelect
                    value={actChannel}
                    onChange={(val) => setActChannel(val)}
                    options={[
                      { value: "Email", label: "Email" },
                      { value: "WhatsApp", label: "WhatsApp" },
                      { value: "WeChat", label: "WeChat" },
                      { value: "Call", label: "Gọi điện" },
                      { value: "Meeting", label: "Họp / Hội chợ" },
                    ]}
                  />
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      Hẹn chăm sóc:
                    </span>
                    <CustomDatePicker
                      value={actFollowUp}
                      onChange={(val) => setActFollowUp(val)}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={actSummary}
                    onChange={(e) => setActSummary(e.target.value)}
                    placeholder="Tóm tắt nội dung trao đổi (VD: Đã gửi báo giá FOB, hẹn follow-up 30/11)..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={actSaving || !actSummary.trim()}
                    onClick={handleAddActivity}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1677FF] text-white hover:bg-[#0E63DB] disabled:opacity-50 shrink-0"
                  >
                    {actSaving ? "Đang lưu..." : "Ghi nhật ký"}
                  </button>
                </div>
              </div>

              {activities.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {activities.map((act) => (
                    <div
                      key={act.id}
                      className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold text-[#1677FF]">
                          [{act.channel}]
                        </span>{" "}
                        <span className="text-slate-800">{act.summary}</span>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {act.user?.name ?? "Sale"} •{" "}
                          {new Date(act.createdAt).toLocaleString("vi-VN")}
                        </div>
                      </div>
                      {act.nextFollowUpDate && (
                        <span className="shrink-0 px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-medium text-[11px]">
                          Hẹn:{" "}
                          {new Date(act.nextFollowUpDate).toLocaleDateString(
                            "vi-VN"
                          )}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(customer?.stageHistories?.length ?? 0) > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-700 mb-2">
                    Lịch sử chuyển giai đoạn
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {customer!.stageHistories!.map((h) => (
                      <div
                        key={h.id}
                        className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-medium text-slate-600">
                            {h.fromStage ?? "Khởi tạo"}
                          </span>{" "}
                          →{" "}
                          <span className="font-semibold text-[#1677FF]">
                            {h.toStage}
                          </span>
                          {h.note && (
                            <span className="text-rose-600 ml-1.5">
                              ({h.note})
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400 ml-2">
                            bởi {h.changedBy?.name ?? "Hệ thống"}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                          {new Date(h.changedAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-50 shadow-xs transition-colors"
            >
              {saving
                ? "Đang lưu..."
                : isEdit
                ? "Lưu thay đổi"
                : "Tạo khách hàng"}
            </button>
          </div>
        </form>

        {isEdit && customer && (
          <div
            className={
              activeTab === "orders"
                ? "flex-1 overflow-y-auto px-4 sm:px-8 py-6 flex flex-col justify-between gap-5"
                : "hidden"
            }
          >
            <CustomerOrdersTab
              key={customer.id}
              customerId={customer.id}
              customerName={customer.companyName}
              customerCountry={customer.countryRegion}
              onOrderChanged={onSaved}
              onCountChange={setOrdersCount}
            />
            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
}

