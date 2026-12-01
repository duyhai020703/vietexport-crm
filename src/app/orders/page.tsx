"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  CreditCard,
  Factory,
  FileText,
  Layers,
  PackageCheck,
  Plus,
  Search,
  Settings2,
  Ship,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CustomSelect from "@/components/ui/CustomSelect";
import CustomDatePicker from "@/components/ui/CustomDatePicker";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import StatusStatCardGrid, {
  type StatusStatCardItem,
} from "@/components/ui/StatusStatCardGrid";
import type {
  CustomerDTO,
  OrderDTO,
  ProductDTO,
  UserDTO,
} from "@/types/crm";
import {
  formatNumber,
  formatUSD,
  getOrderStatusMeta,
  INCOTERM_OPTIONS,
  ORDER_STATUS_OPTIONS,
} from "@/lib/constants";

interface DraftItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

interface OrderAlertItem {
  text: string;
  level: "critical" | "warning";
}

function getOrderAlerts(order: OrderDTO): {
  items: OrderAlertItem[];
  maxLevel: "critical" | "warning" | null;
} {
  const items: OrderAlertItem[] = [];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  if (order.etd && order.status !== "SHIPPED" && order.status !== "COMPLETED") {
    const daysToEtd = (new Date(order.etd).getTime() - now) / dayMs;
    if (daysToEtd <= 7 && daysToEtd >= -3) {
      if (daysToEtd < 0) {
        items.push({ text: "Quá ETD chưa xuất tàu!", level: "critical" });
      } else {
        const daysLeft = Math.ceil(daysToEtd);
        items.push({
          text: `Sắp ETD (${daysLeft} ngày) — Kiểm tra hàng/booking`,
          level: daysLeft <= 2 ? "critical" : "warning",
        });
      }
    }
  }

  if (order.eta && order.status !== "COMPLETED") {
    const daysToEta = (new Date(order.eta).getTime() - now) / dayMs;
    const unpaid = order.totalAmount - order.paidAmount;
    const docsMissing =
      !order.docsStatus ||
      order.docsStatus.toLowerCase().includes("chưa");
    if (daysToEta <= 5 && (unpaid > 0 || docsMissing)) {
      items.push({
        text: "Khẩn (<5d ETA): Chưa xong chứng từ hoặc còn công nợ!",
        level: "critical",
      });
    }
  }

  const maxLevel = items.some((i) => i.level === "critical")
    ? "critical"
    : items.length > 0
    ? "warning"
    : null;

  return { items, maxLevel };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Create Order Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [orderType, setOrderType] = useState<"STANDARD" | "OEM">("STANDARD");
  const [incoterm, setIncoterm] = useState<"EXW" | "FOB" | "CFR" | "CIF">("FOB");
  const [orderDate, setOrderDate] = useState("");
  const [status, setStatus] = useState<OrderDTO["status"]>("CONFIRMED");
  const [containerCount, setContainerCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant?: "primary" | "danger";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [alertModalOrder, setAlertModalOrder] = useState<{
    order: OrderDTO;
    items: OrderAlertItem[];
    maxLevel: "critical" | "warning" | null;
  } | null>(null);

  // 6-step Coordination & Payment Drawer/Modal
  const [coordOrder, setCoordOrder] = useState<OrderDTO | null>(null);
  const [coordForm, setCoordForm] = useState({
    poNumber: "",
    status: "CONFIRMED" as OrderDTO["status"],
    contractDate: "",
    estProductionDate: "",
    actualProductionDate: "",
    packagingStatus: "",
    qaQcStatus: "",
    stuffingDate: "",
    etd: "",
    eta: "",
    docsStatus: "",
    dhlTracking: "",
    containerCount: "1",
  });
  const [payAmount, setPayAmount] = useState("");
  const [payType, setPayType] = useState<"DEPOSIT" | "BALANCE" | "OTHER">("DEPOSIT");
  const [paySwift, setPaySwift] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [coordSaving, setCoordSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const loadMasterData = useCallback(async () => {
    const [custRes, prodRes, userRes] = await Promise.all([
      fetch("/api/customers"),
      fetch("/api/products"),
      fetch("/api/users"),
    ]);
    const [custData, prodData, userData] = await Promise.all([
      custRes.json(),
      prodRes.json(),
      userRes.json(),
    ]);
    setCustomers(custData.customers ?? []);
    setProducts(prodData.products ?? []);
    setCurrentUser(userData.currentUser ?? null);
  }, []);

  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);

  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);
  const [pendingCreateCustomerId, setPendingCreateCustomerId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qSearch = params.get("search");
    const qOpenId = params.get("openId");
    const qCreateCust = params.get("createForCustomerId");
    if (qSearch) setSearch(qSearch);
    if (qOpenId) setPendingOpenId(qOpenId);
    if (qCreateCust) setPendingCreateCustomerId(qCreateCust);
  }, []);

  useEffect(() => {
    if (!pendingOpenId || orders.length === 0) return;
    const target = orders.find((o) => o.id === pendingOpenId);
    if (target) {
      openCoordModal(target);
      setPendingOpenId(null);
    }
  }, [pendingOpenId, orders]);

  useEffect(() => {
    if (!pendingCreateCustomerId || customers.length === 0 || products.length === 0) {
      return;
    }
    openCreateModal();
    setCustomerId(pendingCreateCustomerId);
    setPendingCreateCustomerId(null);
  }, [pendingCreateCustomerId, customers, products]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  function openCreateModal() {
    setFormError("");
    setCustomerId(customers[0]?.id ?? "");
    setPoNumber("");
    setOrderType("STANDARD");
    setIncoterm("FOB");
    setOrderDate(new Date().toISOString().slice(0, 10));
    setStatus("CONFIRMED");
    setContainerCount("1");
    setNotes("");
    const defaultProd = products[0];
    setItems(
      defaultProd
        ? [
            {
              productId: defaultProd.id,
              quantity: defaultProd.capacity40hc ?? 1000,
              unitPrice: 0,
            },
          ]
        : []
    );
    setModalOpen(true);
  }

  function openCoordModal(order: OrderDTO) {
    setCoordOrder(order);
    setCoordForm({
      poNumber: order.poNumber ?? "",
      status: order.status,
      contractDate: order.contractDate ? order.contractDate.slice(0, 10) : "",
      estProductionDate: order.estProductionDate
        ? order.estProductionDate.slice(0, 10)
        : "",
      actualProductionDate: order.actualProductionDate
        ? order.actualProductionDate.slice(0, 10)
        : "",
      packagingStatus: order.packagingStatus ?? "",
      qaQcStatus: order.qaQcStatus ?? "",
      stuffingDate: order.stuffingDate ? order.stuffingDate.slice(0, 10) : "",
      etd: order.etd ? order.etd.slice(0, 10) : "",
      eta: order.eta ? order.eta.slice(0, 10) : "",
      docsStatus: order.docsStatus ?? "",
      dhlTracking: order.dhlTracking ?? "",
      containerCount: String(order.containerCount ?? 1),
    });
    setPayAmount("");
    setPaySwift("");
    setPayNotes("");
  }

  function handleSaveCoordination(e: React.FormEvent) {
    e.preventDefault();
    if (!coordOrder) return;
    setConfirmState({
      title: "Xác nhận cập nhật điều phối",
      message: `Lưu thông tin điều phối & logistics cho đơn hàng "${coordOrder.orderCode}"?`,
      confirmLabel: "Lưu điều phối",
      onConfirm: async () => {
        setCoordSaving(true);
        try {
          const res = await fetch(`/api/orders/${coordOrder.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...coordForm,
              containerCount: Number(coordForm.containerCount) || 1,
            }),
          });
          const data = await res.json();
          if (res.ok && data.order) {
            setCoordOrder(data.order);
            loadOrders();
          } else {
            alert(data.error || "Không thể lưu điều phối.");
          }
        } finally {
          setCoordSaving(false);
        }
      },
    });
  }

  function handleAddPayment() {
    if (!coordOrder || !payAmount) return;
    setConfirmState({
      title: "Xác nhận ghi nhận thanh toán",
      message: `Ghi nhận đợt thanh toán ${payType} số tiền $${payAmount} cho đơn "${coordOrder.orderCode}"?`,
      confirmLabel: "Ghi nhận",
      onConfirm: async () => {
        setCoordSaving(true);
        try {
          const res = await fetch(`/api/orders/${coordOrder.id}/payments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              paymentType: payType,
              amount: Number(payAmount),
              swiftRef: paySwift,
              notes: payNotes,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            setCoordOrder((prev) =>
              prev
                ? {
                    ...prev,
                    paidAmount: data.paidAmount,
                    payments: [...(prev.payments ?? []), data.payment],
                  }
                : null
            );
            setPayAmount("");
            setPaySwift("");
            setPayNotes("");
            loadOrders();
          } else {
            alert(data.error || "Không thể ghi nhận thanh toán.");
          }
        } finally {
          setCoordSaving(false);
        }
      },
    });
  }

  function updateItem(
    idx: number,
    field: keyof DraftItem,
    value: string | number
  ) {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "productId") {
          return {
            ...item,
            productId: String(value),
          };
        }
        return { ...item, [field]: Number(value) };
      })
    );
  }

  const draftTotal = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );

  function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!customerId || items.length === 0) {
      setFormError("Vui lòng chọn khách hàng và ít nhất 1 SKU.");
      return;
    }

    setConfirmState({
      title: "Xác nhận tạo đơn hàng mới",
      message: `Tạo đơn hàng mới với tổng giá trị ${formatUSD(draftTotal)}?`,
      confirmLabel: "Tạo đơn hàng",
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerId,
              poNumber,
              orderType,
              incoterm,
              orderDate,
              status,
              containerCount: Number(containerCount) || 1,
              notes,
              items,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setFormError(data.error || "Không thể tạo đơn hàng.");
            return;
          }
          setModalOpen(false);
          loadOrders();
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function handleDeleteOrder(order: OrderDTO) {
    setConfirmState({
      title: "Xác nhận xóa đơn hàng",
      message: `Bạn có chắc chắn muốn xóa đơn hàng "${order.orderCode}"? Thao tác này không thể hoàn tác.`,
      confirmLabel: "Xóa đơn hàng",
      variant: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/orders/${order.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          loadOrders();
        } else {
          const data = await res.json();
          alert(data.error || "Không thể xóa đơn hàng.");
        }
      },
    });
  }

  const orderStatCards: StatusStatCardItem[] = useMemo(() => {
    const total = orders.length;
    const countByStatus = (key: string) =>
      orders.filter((o) => o.status === key).length;
    const pct = (n: number) =>
      total > 0 ? `${Math.round((n / total) * 100)}% tổng đơn` : "0% tổng đơn";

    const statusStyleMap: Record<
      string,
      { icon: React.ReactNode; iconBgClass: string; accentTextClass: string }
    > = {
      QUOTED: {
        icon: <FileText className="w-5 h-5" />,
        iconBgClass: "bg-[#E0F2FE] text-[#0284C7]",
        accentTextClass: "text-[#0284C7]",
      },
      CONFIRMED: {
        icon: <CheckCircle2 className="w-5 h-5" />,
        iconBgClass: "bg-[#FFF1E8] text-[#EA6A38]",
        accentTextClass: "text-[#EA6A38]",
      },
      IN_PRODUCTION: {
        icon: <Factory className="w-5 h-5" />,
        iconBgClass: "bg-[#FEF3C7] text-[#D97706]",
        accentTextClass: "text-[#D97706]",
      },
      READY_TO_SHIP: {
        icon: <PackageCheck className="w-5 h-5" />,
        iconBgClass: "bg-[#EDE9FE] text-[#6D28D9]",
        accentTextClass: "text-[#6D28D9]",
      },
      SHIPPED: {
        icon: <Ship className="w-5 h-5" />,
        iconBgClass: "bg-[#E0F2FE] text-[#0369A1]",
        accentTextClass: "text-[#0369A1]",
      },
      COMPLETED: {
        icon: <Award className="w-5 h-5" />,
        iconBgClass: "bg-[#D1FAE5] text-[#059669]",
        accentTextClass: "text-[#059669]",
      },
    };

    return [
      {
        key: "ALL",
        label: "Tất cả đơn",
        count: total,
        subLabel: "Toàn bộ đơn hàng",
        icon: <Layers className="w-5 h-5" />,
        iconBgClass: "bg-[#E8F3F1] text-[#134E4A]",
        accentTextClass: "text-[#134E4A]",
      },
      ...ORDER_STATUS_OPTIONS.map((st) => {
        const cnt = countByStatus(st.value);
        const style = statusStyleMap[st.value] ?? statusStyleMap.QUOTED;
        return {
          key: st.value,
          label: st.label,
          count: cnt,
          subLabel: pct(cnt),
          icon: style.icon,
          iconBgClass: style.iconBgClass,
          accentTextClass: style.accentTextClass,
        };
      }),
    ];
  }, [orders]);

  const displayedOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <AppShell
      onUserChanged={(u) => {
        setCurrentUser(u);
        loadMasterData();
        loadOrders();
      }}
    >
      <div className="space-y-4">
        {/* Status Filter Stat Cards */}
        <StatusStatCardGrid
          items={orderStatCards}
          activeKey={statusFilter}
          onSelect={(key) =>
            setStatusFilter((prev) =>
              key === "ALL" ? "ALL" : prev === key ? "ALL" : key
            )
          }
          columnsClass="grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7"
        />

        {/* Search & Create Button */}
        <div className="bg-white rounded-3xl border border-[#E2EAE7] p-4 shadow-[0_2px_12px_rgba(15,45,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#8A9D98] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn ORD, số PO, tên công ty..."
              className="w-full pl-9 pr-3 py-1.5 rounded-full border border-[#DCE6E2] bg-[#F7FAF9] text-sm text-[#0F2926] placeholder:text-[#8A9D98] focus:bg-white focus:border-[#134E4A] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide text-white bg-[#EA6A38] hover:bg-[#D95A2B] shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tạo đơn hàng mới
          </button>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {displayedOrders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const pct =
              order.totalAmount > 0
                ? Math.round((order.paidAmount / order.totalAmount) * 100)
                : 0;
            const alerts = getOrderAlerts(order);
            return (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-[#E2EAE7] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8] font-mono text-[11px] font-semibold">
                      <FileText className="w-3 h-3" />
                      {order.orderCode} {order.poNumber ? `/ ${order.poNumber}` : ""}
                    </span>
                    <div className="font-bold text-slate-900 text-sm mt-1">
                      {order.customer.companyName}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.color}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {alerts.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAlertModalOrder({
                        order,
                        items: alerts.items,
                        maxLevel: alerts.maxLevel,
                      })
                    }
                    className={`w-full text-left border rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-1.5 ${
                      alerts.maxLevel === "critical"
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-amber-50 border-amber-200 text-amber-800"
                    }`}
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#DC2626]" />
                    <span>{alerts.items[0].text}</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    Thanh toán:{" "}
                    <strong className="text-slate-900">
                      {formatUSD(order.paidAmount)} / {formatUSD(order.totalAmount)} ({pct}%)
                    </strong>
                  </div>
                  <div>
                    ETD:{" "}
                    <strong>
                      {order.etd
                        ? new Date(order.etd).toLocaleDateString("vi-VN")
                        : "—"}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#EEF2F7]">
                  <button
                    type="button"
                    onClick={() => openCoordModal(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E8F3F1] text-[#134E4A]"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Điều phối &amp; Thanh toán
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(order)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop & Tablet Table */}
        <div className="hidden md:block bg-white rounded-3xl border border-[#E2EAE7] shadow-[0_2px_12px_rgba(15,45,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7FAF9] border-b border-[#E2EAE7] text-[11px] 2xl:text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Mã Đơn / PO</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Khách hàng</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Lịch SX (DK / TT)</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Thanh toán</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">ETD / ETA</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Chứng từ</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4">Trạng thái</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4 text-center">Chú ý</th>
                  <th className="py-2.5 px-2.5 2xl:py-3 2xl:px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F1] text-xs 2xl:text-sm">
                {loading && orders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Đang tải đơn hàng...
                    </td>
                  </tr>
                ) : displayedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Chưa có đơn hàng nào.
                    </td>
                  </tr>
                ) : (
                  displayedOrders.map((order, rowIdx) => {
                    const statusMeta = getOrderStatusMeta(order.status);
                    const pct =
                      order.totalAmount > 0
                        ? Math.round((order.paidAmount / order.totalAmount) * 100)
                        : 0;
                    const alerts = getOrderAlerts(order);
                    const rowTone =
                      alerts.maxLevel === "critical"
                        ? "bg-rose-100/80 hover:bg-rose-200/70"
                        : alerts.maxLevel === "warning"
                        ? "bg-amber-100/80 hover:bg-amber-200/70"
                        : "hover:bg-[#F7FAF9]";

                    return (
                      <tr key={order.id} className={`transition-colors ${rowTone}`}>
                        <td className="py-3 px-4 font-mono text-xs font-semibold whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8]">
                            <FileText className="w-3.5 h-3.5" />
                            {order.orderCode}
                          </span>
                          {order.poNumber && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {order.poNumber} • {order.containerCount} cont
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {order.customer.companyName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {order.customer.countryRegion} • {order.salesRep.name}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          <div>
                            DK:{" "}
                            {order.estProductionDate
                              ? new Date(
                                  order.estProductionDate
                                ).toLocaleDateString("vi-VN")
                              : "—"}
                          </div>
                          <div className="text-slate-500">
                            TT:{" "}
                            {order.actualProductionDate
                              ? new Date(
                                  order.actualProductionDate
                                ).toLocaleDateString("vi-VN")
                              : "Chưa xong"}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-xs font-bold text-slate-900 tabular-nums">
                            {formatUSD(order.paidAmount)} /{" "}
                            {formatUSD(order.totalAmount)} ({pct}%)
                          </div>
                          <div className="w-28 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 100 ? "bg-[#059669]" : "bg-[#134E4A]"
                              }`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          <div>
                            ETD:{" "}
                            {order.etd
                              ? new Date(order.etd).toLocaleDateString("vi-VN")
                              : "—"}
                          </div>
                          <div className="text-slate-500">
                            ETA:{" "}
                            {order.eta
                              ? new Date(order.eta).toLocaleDateString("vi-VN")
                              : "—"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          <div>{order.docsStatus || "Chưa làm"}</div>
                          {order.dhlTracking && (
                            <div className="text-[11px] font-mono text-slate-500">
                              {order.dhlTracking}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {alerts.items.length > 0 ? (
                            <div className="relative inline-flex justify-center group">
                              <button
                                type="button"
                                onClick={() =>
                                  setAlertModalOrder({
                                    order,
                                    items: alerts.items,
                                    maxLevel: alerts.maxLevel,
                                  })
                                }
                                title={alerts.items
                                  .map((a) => a.text)
                                  .join(" | ")}
                                className="p-1.5 rounded-full text-[#DC2626] hover:bg-rose-100/80 inline-flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                              >
                                <AlertCircle className="w-5 h-5" />
                              </button>
                              <div
                                className={`pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-0 z-30 w-64 whitespace-normal break-words rounded-2xl bg-[#0F2926] text-white text-left text-[11px] p-2.5 shadow-xl ${
                                  rowIdx === 0
                                    ? "top-full mt-2"
                                    : "bottom-full mb-2"
                                }`}
                              >
                                <div className="font-bold text-rose-300 mb-1">
                                  Cảnh báo ({alerts.items.length})
                                </div>
                                <ul className="space-y-1">
                                  {alerts.items.map((a, idx) => (
                                    <li key={idx} className="leading-snug">
                                      • {a.text}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openCoordModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#E8F3F1] text-[#134E4A] hover:bg-[#D5EAE5]"
                              title="Điều phối 6 bước & Thanh toán"
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                              Điều phối
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Xóa đơn hàng"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Coordination 6-Step & Payment Modal */}
      {coordOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs p-2 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#E2EAE7] w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2EAE7] bg-[#F7FAF9]">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Điều phối Đơn hàng {coordOrder.orderCode} —{" "}
                  {coordOrder.customer.companyName}
                </h2>
                <p className="text-xs text-slate-500">
                  Cập nhật 6 bước: Hợp đồng → Sản xuất → QA/QC → Thanh toán → Đóng cont (ETD/ETA) → Chứng từ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCoordOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <form onSubmit={handleSaveCoordination} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Trạng thái đơn hàng
                    </label>
                    <CustomSelect
                      value={coordForm.status}
                      onChange={(val) =>
                        setCoordForm((f) => ({
                          ...f,
                          status: val as OrderDTO["status"],
                        }))
                      }
                      options={ORDER_STATUS_OPTIONS.map((st) => ({
                        value: st.value,
                        label: st.label,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số PO khách hàng
                    </label>
                    <input
                      type="text"
                      value={coordForm.poNumber}
                      onChange={(e) =>
                        setCoordForm((f) => ({ ...f, poNumber: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số Container
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={coordForm.containerCount}
                      onChange={(e) =>
                        setCoordForm((f) => ({
                          ...f,
                          containerCount: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngày ký HĐ (PI/SC)
                    </label>
                    <CustomDatePicker
                      value={coordForm.contractDate}
                      onChange={(val) =>
                        setCoordForm((f) => ({
                          ...f,
                          contractDate: val,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Lịch SX dự kiến
                    </label>
                    <CustomDatePicker
                      value={coordForm.estProductionDate}
                      onChange={(val) =>
                        setCoordForm((f) => ({
                          ...f,
                          estProductionDate: val,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Hoàn thành SX thực tế
                    </label>
                    <CustomDatePicker
                      value={coordForm.actualProductionDate}
                      onChange={(val) =>
                        setCoordForm((f) => ({
                          ...f,
                          actualProductionDate: val,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tiến độ bao bì
                    </label>
                    <input
                      type="text"
                      value={coordForm.packagingStatus}
                      onChange={(e) =>
                        setCoordForm((f) => ({
                          ...f,
                          packagingStatus: e.target.value,
                        }))
                      }
                      placeholder="VD: Đủ bao bì / Đang in..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kiểm tra QA/QC
                    </label>
                    <input
                      type="text"
                      value={coordForm.qaQcStatus}
                      onChange={(e) =>
                        setCoordForm((f) => ({
                          ...f,
                          qaQcStatus: e.target.value,
                        }))
                      }
                      placeholder="VD: Đạt chuẩn xuất..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngày đóng hàng (Stuffing)
                    </label>
                    <CustomDatePicker
                      value={coordForm.stuffingDate}
                      onChange={(val) =>
                        setCoordForm((f) => ({
                          ...f,
                          stuffingDate: val,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngày tàu chạy (ETD)
                    </label>
                    <CustomDatePicker
                      value={coordForm.etd}
                      onChange={(val) =>
                        setCoordForm((f) => ({ ...f, etd: val }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngày tàu đến (ETA)
                    </label>
                    <CustomDatePicker
                      value={coordForm.eta}
                      onChange={(val) =>
                        setCoordForm((f) => ({ ...f, eta: val }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mã vận đơn DHL / FedEx
                    </label>
                    <input
                      type="text"
                      value={coordForm.dhlTracking}
                      onChange={(e) =>
                        setCoordForm((f) => ({
                          ...f,
                          dhlTracking: e.target.value,
                        }))
                      }
                      placeholder="VD: DHL-884920112"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tình trạng bộ chứng từ (Invoice, P/L, B/L, C/O, Health Cert)
                    </label>
                    <input
                      type="text"
                      value={coordForm.docsStatus}
                      onChange={(e) =>
                        setCoordForm((f) => ({
                          ...f,
                          docsStatus: e.target.value,
                        }))
                      }
                      placeholder="VD: B/L Telex, C/O EUR.1 xong"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={coordSaving}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-50"
                  >
                    {coordSaving ? "Đang lưu..." : "Lưu thông tin điều phối"}
                  </button>
                </div>
              </form>

              {/* Payments Section */}
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#134E4A]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Theo dõi Thanh toán &amp; Công nợ
                    </h3>
                  </div>
                  <div className="text-xs font-semibold">
                    Đã thu:{" "}
                    <span className="text-[#059669]">
                      {formatUSD(coordOrder.paidAmount)}
                    </span>{" "}
                    / Còn nợ:{" "}
                    <span className="text-rose-600">
                      {formatUSD(
                        Math.max(0, coordOrder.totalAmount - coordOrder.paidAmount)
                      )}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <CustomSelect
                    value={payType}
                    onChange={(val) =>
                      setPayType(
                        val as "DEPOSIT" | "BALANCE" | "OTHER"
                      )
                    }
                    options={[
                      { value: "DEPOSIT", label: "Đặt cọc (Deposit)" },
                      { value: "BALANCE", label: "Thanh toán nốt (Balance)" },
                      { value: "OTHER", label: "Đợt khác" },
                    ]}
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Số tiền (USD)"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Mã Swift / UNC"
                    value={paySwift}
                    onChange={(e) => setPaySwift(e.target.value)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Ghi chú"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={coordSaving || !payAmount}
                    onClick={handleAddPayment}
                    className="px-3 py-1.5 rounded bg-[#059669] text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                  >
                    + Ghi nhận tiền về
                  </button>
                </div>

                {(coordOrder.payments?.length ?? 0) > 0 && (
                  <div className="space-y-1.5">
                    {coordOrder.payments!.map((p) => (
                      <div
                        key={p.id}
                        className="text-xs flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div>
                          <span className="font-semibold text-[#134E4A]">
                            {p.paymentType}
                          </span>{" "}
                          —{" "}
                          <strong className="text-slate-900">
                            {formatUSD(p.amount)}
                          </strong>{" "}
                          {p.swiftRef && (
                            <span className="text-slate-500">
                              • Swift: {p.swiftRef}
                            </span>
                          )}
                          {p.notes && (
                            <span className="text-slate-500"> • {p.notes}</span>
                          )}
                        </div>
                        <span className="text-slate-400">
                          {p.paidDate
                            ? new Date(p.paidDate).toLocaleDateString("vi-VN")
                            : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs p-2 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tạo Đơn hàng Xuất khẩu Mới
                </h2>
                <p className="text-xs text-slate-500">
                  Mã đơn tự động sinh theo định dạng ORD-YY-XXX
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateOrder}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Khách hàng <span className="text-rose-500">*</span>
                  </label>
                  <CustomSelect
                    value={customerId}
                    onChange={(val) => setCustomerId(val)}
                    searchable
                    placeholder="-- Chọn khách hàng --"
                    options={[
                      { value: "", label: "-- Chọn khách hàng --" },
                      ...customers.map((c) => ({
                        value: c.id,
                        label: `${c.customerCode} — ${c.companyName} (${c.countryRegion})`,
                      })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Số PO khách hàng
                  </label>
                  <input
                    type="text"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    placeholder="VD: PO-910"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Loại đơn hàng
                  </label>
                  <CustomSelect
                    value={orderType}
                    onChange={(val) =>
                      setOrderType(val as "STANDARD" | "OEM")
                    }
                    options={[
                      { value: "STANDARD", label: "Standard" },
                      { value: "OEM", label: "OEM" },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Incoterms
                  </label>
                  <CustomSelect
                    value={incoterm}
                    onChange={(val) =>
                      setIncoterm(
                        val as "EXW" | "FOB" | "CFR" | "CIF"
                      )
                    }
                    options={INCOTERM_OPTIONS.map((inc) => ({
                      value: inc,
                      label: inc,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Số Container
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={containerCount}
                    onChange={(e) => setContainerCount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ngày đặt hàng
                  </label>
                  <CustomDatePicker
                    value={orderDate}
                    onChange={(val) => setOrderDate(val)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Trạng thái
                  </label>
                  <CustomSelect
                    value={status}
                    onChange={(val) =>
                      setStatus(val as OrderDTO["status"])
                    }
                    options={ORDER_STATUS_OPTIONS.map((st) => ({
                      value: st.value,
                      label: st.label,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ghi chú
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Chi tiết Mã hàng
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const p = products[0];
                      if (!p) return;
                      setItems((prev) => [
                        ...prev,
                        { productId: p.id, quantity: 500, unitPrice: 0 },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#E8F3F1] text-[#134E4A] text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm dòng
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                  >
                    <CustomSelect
                      value={item.productId}
                      onChange={(val) =>
                        updateItem(idx, "productId", val)
                      }
                      searchable
                      placeholder="Chọn sản phẩm..."
                      options={products.map((p) => ({
                        value: p.id,
                        label: `${p.sku} — ${p.name} (${p.unit})`,
                      }))}
                      className="col-span-12 sm:col-span-6"
                    />
                    <input
                      type="number"
                      step="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(idx, "quantity", e.target.value)
                      }
                      className="col-span-5 sm:col-span-2 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(idx, "unitPrice", e.target.value)
                      }
                      className="col-span-5 sm:col-span-3 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                    <div className="col-span-2 sm:col-span-1 text-right">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-end gap-4 bg-[#E8F3F1] border border-[#BFDBFE] rounded-lg px-4 py-3">
                  <span className="text-sm font-medium text-slate-700">
                    Tổng giá trị đơn hàng:
                  </span>
                  <span className="text-lg font-bold text-[#134E4A] tabular-nums">
                    {formatUSD(draftTotal)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-50"
                >
                  {saving ? "Đang tạo..." : "Lưu đơn hàng"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Order Alert Detail Dialog */}
      {alertModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2926]/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#DCE6E2] w-full max-w-md overflow-hidden">
            <div
              className={`flex items-center justify-between px-6 py-4 border-b border-[#E6EEEC] ${
                alertModalOrder.maxLevel === "critical"
                  ? "bg-rose-50"
                  : "bg-amber-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-[#DC2626] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-6 h-6" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#0F2926]">
                    Chú ý đơn hàng {alertModalOrder.order.orderCode}
                  </h3>
                  <p className="text-xs text-[#6B7C78]">
                    {alertModalOrder.order.customer.companyName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAlertModalOrder(null)}
                className="text-[#6B7C78] hover:text-[#0F2926] p-1.5 rounded-xl hover:bg-white/80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {alertModalOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm ${
                    item.level === "critical"
                      ? "bg-rose-50 border-rose-200 text-rose-800"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span className="font-medium">{item.text}</span>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E6EEEC] bg-[#F7FAF9] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = alertModalOrder.order;
                  setAlertModalOrder(null);
                  openCoordModal(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] transition-colors"
              >
                Mở Điều phối 6 bước
              </button>
              <button
                type="button"
                onClick={() => setAlertModalOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5E5A] bg-white border border-[#DCE6E2] hover:bg-[#EEF3F1] transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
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
    </AppShell>
  );
}
