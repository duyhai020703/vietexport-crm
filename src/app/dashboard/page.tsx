"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  DollarSign,
  Download,
  Printer,
  Scale,
  Ship,
  WalletCards,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CustomSelect from "@/components/ui/CustomSelect";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import type { UserDTO } from "@/types/crm";
import { formatNumber, formatUSD } from "@/lib/constants";

interface DashboardData {
  kpis: {
    newCustomersCount: number;
    totalCustomersCount: number;
    wonCustomersCount: number;
    conversionRate: number;
    monthlyRevenue: number;
    monthlyOrdersCount: number;
    totalTons: number;
    totalContainers: number;
    totalUnpaidDebt: number;
  };
  skuStats: {
    productId: string;
    sku: string;
    name: string;
    unit: string;
    totalQuantity: number;
    totalTons: number;
    totalRevenue: number;
    orderCount: number;
  }[];
  countryRanking: {
    countryRegion: string;
    orderCount: number;
    totalTons: number;
    totalRevenue: number;
    sharePercent: number;
  }[];
  pipelineDistribution: {
    stage: string;
    label: string;
    viLabel: string;
    count: number;
  }[];
  lostReasonDistribution: {
    reason: string;
    count: number;
  }[];
}

const PIE_COLORS = [
  "#EA6A38",
  "#134E4A",
  "#0D9488",
  "#F59E0B",
  "#E11D48",
  "#64748B",
];

export default function DashboardPage() {
  const [month, setMonth] = useState(11);
  const [year, setYear] = useState(2026);
  const [salesRepId, setSalesRepId] = useState("ALL");
  const [dateMode, setDateMode] = useState<"ORDER_DATE" | "ETD">("ORDER_DATE");
  const [orderType, setOrderType] = useState<"ALL" | "STANDARD" | "OEM">("ALL");

  useEffect(() => {
    const now = new Date();
    setMonth(now.getMonth() + 1);
    setYear(now.getFullYear());
  }, []);

  const [users, setUsers] = useState<UserDTO[]>([]);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    const json = await res.json();
    if (res.ok) {
      setUsers(json.users ?? []);
      setCurrentUser(json.currentUser ?? null);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        month: String(month),
        year: String(year),
        salesRepId,
        dateMode,
        orderType,
      });
      const res = await fetch(`/api/dashboard?${params.toString()}`);
      const json = await res.json();
      if (res.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, [month, year, salesRepId, dateMode, orderType]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["SKU", "Ten San Pham", "So Thung", "San Luong (Tan)", "Doanh Thu (USD)"],
      ...data.skuStats.map((s) => [
        s.sku,
        `"${s.name}"`,
        String(s.totalQuantity),
        String(s.totalTons),
        String(s.totalRevenue),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BaoCao_XuatKhau_T${month}_${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const isManagerOrAdmin =
    currentUser?.role === "ADMIN" ||
    currentUser?.role === "MANAGER" ||
    currentUser?.role === "SALES_ADMIN";

  return (
    <AppShell
      onUserChanged={(u) => {
        setCurrentUser(u);
        setSalesRepId("ALL");
        loadDashboard();
      }}
    >
      <div className="space-y-3.5 sm:space-y-5">
        {/* Header & Filters */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E2EAE7] p-3.5 sm:p-5 shadow-[0_2px_12px_rgba(15,45,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 rounded-full bg-[#EA6A38] shrink-0" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#0F2926]">
                Báo cáo Tổng hợp &amp; Phân tích Xuất khẩu
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7C78]">
                Tự động quy đổi Sản lượng Tấn (MT), số Container, Công nợ và Xếp hạng Thị trường / SKU
              </p>
            </div>
          </div>

          <div
            data-tour="dashboard-filters"
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto"
          >
            <CustomSelect
              value={dateMode}
              onChange={(v) => setDateMode(v as "ORDER_DATE" | "ETD")}
              options={[
                { value: "ORDER_DATE", label: "Mốc: Ngày ký HĐ (KPI Sale)" },
                { value: "ETD", label: "Mốc: Ngày tàu chạy (ETD)" },
              ]}
              className="col-span-2 sm:col-span-1 sm:w-56"
            />

            <CustomSelect
              value={String(month)}
              onChange={(v) => setMonth(Number(v))}
              options={Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
                value: String(m),
                label: `Tháng ${m}`,
              }))}
              className="sm:w-28"
            />

            <CustomSelect
              value={String(year)}
              onChange={(v) => setYear(Number(v))}
              options={[year - 1, year, year + 1].map((y) => ({
                value: String(y),
                label: `Năm ${y}`,
              }))}
              className="sm:w-28"
            />

            <CustomSelect
              value={orderType}
              onChange={(v) => setOrderType(v as "ALL" | "STANDARD" | "OEM")}
              options={[
                { value: "ALL", label: "Standard & OEM" },
                { value: "STANDARD", label: "Chỉ Standard" },
                { value: "OEM", label: "Chỉ OEM" },
              ]}
              className="sm:w-40"
            />

            {isManagerOrAdmin && (
              <CustomSelect
                value={salesRepId}
                onChange={(v) => setSalesRepId(v)}
                options={[
                  { value: "ALL", label: "Tất cả Sale" },
                  ...users.map((u) => ({ value: u.id, label: u.name })),
                ]}
                className="sm:w-44"
              />
            )}

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F7FAF9] border border-[#DCE6E2] text-[#0F2926] hover:bg-[#EEF3F1] transition-colors"
            >
              <Download className="w-4 h-4 text-[#134E4A]" />
              Excel/CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#134E4A] text-white hover:bg-[#0F3F3C] shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              PDF
            </button>
          </div>
        </div>

        {/* 4 BRD KPI Cards */}
        <div
          data-tour="dashboard-kpis"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4"
        >
          <div
            style={{ animationDelay: "0ms" }}
            className="animate-crm-stagger bg-[#EA6A38] text-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_rgba(234,106,56,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(234,106,56,0.28)] cursor-default"
          >
            <div className="flex items-center justify-between gap-1.5 text-orange-100 text-[10px] sm:text-xs font-semibold mb-1.5 sm:mb-2.5">
              <span className="truncate">DOANH THU (T{month}/{year})</span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              </span>
            </div>
            <div className="text-lg sm:text-2xl 2xl:text-3xl font-bold text-white tabular-nums">
              {loading ? (
                "..."
              ) : (
                <AnimatedNumber
                  value={data?.kpis.monthlyRevenue ?? 0}
                  formatter={(v) => formatUSD(Math.round(v))}
                />
              )}
            </div>
            <div className="text-[11px] sm:text-xs text-orange-100 mt-1 sm:mt-1.5 line-clamp-1">
              Tỷ lệ chốt CRM: {data?.kpis.conversionRate ?? 0}% ({data?.kpis.wonCustomersCount ?? 0} Won)
            </div>
          </div>

          <div
            style={{ animationDelay: "55ms" }}
            className="animate-crm-stagger bg-white rounded-2xl sm:rounded-3xl border border-[#E2EAE7] p-3.5 sm:p-5 shadow-[0_2px_12px_rgba(15,45,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,45,42,0.08)] hover:border-[#C6DDD8] cursor-default"
          >
            <div className="flex items-center justify-between gap-1.5 text-[#6B7C78] text-[10px] sm:text-xs font-semibold mb-1.5 sm:mb-2.5">
              <span className="truncate">SẢN LƯỢNG (MT)</span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#E6F7F0] flex items-center justify-center shrink-0">
                <Scale className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D8A57]" />
              </span>
            </div>
            <div className="text-lg sm:text-2xl 2xl:text-3xl font-bold text-[#0F2926] tabular-nums">
              {loading ? (
                "..."
              ) : (
                <AnimatedNumber
                  value={data?.kpis.totalTons ?? 0}
                  formatter={(v) => `${formatNumber(Number(v.toFixed(1)))} Tấn`}
                />
              )}
            </div>
            <div className="text-[11px] sm:text-xs text-[#6B7C78] mt-1 sm:mt-1.5 line-clamp-1">
              Quy đổi từ Net Weight × Số gói/thùng
            </div>
          </div>

          <div
            style={{ animationDelay: "110ms" }}
            className="animate-crm-stagger bg-white rounded-2xl sm:rounded-3xl border border-[#E2EAE7] p-3.5 sm:p-5 shadow-[0_2px_12px_rgba(15,45,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,45,42,0.08)] hover:border-[#C6DDD8] cursor-default"
          >
            <div className="flex items-center justify-between gap-1.5 text-[#6B7C78] text-[10px] sm:text-xs font-semibold mb-1.5 sm:mb-2.5">
              <span className="truncate">ĐƠN / CONTAINER</span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#E8F3F1] flex items-center justify-center shrink-0">
                <Ship className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#134E4A]" />
              </span>
            </div>
            <div className="text-lg sm:text-2xl 2xl:text-3xl font-bold text-[#0F2926] tabular-nums">
              {loading ? (
                "..."
              ) : (
                <>
                  <AnimatedNumber value={data?.kpis.monthlyOrdersCount ?? 0} /> đơn /{" "}
                  <AnimatedNumber value={data?.kpis.totalContainers ?? 0} /> cont
                </>
              )}
            </div>
            <div className="text-[11px] sm:text-xs text-[#6B7C78] mt-1 sm:mt-1.5 line-clamp-1">
              Khách mới tháng {month}: {data?.kpis.newCustomersCount ?? 0}
            </div>
          </div>

          <div
            style={{ animationDelay: "165ms" }}
            className="animate-crm-stagger bg-white rounded-2xl sm:rounded-3xl border border-[#E2EAE7] p-3.5 sm:p-5 shadow-[0_2px_12px_rgba(15,45,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,45,42,0.08)] hover:border-[#C6DDD8] cursor-default"
          >
            <div className="flex items-center justify-between gap-1.5 text-[#6B7C78] text-[10px] sm:text-xs font-semibold mb-1.5 sm:mb-2.5">
              <span className="truncate">CÔNG NỢ CHƯA THU</span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFF1E8] flex items-center justify-center shrink-0">
                <WalletCards className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#EA6A38]" />
              </span>
            </div>
            <div className="text-lg sm:text-2xl 2xl:text-3xl font-bold text-[#D95A2B] tabular-nums">
              {loading ? (
                "..."
              ) : (
                <AnimatedNumber
                  value={data?.kpis.totalUnpaidDebt ?? 0}
                  formatter={(v) => formatUSD(Math.round(v))}
                />
              )}
            </div>
            <div className="text-[11px] sm:text-xs text-[#6B7C78] mt-1 sm:mt-1.5 line-clamp-1">
              Tổng công nợ còn lại các đơn đang chạy
            </div>
          </div>
        </div>

        {/* SKU Ranking & Country Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2EAE7] shadow-[0_2px_12px_rgba(15,45,42,0.04)] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#E6EEEC]">
              <h2 className="text-base font-bold text-[#0F2926]">
                Xếp hạng Mã hàng (SKU) bán chạy nhất
              </h2>
              <p className="text-xs text-[#6B7C78]">
                Số thùng, Sản lượng quy đổi (Tấn) và Doanh thu trong tháng {month}/{year}
              </p>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7FAF9] border-b border-[#E6EEEC] text-xs font-semibold text-[#6B7C78] uppercase">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Tên sản phẩm</th>
                    <th className="py-3 px-4 text-right">Số thùng</th>
                    <th className="py-3 px-4 text-right">Sản lượng (Tấn)</th>
                    <th className="py-3 px-4 text-right">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F1] text-sm">
                  {!data || data.skuStats.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-[#6B7C78] text-sm"
                      >
                        Không có dữ liệu xuất khẩu trong tháng {month}/{year}.
                      </td>
                    </tr>
                  ) : (
                    data.skuStats.map((row) => (
                      <tr key={row.productId} className="hover:bg-[#F7FAF9]">
                        <td className="py-3 px-4 font-mono text-xs font-semibold whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8]">
                            {row.sku}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F2926]">
                          {row.name}
                        </td>
                        <td className="py-3 px-4 text-right text-[#4B5E5A] whitespace-nowrap tabular-nums">
                          {formatNumber(row.totalQuantity)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#0F2926] whitespace-nowrap tabular-nums">
                          {formatNumber(row.totalTons)} Tấn
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#0D8A57] whitespace-nowrap tabular-nums">
                          {formatUSD(row.totalRevenue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E2EAE7] shadow-[0_2px_12px_rgba(15,45,42,0.04)] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#E6EEEC]">
              <h2 className="text-base font-bold text-[#0F2926]">
                Xếp hạng Thị trường theo Quốc gia
              </h2>
              <p className="text-xs text-[#6B7C78]">
                Thống kê số đơn, sản lượng Tấn và tỷ trọng doanh thu
              </p>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7FAF9] border-b border-[#E6EEEC] text-xs font-semibold text-[#6B7C78] uppercase">
                    <th className="py-3 px-4">Thị trường</th>
                    <th className="py-3 px-4 text-right">Đơn</th>
                    <th className="py-3 px-4 text-right">Tấn</th>
                    <th className="py-3 px-4 text-right">Doanh thu (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F1] text-sm">
                  {!data || data.countryRanking.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-[#6B7C78] text-sm"
                      >
                        Chưa có đơn hàng trong kỳ.
                      </td>
                    </tr>
                  ) : (
                    data.countryRanking.map((c) => (
                      <tr key={c.countryRegion} className="hover:bg-[#F7FAF9]">
                        <td className="py-3 px-4 font-semibold text-[#0F2926]">
                          {c.countryRegion}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {c.orderCount}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatNumber(c.totalTons)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#EA6A38] whitespace-nowrap tabular-nums">
                          {formatUSD(c.totalRevenue)} ({c.sharePercent}%)
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pipeline & Lost Reason Pie Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2EAE7] p-6 shadow-[0_2px_12px_rgba(15,45,42,0.04)]">
            <h2 className="text-base font-bold text-[#0F2926] mb-1">
              Phân bổ Khách hàng theo 5 giai đoạn Pipeline
            </h2>
            <p className="text-xs text-[#6B7C78] mb-4">
              Theo dõi chuyển đổi phễu bán hàng
            </p>
            <div className="h-[260px] w-full">
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.pipelineDistribution}
                    margin={{ top: 10, right: 10, left: 0, bottom: 35 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6EEEC" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#4B5E5A" }}
                      angle={-22}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#4B5E5A" }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Số khách hàng"
                      fill="#EA6A38"
                      radius={[12, 12, 12, 12]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E2EAE7] p-6 shadow-[0_2px_12px_rgba(15,45,42,0.04)]">
            <h2 className="text-base font-bold text-[#0F2926] mb-1">
              Phân tích Lý do Trượt đơn (Lost Reason)
            </h2>
            <p className="text-xs text-[#6B7C78] mb-4">
              Tổng hợp lý do khách hàng từ chối phục vụ nghiên cứu thị trường
            </p>
            <div className="h-[260px] w-full flex items-center">
              {data && data.lostReasonDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.lostReasonDistribution}
                      dataKey="count"
                      nameKey="reason"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      {data.lostReasonDistribution.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full text-center text-sm text-slate-400">
                  Chưa có dữ liệu khách Lost
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
