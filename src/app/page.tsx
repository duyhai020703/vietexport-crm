"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Handshake,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CustomerListView from "@/components/crm/CustomerListView";
import CustomerFormModal from "@/components/crm/CustomerFormModal";
import LostReasonModal from "@/components/crm/LostReasonModal";
import StageHistoryModal from "@/components/crm/StageHistoryModal";
import CustomSelect from "@/components/ui/CustomSelect";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import StatusStatCardGrid, {
  type StatusStatCardItem,
} from "@/components/ui/StatusStatCardGrid";
import type { CustomerDTO, UserDTO } from "@/types/crm";
import { CHANNEL_OPTIONS, PIPELINE_STAGES } from "@/lib/constants";

export default function CrmHomePage() {
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [portFilter, setPortFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("ALL");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [salesRepFilter, setSalesRepFilter] = useState("ALL");

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerDTO | null>(null);
  const [lostTarget, setLostTarget] = useState<CustomerDTO | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<CustomerDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    const data = await res.json();
    if (res.ok) {
      setUsers(data.users ?? []);
      setCurrentUser(data.currentUser ?? null);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (countryFilter !== "ALL") params.set("countryRegion", countryFilter);
      if (portFilter !== "ALL") params.set("portOfDestination", portFilter);
      if (channelFilter !== "ALL") params.set("channel", channelFilter);
      if (salesRepFilter !== "ALL") params.set("salesRepId", salesRepFilter);

      const res = await fetch(`/api/customers?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Không thể tải dữ liệu khách hàng.");
        setCustomers([]);
      } else {
        setCustomers(data.customers ?? []);
      }
    } catch {
      setErrorMsg("Lỗi kết nối cơ sở dữ liệu. Vui lòng kiểm tra DATABASE_URL.");
    } finally {
      setLoading(false);
    }
  }, [
    search,
    countryFilter,
    portFilter,
    channelFilter,
    salesRepFilter,
  ]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  const uniqueCountries = useMemo(
    () => Array.from(new Set(customers.map((c) => c.countryRegion))).sort(),
    [customers]
  );

  const uniquePorts = useMemo(
    () =>
      Array.from(
        new Set(
          customers
            .map((c) => c.portOfDestination)
            .filter((p): p is string => Boolean(p))
        )
      ).sort(),
    [customers]
  );

  async function handleStageChange(
    customer: CustomerDTO,
    targetStage: CustomerDTO["pipelineStage"]
  ) {
    if (targetStage === "LOST") {
      setLostTarget(customer);
      return;
    }

    // Optimistic update
    const prevCustomers = customers;
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customer.id ? { ...c, pipelineStage: targetStage } : c
      )
    );

    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage: targetStage }),
      });
      if (!res.ok) {
        setCustomers(prevCustomers);
        const data = await res.json();
        alert(data.error || "Không thể cập nhật trạng thái.");
      }
    } catch {
      setCustomers(prevCustomers);
    }
  }

  async function handleConfirmLost(reason: string) {
    if (!lostTarget) return;
    const res = await fetch(`/api/customers/${lostTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pipelineStage: "LOST",
        lostReason: reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Không thể lưu trạng thái Lost.");
    }
    setLostTarget(null);
    loadCustomers();
  }

  function handleDeleteCustomer(customer: CustomerDTO) {
    setDeleteTarget(customer);
  }

  async function executeDeleteCustomer() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/customers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Không thể xóa khách hàng.");
        return;
      }
      setDeleteTarget(null);
      loadCustomers();
    } finally {
      setDeleting(false);
    }
  }

  const isManagerOrAdmin =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";

  const stageStatCards: StatusStatCardItem[] = useMemo(() => {
    const total = customers.length;
    const countByStage = (key: string) =>
      customers.filter((c) => c.pipelineStage === key).length;
    const pct = (n: number) =>
      total > 0 ? `${Math.round((n / total) * 100)}% tổng khách` : "0% tổng khách";

    const stageStyleMap: Record<
      string,
      { icon: React.ReactNode; iconBgClass: string; accentTextClass: string }
    > = {
      NEW_LEAD: {
        icon: <UserPlus className="w-5 h-5" />,
        iconBgClass: "bg-[#EDE9FE] text-[#6D28D9]",
        accentTextClass: "text-[#6D28D9]",
      },
      QUOTED: {
        icon: <FileText className="w-5 h-5" />,
        iconBgClass: "bg-[#E0F2FE] text-[#0284C7]",
        accentTextClass: "text-[#0284C7]",
      },
      NEGOTIATING: {
        icon: <Handshake className="w-5 h-5" />,
        iconBgClass: "bg-[#FEF3C7] text-[#D97706]",
        accentTextClass: "text-[#D97706]",
      },
      ACTIVE_WON: {
        icon: <CheckCircle2 className="w-5 h-5" />,
        iconBgClass: "bg-[#D1FAE5] text-[#059669]",
        accentTextClass: "text-[#059669]",
      },
      LOST: {
        icon: <XCircle className="w-5 h-5" />,
        iconBgClass: "bg-[#FFE4E6] text-[#E11D48]",
        accentTextClass: "text-[#E11D48]",
      },
    };

    return [
      {
        key: "ALL",
        label: "Tất cả khách",
        count: total,
        subLabel: "Toàn bộ danh sách",
        icon: <Users className="w-5 h-5" />,
        iconBgClass: "bg-[#E8F3F1] text-[#134E4A]",
        accentTextClass: "text-[#134E4A]",
      },
      ...PIPELINE_STAGES.map((st) => {
        const cnt = countByStage(st.key);
        const style = stageStyleMap[st.key] ?? stageStyleMap.NEW_LEAD;
        return {
          key: st.key,
          label: st.viLabel,
          count: cnt,
          subLabel: pct(cnt),
          icon: style.icon,
          iconBgClass: style.iconBgClass,
          accentTextClass: style.accentTextClass,
        };
      }),
    ];
  }, [customers]);

  const displayedCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (stageFilter !== "ALL" && c.pipelineStage !== stageFilter) {
        return false;
      }
      if (
        customerTypeFilter !== "ALL" &&
        c.customerType !== customerTypeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [customers, stageFilter, customerTypeFilter]);

  return (
    <AppShell
      onUserChanged={(u) => {
        setCurrentUser(u);
        setSalesRepFilter("ALL");
        loadCustomers();
      }}
    >
      <div className="flex-1 min-h-0 flex flex-col gap-4">
        {/* Status Filter Stat Cards */}
        <div className="shrink-0">
          <StatusStatCardGrid
            items={stageStatCards}
            activeKey={stageFilter}
            onSelect={(key) =>
              setStageFilter((prev) =>
                key === "ALL" ? "ALL" : prev === key ? "ALL" : key
              )
            }
            columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
          />
        </div>

        {/* Search, Secondary Filters & Actions Bar */}
        <div className="shrink-0 bg-white rounded-3xl border border-[#E2EAE7] p-4 shadow-[0_2px_12px_rgba(15,45,42,0.04)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative w-full xl:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#8A9D98] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên công ty, mã CUS, PIC, email..."
              className="w-full pl-9 pr-3 py-1.5 rounded-full border border-[#DCE6E2] bg-[#F7FAF9] text-sm text-[#0F2926] placeholder:text-[#8A9D98] focus:bg-white focus:border-[#134E4A] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2 flex-1">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <CustomSelect
                value={countryFilter}
                onChange={(val) => setCountryFilter(val)}
                options={[
                  { value: "ALL", label: "Tất cả Quốc gia" },
                  ...uniqueCountries.map((c) => ({ value: c, label: c })),
                ]}
                className="sm:w-40"
              />

              <CustomSelect
                value={portFilter}
                onChange={(val) => setPortFilter(val)}
                options={[
                  { value: "ALL", label: "Tất cả Cảng đến" },
                  ...uniquePorts.map((p) => ({ value: p, label: p })),
                ]}
                className="sm:w-40"
              />

              <CustomSelect
                value={channelFilter}
                onChange={(val) => setChannelFilter(val)}
                options={[
                  { value: "ALL", label: "Tất cả Phân loại" },
                  ...CHANNEL_OPTIONS.map((ch) => ({
                    value: ch.value,
                    label: ch.label.split(" ")[0],
                  })),
                ]}
                className="sm:w-38"
              />

              <CustomSelect
                value={customerTypeFilter}
                onChange={(val) => setCustomerTypeFilter(val)}
                options={[
                  { value: "ALL", label: "Khách mới & cũ" },
                  { value: "NEW", label: "Khách mới (0 đơn chốt)" },
                  { value: "EXISTING", label: "Khách cũ (Đã có đơn)" },
                ]}
                className="sm:w-44"
              />

              {isManagerOrAdmin && (
                <CustomSelect
                  value={salesRepFilter}
                  onChange={(val) => setSalesRepFilter(val)}
                  options={[
                    { value: "ALL", label: "Tất cả Sale" },
                    ...users.map((u) => ({ value: u.id, label: u.name })),
                  ]}
                  className="sm:w-40"
                />
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadCustomers}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE6E2] bg-white text-xs font-bold uppercase tracking-wide text-[#0F2926] hover:bg-[#F7FAF9] shadow-2xs transition-colors"
                title="Làm mới"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#134E4A] ${loading ? "animate-spin" : ""}`}
                />
                Làm mới
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCustomer(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide text-white bg-[#EA6A38] hover:bg-[#D95A2B] shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                Thêm khách hàng
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Main Content */}
        {loading && customers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E2EAE7] p-12 text-center text-[#6B7C78] text-sm">
            Đang tải dữ liệu khách hàng...
          </div>
        ) : (
          <CustomerListView
            customers={displayedCustomers}
            canDelete={isManagerOrAdmin}
            onViewStageHistory={(c) => setHistoryCustomer(c)}
            onEdit={(c) => {
              setEditingCustomer(c);
              setFormOpen(true);
            }}
            onDelete={handleDeleteCustomer}
          />
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      <CustomerFormModal
        open={formOpen}
        customer={editingCustomer}
        currentUser={currentUser}
        users={users}
        onClose={() => setFormOpen(false)}
        onSaved={loadCustomers}
      />

      {/* Lost Reason Popup when dragging to Lost */}
      <LostReasonModal
        open={Boolean(lostTarget)}
        companyName={lostTarget?.companyName ?? ""}
        onCancel={() => setLostTarget(null)}
        onConfirm={handleConfirmLost}
      />

      {/* Stage History Dialog */}
      <StageHistoryModal
        customer={historyCustomer}
        onClose={() => setHistoryCustomer(null)}
      />

      {/* Delete Customer Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa khách hàng"
        message={`Bạn có chắc chắn muốn xóa khách hàng "${deleteTarget?.companyName ?? ""}"? Toàn bộ liên hệ và lịch sử chăm sóc sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa khách hàng"
        variant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDeleteCustomer}
      />
    </AppShell>
  );
}
