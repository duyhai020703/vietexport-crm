"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  Package,
  Plus,
  Scale,
  ShoppingCart,
} from "lucide-react";
import type { OrderDTO } from "@/types/crm";
import {
  calculateKg,
  formatNumber,
  formatUSD,
  getOrderStatusMeta,
} from "@/lib/constants";

interface CustomerOrdersTabProps {
  customerId: string;
  customerName?: string;
  customerCountry: string;
  onOrderChanged?: () => void;
  onCountChange?: (count: number) => void;
}

export default function CustomerOrdersTab({
  customerId,
  customerCountry,
  onCountChange,
}: CustomerOrdersTabProps) {
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const res = await fetch(
        `/api/orders?customerId=${encodeURIComponent(customerId)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setListError(data.error || "Không thể tải danh sách đơn hàng.");
        return;
      }
      const list: OrderDTO[] = data.orders ?? [];
      setOrders(list);
      onCountChange?.(list.length);
    } catch {
      setListError("Lỗi kết nối khi tải đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, [customerId, onCountChange]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const totalOrdersValue = orders.reduce((s, o) => s + o.totalAmount, 0);
  const totalPaidValue = orders.reduce((s, o) => s + o.paidAmount, 0);

  return (
    <div className="space-y-4">
      {/* Top summary & Link to Orders page */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F7FAF9] border border-[#E2EAE7] rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <div>
            <span className="text-slate-500">Tổng số đơn:</span>{" "}
            <strong className="text-slate-900">{orders.length}</strong>
          </div>
          <div>
            <span className="text-slate-500">Tổng giá trị:</span>{" "}
            <strong className="text-[#134E4A] tabular-nums">
              {formatUSD(totalOrdersValue)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Đã thu:</span>{" "}
            <strong className="text-[#059669] tabular-nums">
              {formatUSD(totalPaidValue)}
            </strong>
          </div>
        </div>

        <Link
          href={`/orders?createForCustomerId=${encodeURIComponent(customerId)}`}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#EA6A38] hover:bg-[#D95A2B] shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tạo đơn ở trang Đơn hàng
        </Link>
      </div>

      {listError && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">
          Đang tải danh sách đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[#DCE6E2] rounded-2xl bg-[#F7FAF9]/60 space-y-2.5">
          <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-500">
            Khách hàng này chưa có đơn hàng nào.
          </p>
          <Link
            href={`/orders?createForCustomerId=${encodeURIComponent(customerId)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#134E4A] bg-[#E8F3F1] hover:bg-[#D5EAE5] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tạo đơn hàng ở trang Đơn hàng
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const pct =
              order.totalAmount > 0
                ? Math.round((order.paidAmount / order.totalAmount) * 100)
                : 0;
            const orderLink = `/orders?editId=${encodeURIComponent(
              order.id
            )}&search=${encodeURIComponent(order.orderCode)}`;

            return (
              <div
                key={order.id}
                className="bg-white border border-[#E2EAE7] rounded-2xl p-3.5 space-y-2.5 shadow-[0_1px_4px_rgba(15,45,42,0.03)] hover:border-[#C6DDD8] transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={orderLink}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8F3F1] text-[#134E4A] border border-[#C6DDD8] font-mono text-xs font-semibold hover:bg-[#D5EAE5] transition-colors"
                      title="Mở chi tiết đơn ở trang Đơn hàng"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {order.orderCode}
                    </Link>
                    {order.poNumber && (
                      <span className="text-xs font-medium text-slate-600">
                        PO: {order.poNumber}
                      </span>
                    )}
                    {order.productionOrderNo && (
                      <span className="text-xs font-medium text-slate-600">
                        LSX: {order.productionOrderNo}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {order.orderType} • {order.incoterm} •{" "}
                      {order.containerType || `${order.containerCount} cont`}
                    </span>
                    {order.status === "COMPLETED" && order.paymentStatus && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        TT: {order.paymentStatus}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.color}`}
                    >
                      {statusMeta.label}
                    </span>
                    <Link
                      href={orderLink}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold text-[#134E4A] bg-[#E8F3F1] hover:bg-[#D5EAE5] transition-colors"
                      title="Cập nhật / Điều phối ở trang Đơn hàng"
                    >
                      <span>Mở ở Đơn hàng</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Items summary */}
                <div className="bg-[#F7FAF9] rounded-xl px-3 py-2 border border-[#EEF3F1] space-y-2">
                  {order.items.map((it, i) => {
                    const spec = it.specification ?? it.product?.specification;
                    const cat = it.category ?? it.product?.category;
                    const unit = it.unit ?? it.product?.unit ?? "Thùng";
                    const computedKg =
                      it.weightKg ??
                      (it.product
                        ? calculateKg(
                            it.product.netWeightGrams,
                            it.product.packsPerCarton,
                            it.quantity
                          )
                        : null);
                    const delivery = it.deliveryDate ?? order.etd;

                    return (
                      <div
                        key={it.id ?? i}
                        className="text-xs text-slate-700 pb-1.5 last:pb-0 border-b last:border-b-0 border-slate-200/70 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <Package className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-900">
                              {it.product?.name}
                            </span>
                            <span className="font-mono text-[11px] text-[#134E4A]">
                              ({it.product?.sku ?? "SKU"})
                            </span>
                            {cat && (
                              <span className="px-1.5 py-0.5 rounded bg-[#E8F3F1] text-[#134E4A] text-[10px] font-semibold">
                                {cat}
                              </span>
                            )}
                          </span>
                          <div className="text-right shrink-0 tabular-nums">
                            <span className="font-bold text-slate-900">
                              {formatUSD(it.subtotal)}
                            </span>
                            {it.exchangeRate && it.exchangeRate > 0 && (
                              <span className="block text-[11px] font-semibold text-[#EA6A38]">
                                {formatNumber(
                                  Math.round(it.subtotal * it.exchangeRate)
                                )}{" "}
                                đ (Tỉ giá {formatNumber(it.exchangeRate)})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 pl-5">
                          {spec && <span>Quy cách: {spec}</span>}
                          <span>
                            SL:{" "}
                            <strong className="text-slate-700">
                              {formatNumber(it.quantity)} {unit}
                            </strong>
                          </span>
                          {computedKg !== null && computedKg > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Scale className="w-3 h-3" />
                              {formatNumber(computedKg)} kg
                            </span>
                          )}
                          {(it.market ||
                            order.customer?.countryRegion ||
                            customerCountry) && (
                            <span className="inline-flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              {it.market ||
                                order.customer?.countryRegion ||
                                customerCountry}
                            </span>
                          )}
                          {delivery && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Giao:{" "}
                              {new Date(delivery).toLocaleDateString("vi-VN")}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      Ngày đặt:{" "}
                      <strong>
                        {new Date(order.orderDate).toLocaleDateString("vi-VN")}
                      </strong>
                    </span>
                    {order.etd && (
                      <span>
                        ETD:{" "}
                        <strong>
                          {new Date(order.etd).toLocaleDateString("vi-VN")}
                        </strong>
                      </span>
                    )}
                    {order.eta && (
                      <span>
                        ETA:{" "}
                        <strong>
                          {new Date(order.eta).toLocaleDateString("vi-VN")}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="font-semibold text-slate-800 tabular-nums">
                    Đã thu:{" "}
                    <span className="text-[#059669]">
                      {formatUSD(order.paidAmount)}
                    </span>{" "}
                    / {formatUSD(order.totalAmount)} ({pct}%)
                  </div>
                </div>

                {order.notes && (
                  <div className="text-xs text-slate-500 italic">
                    Ghi chú: {order.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
