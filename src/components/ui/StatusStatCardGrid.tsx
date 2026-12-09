"use client";

import React from "react";
import { TrendingUp } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";

export interface StatusStatCardItem {
  key: string;
  label: string;
  count: number;
  subLabel: string;
  icon: React.ReactNode;
  iconBgClass: string;
  accentTextClass?: string;
}

interface StatusStatCardGridProps {
  items: StatusStatCardItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  columnsClass?: string;
}

export default function StatusStatCardGrid({
  items,
  activeKey,
  onSelect,
  columnsClass = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
}: StatusStatCardGridProps) {
  return (
    <div className={`grid ${columnsClass} gap-2 sm:gap-2.5 2xl:gap-3`}>
      {items.map((item, idx) => {
        const isActive = activeKey === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            style={{ animationDelay: `${idx * 40}ms` }}
            className={`animate-crm-stagger group rounded-2xl border px-2.5 py-2 sm:px-3 sm:py-2 2xl:p-3.5 text-left transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(15,45,42,0.08)] active:scale-[0.98] ${
              isActive
                ? "bg-[#F7FAF9] border-[#134E4A] ring-2 ring-[#134E4A]/15 shadow-[0_4px_14px_rgba(19,78,74,0.08)]"
                : "bg-white border-[#E2EAE7] shadow-[0_2px_8px_rgba(15,45,42,0.03)] hover:border-[#C6DDD8]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] 2xl:text-xs font-medium text-[#6B7C78] truncate">
                  {item.label}
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <AnimatedNumber
                    value={item.count}
                    className="text-lg 2xl:text-2xl font-bold text-[#0F2926] tabular-nums leading-none"
                  />
                  <span
                    className={`text-[10px] 2xl:hidden truncate ${
                      isActive
                        ? "text-[#134E4A] font-semibold"
                        : "text-[#6B7C78]"
                    }`}
                  >
                    {isActive ? "Đang lọc" : item.subLabel}
                  </span>
                </div>
              </div>
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 2xl:w-10 2xl:h-10 rounded-xl 2xl:rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${item.iconBgClass}`}
              >
                {item.icon}
              </div>
            </div>

            <div className="hidden 2xl:flex mt-2.5 items-center gap-1.5 text-[11px] font-medium truncate">
              <TrendingUp
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive
                    ? "text-[#134E4A]"
                    : item.accentTextClass ?? "text-[#0D8A57]"
                }`}
              />
              <span
                className={
                  isActive
                    ? "text-[#134E4A] font-semibold"
                    : "text-[#6B7C78]"
                }
              >
                {isActive ? "Đang lọc" : item.subLabel}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

