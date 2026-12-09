"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Handshake,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  UserCheck,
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
import {
  CHANNEL_OPTIONS,
  EXISTING_CUSTOMER_STATUSES,
  PIPELINE_STAGES,
} from "@/lib/constants";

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
  const [activeCustomerTab, setActiveCustomerTab] = useState<"NEW" | "EXISTING">(
    "NEW"
  );
  const [stageFilter, setStageFilter] = useState("ALL");
  const [existingStatusFilter, setExistingStatusFilter] = useState("ALL");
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

  const newCustomers = useMemo(
    () => customers.filter((c) => c.customerType !== "EXISTING"),
    [customers]
  );

  const existingCustomers = useMemo(
    () => customers.filter((c) => c.customerType === "EXISTING"),
    [customers]
  );

  const stageStatCards: StatusStatCardItem[] = useMemo(() => {
    if (activeCustomerTab === "EXISTING") {
      const total = existingCustomers.length;
      const countByExisting = (key: string) =>
        existingCustomers.filter((c) => c.existingStatus === key).length;
      const pct = (n: number) =>
        total > 0
          ? `${Math.round((n / total) * 100)}% khách cũ`
          : "0% khách cũ";

      const existingStyleMap: Record<
        string,
        { icon: React.ReactNode; iconBgClass: string; accentTextClass: string }
      > = {
        ACTIVE: {
          icon: <Repeat className="w-5 h-5" />,
          iconBgClass: "bg-[#D1FAE5] text-[#059669]",
          accentTextClass: "text-[#059669]",
        },
        RE_QUOTING: {
          icon: <FileText className="w-5 h-5" />,
          iconBgClass: "bg-[#E0F2FE] text-[#0284C7]",
          accentTextClass: "text-[#0284C7]",
        },
        DORMANT: {
          icon: <Clock className="w-5 h-5" />,
          iconBgClass: "bg-[#FEF3C7] text-[#D97706]",
          accentTextClass: "text-[#D97706]",
        },
        CHURNED: {
          icon: <XCircle className="w-5 h-5" />,
          iconBgClass: "bg-[#FFE4E6] text-[#E11D48]",
          accentTextClass: "text-[#E11D48]",
        },
      };

      return [
        {
          key: "ALL",
          label: "Tất cả khách cũ",
          count: total,
          subLabel: "Đã từng chốt đơn",
          icon: <UserCheck className="w-5 h-5" />,
          iconBgClass: "bg-[#E8F3F1] text-[#134E4A]",
          accentTextClass: "text-[#134E4A]",
        },
        ...EXISTING_CUSTOMER_STATUSES.map((st) => {
          const cnt = countByExisting(st.key);
          const style = existingStyleMap[st.key] ?? existingStyleMap.ACTIVE;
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
    }

    const total = newCustomers.length;
    const countByStage = (key: string) =>
      newCustomers.filter((c) => c.pipelineStage === key).length;
    const pct = (n: number) =>
      total > 0
        ? `${Math.round((n / total) * 100)}% khách mới`
        : "0% khách mới";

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
      LOST: {
        icon: <XCircle className="w-5 h-5" />,
        iconBgClass: "bg-[#FFE4E6] text-[#E11D48]",
        accentTextClass: "text-[#E11D48]",
      },
    };

    const newLeadStages = PIPELINE_STAGES.filter(
      (st) => st.key !== "ACTIVE_WON"
    );

    return [
      {
        key: "ALL",
        label: "Tất cả khách mới",
        count: total,
        subLabel: "Chưa phát sinh đơn",
        icon: <Users className="w-5 h-5" />,
        iconBgClass: "bg-[#E8F3F1] text-[#134E4A]",
        accentTextClass: "text-[#134E4A]",
      },
      ...newLeadStages.map((st) => {
        const cnt = countByStage(st.key);
        const style = stageStyleMap[st.key] ?? stageStyleMap.NEW_LEAD;
        return {
          key: st.key,
          label: st.key === "NEW_LEAD" ? "Mới tiếp cận" : st.viLabel,
          count: cnt,
          subLabel: pct(cnt),
          icon: style.icon,
          iconBgClass: style.iconBgClass,
          accentTextClass: style.accentTextClass,
        };
      }),
    ];
  }, [activeCustomerTab, newCustomers, existingCustomers]);

  const displayedCustomers = useMemo(() => {
    if (activeCustomerTab === "EXISTING") {
      if (existingStatusFilter === "ALL") return existingCustomers;
      return existingCustomers.filter(
        (c) => c.existingStatus === existingStatusFilter
      );
    }
    if (stageFilter === "ALL") return newCustomers;
    return newCustomers.filter((c) => c.pipelineStage === stageFilter);
  }, [
    activeCustomerTab,
    existingCustomers,
    existingStatusFilter,
    newCustomers,
    stageFilter,
  ]);

  return (
    <AppShell
      onUserChanged={(u) => {
        setCurrentUser(u);
        setSalesRepFilter("ALL");
        loadCustomers();
      }}
    >
      <div className="flex-1 min-h-0 flex flex-col gap-2.5 2xl:gap-3.5">
        {/* Top Row: 2 Tabs (Khách mới vs Khách cũ) + Primary Actions */}
        <div className="shrink-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
          <div
            data-tour="customer-tabs"
            className="relative w-full sm:w-auto grid grid-cols-2 items-center bg-white border border-[#E2EAE7] rounded-2xl p-1 shadow-[0_2px_8px_rgba(15,45,42,0.03)]"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl shadow-xs transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                activeCustomerTab === "NEW"
                  ? "translate-x-0 bg-[#134E4A]"
                  : "translate-x-full bg-[#EA6A38]"
              }`}
            />
            <button
              type="button"
              data-tour="customer-add"
              onClick={() => {
                setActiveCustomerTab("NEW");
                setStageFilter("ALL");
              }}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 2xl:px-4 2xl:py-2 rounded-xl text-xs 2xl:text-sm font-bold transition-colors duration-200 ${
                activeCustomerTab === "NEW"
                  ? "text-white"
                  : "text-[#4B5E5A] hover:text-[#0F2926]"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 shrink-0" />
              <span>
                Khách mới <span className="hidden sm:inline">(Tiềm năng)</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] 2xl:text-[11px] font-bold tabular-nums transition-colors ${
                  activeCustomerTab === "NEW"
                    ? "bg-white/20 text-white"
                    : "bg-[#EEF3F1] text-[#134E4A]"
                }`}
              >
                {newCustomers.length}
              </span>
            </button>

            <button
              type="button"
              data-tour="customer-add"
              onClick={() => {
                setActiveCustomerTab("EXISTING");
                setExistingStatusFilter("ALL");
              }}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 2xl:px-4 2xl:py-2 rounded-xl text-xs 2xl:text-sm font-bold transition-colors duration-200 ${
                activeCustomerTab === "EXISTING"
                  ? "text-white"
                  : "text-[#4B5E5A] hover:text-[#0F2926]"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 shrink-0" />
              <span>
                Khách cũ <span className="hidden sm:inline">(Đã mua)</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] 2xl:text-[11px] font-bold tabular-nums ${
                  activeCustomerTab === "EXISTING"
                    ? "bg-white/20 text-white"
                    : "bg-[#FFF1E8] text-[#D95A2B]"
                }`}
              >
                {existingCustomers.length}
              </span>
            </button>
          </div>

          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadCustomers}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 2xl:px-3.5 2xl:py-2 rounded-xl border border-[#DCE6E2] bg-white text-xs font-bold uppercase tracking-wide text-[#0F2926] hover:bg-[#F7FAF9] shadow-2xs transition-colors"
              title="Làm mới"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#134E4A] ${loading ? "animate-spin" : ""}`}
              />
              Làm mới
            </button>
            <button
              type="button"
              data-tour="customer-add"
              onClick={() => {
                setEditingCustomer(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 2xl:px-4 2xl:py-2 rounded-xl text-xs font-bold uppercase tracking-wide text-white bg-[#EA6A38] hover:bg-[#D95A2B] shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Thêm khách hàng
            </button>
          </div>
        </div>

        {/* Status Filter Stat Cards */}
        <div data-tour="customer-stats" className="shrink-0">
          <StatusStatCardGrid
            items={stageStatCards}
            activeKey={
              activeCustomerTab === "EXISTING"
                ? existingStatusFilter
                : stageFilter
            }
            onSelect={(key) => {
              if (activeCustomerTab === "EXISTING") {
                setExistingStatusFilter((prev) =>
                  key === "ALL" ? "ALL" : prev === key ? "ALL" : key
                );
              } else {
                setStageFilter((prev) =>
                  key === "ALL" ? "ALL" : prev === key ? "ALL" : key
                );
              }
            }}
            columnsClass="grid-cols-2 sm:grid-cols-3 md:grid-cols-5"
          />
        </div>

        {/* Search & Secondary Filters Bar */}
        <div
          data-tour="customer-filters"
          className="shrink-0 bg-white rounded-2xl border border-[#E2EAE7] px-3 py-2 2xl:p-3.5 shadow-[0_2px_10px_rgba(15,45,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-2"
        >
          <div className="relative w-full lg:w-64 2xl:w-80 shrink-0">
            <Search className="w-3.5 h-3.5 text-[#8A9D98] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên công ty, mã CUS, PIC, email..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#DCE6E2] bg-[#F7FAF9] text-xs 2xl:text-sm text-[#0F2926] placeholder:text-[#8A9D98] focus:bg-white focus:border-[#134E4A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <CustomSelect
              value={countryFilter}
              onChange={(val) => setCountryFilter(val)}
              options={[
                { value: "ALL", label: "Tất cả Quốc gia" },
                ...uniqueCountries.map((c) => ({ value: c, label: c })),
              ]}
              className="sm:w-44"
            />

            <CustomSelect
              value={portFilter}
              onChange={(val) => setPortFilter(val)}
              options={[
                { value: "ALL", label: "Tất cả Cảng đến" },
                ...uniquePorts.map((p) => ({ value: p, label: p })),
              ]}
              className="sm:w-44"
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
                className="sm:w-44"
              />
            )}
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
