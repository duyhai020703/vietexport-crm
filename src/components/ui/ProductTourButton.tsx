"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { HelpCircle } from "lucide-react";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

interface CandidateStep {
  selector?: string;
  title: string;
  description: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
}

function isElementVisible(selector: string): boolean {
  const el = document.querySelector(selector);
  if (!el) return false;
  return el.getClientRects().length > 0;
}

function getRouteSteps(pathname: string): CandidateStep[] {
  const commonNav: CandidateStep[] = [
    {
      selector: '[data-tour="sidebar-nav"]',
      title: "Thanh điều hướng chính",
      description:
        "Chuyển nhanh giữa Khách hàng (CRM), Báo giá & Specs, Đơn hàng, Sản phẩm, Báo cáo Tháng và Nhân sự.",
      side: "right",
      align: "start",
    },
    {
      selector: '[data-tour="mobile-nav"]',
      title: "Thanh điều hướng nhanh",
      description:
        "Vuốt ngang để chuyển nhanh giữa các phân hệ CRM trên điện thoại và máy tính bảng.",
      side: "bottom",
      align: "start",
    },
  ];

  const pageSpecific: CandidateStep[] = [];

  if (pathname === "/") {
    pageSpecific.push(
      {
        selector: '[data-tour="customer-tabs"]',
        title: "Phân tách Khách mới & Khách cũ",
        description:
          "Theo dõi riêng nhóm Khách mới tiềm năng và nhóm Khách cũ đã phát sinh đơn hàng.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="customer-stats"]',
        title: "Thẻ lọc nhanh theo trạng thái",
        description:
          "Bấm vào từng thẻ để lọc nhanh danh sách theo giai đoạn tiếp cận, báo giá, đàm phán hoặc trạng thái khách cũ.",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="customer-filters"]',
        title: "Tìm kiếm & Lọc đa chiều",
        description:
          "Tìm theo tên công ty, mã CUS, PIC, email và lọc theo Quốc gia, Cảng đến, Phân loại hoặc Sale phụ trách.",
        side: "bottom",
        align: "start",
      },
      {
        selector: '[data-tour="customer-add"]',
        title: "Thêm khách hàng mới",
        description:
          "Tạo hồ sơ khách hàng mới kèm cảnh báo trùng lặp công ty và quản lý nhiều người liên hệ (PIC).",
        side: "bottom",
        align: "end",
      }
    );
  } else if (pathname.startsWith("/orders")) {
    pageSpecific.push(
      {
        selector: '[data-tour="order-stats"]',
        title: "Theo dõi tiến độ đơn hàng",
        description:
          "Xem nhanh số lượng đơn ở từng chặng từ Báo giá, Xác nhận, Sản xuất đến Đã xuất tàu và Hoàn tất.",
        side: "bottom",
        align: "center",
      },
      {
        selector: '[data-tour="order-toolbar"]',
        title: "Tìm kiếm & Tạo đơn hàng",
        description:
          "Tìm theo mã ORD, số PO, tên công ty hoặc tạo đơn hàng mới với tính toán tự động trọng lượng & công nợ.",
        side: "bottom",
        align: "start",
      }
    );
  } else if (pathname.startsWith("/dashboard")) {
    pageSpecific.push(
      {
        selector: '[data-tour="dashboard-filters"]',
        title: "Bộ lọc kỳ báo cáo & Xuất file",
        description:
          "Chọn mốc tính theo Ngày ký HĐ hoặc ETD, lọc theo tháng/năm/Sale và xuất Excel/CSV hoặc in PDF.",
        side: "bottom",
        align: "end",
      },
      {
        selector: '[data-tour="dashboard-kpis"]',
        title: "4 chỉ số KPI xuất khẩu cốt lõi",
        description:
          "Theo dõi Doanh thu, Sản lượng quy đổi Tấn (MT), Số đơn/Container và Tổng công nợ chưa thu.",
        side: "bottom",
        align: "center",
      }
    );
  } else if (pathname.startsWith("/quotations")) {
    pageSpecific.push(
      {
        selector: '[data-tour="quotation-actions"]',
        title: "Tạo báo giá & Kiểm tra Specs",
        description:
          "Lập báo giá theo phiên bản (v1, v2...), kiểm tra specs OEM và in PDF gửi khách hàng.",
        side: "bottom",
        align: "end",
      },
      {
        selector: '[data-tour="quotation-filters"]',
        title: "Lọc trạng thái phê duyệt",
        description:
          "Tìm mã QT, công ty hoặc lọc các báo giá đang chờ Trưởng phòng phê duyệt.",
        side: "bottom",
        align: "start",
      }
    );
  } else if (pathname.startsWith("/products")) {
    pageSpecific.push(
      {
        selector: '[data-tour="product-actions"]',
        title: "Import Excel & Quản lý SKU",
        description:
          "Tải file mẫu Excel để import hàng loạt mã hàng hoặc thêm trực tiếp SKU mới vào thư viện.",
        side: "bottom",
        align: "end",
      },
      {
        selector: '[data-tour="product-filters"]',
        title: "Tra cứu sản phẩm chuẩn",
        description:
          "Tìm nhanh theo mã SKU, tên sản phẩm, quy cách đóng gói và phân loại hàng.",
        side: "bottom",
        align: "start",
      }
    );
  }

  const tail: CandidateStep[] = [
    {
      selector: '[data-tour="theme-toggle"]',
      title: "Chuyển chế độ Sáng / Tối",
      description:
        "Bật tắt Dark Mode với hiệu ứng lan tỏa mượt mà để làm việc thoải mái cả ngày lẫn đêm.",
      side: "bottom",
      align: "end",
    },
    {
      selector: '[data-tour="user-pill"]',
      title: "Thông tin tài khoản",
      description:
        "Hiển thị tên và vai trò hiện tại của bạn trong hệ thống phân quyền nội bộ.",
      side: "bottom",
      align: "end",
    },
  ];

  return [...commonNav, ...pageSpecific, ...tail];
}

export function ProductTourButton() {
  const pathname = usePathname();

  function startTour() {
    const candidates = getRouteSteps(pathname);
    const steps: DriveStep[] = candidates
      .filter((step) => !step.selector || isElementVisible(step.selector))
      .map((step) => ({
        element: step.selector,
        popover: {
          title: step.title,
          description: step.description,
          side: step.side,
          align: step.align,
        },
      }));

    if (steps.length === 0) return;

    const driverObj = driver({
      showProgress: true,
      animate: true,
      smoothScroll: true,
      allowClose: true,
      overlayOpacity: 0.55,
      stagePadding: 6,
      stageRadius: 14,
      popoverClass: "tannhien-driver-popover",
      nextBtnText: "Tiếp theo →",
      prevBtnText: "← Quay lại",
      doneBtnText: "Hoàn tất",
      progressText: "Bước {{current}} / {{total}}",
      steps,
    });

    driverObj.drive();
  }

  return (
    <button
      type="button"
      onClick={startTour}
      title="Hướng dẫn sử dụng (Tour)"
      aria-label="Mở hướng dẫn sử dụng"
      className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-white dark:bg-[#182725] border border-[#DCE6E2] dark:border-[#2A3F3B] inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E4A] dark:text-[#5EEAD4] hover:border-[#134E4A]/40 dark:hover:border-[#3D5C56] transition-colors shadow-2xs"
    >
      <HelpCircle className="w-4 h-4 shrink-0" />
      <span className="hidden md:inline">Hướng dẫn</span>
    </button>
  );
}

