import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TanNhienExport-CRM — Quản lý Kinh doanh Xuất khẩu",
  description:
    "Hệ thống quản lý khách hàng xuất khẩu (CRM Pipeline), danh mục sản phẩm, đơn hàng và báo cáo doanh thu.",
  icons: {
    icon: "/logo.png",
  },
};

const themeInitScript = `(function(){try{if(localStorage.getItem("tannhien_theme")==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-[#EEF3F1] dark:bg-[#0B1413] text-[#0F2926] dark:text-[#E6F1EE] font-sans">
        {children}
      </body>
    </html>
  );
}
