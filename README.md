# TanNhienExport-CRM (`vietexport-crm`)

Hệ thống **Quản trị Kinh doanh Xuất khẩu B2B (Export CRM)** dành cho đội ngũ Kinh doanh Quốc tế, Sales Admin và Ban Quản lý — hỗ trợ quản lý vòng đời khách hàng từ lúc tiếp cận đến báo giá, chốt đơn, điều phối sản xuất, theo dõi lịch tàu (ETD/ETA), công nợ và báo cáo tổng hợp theo tháng.

---

## Tính năng chính

### 1. Khách hàng CRM (`/`)
- Tách biệt rõ **Khách mới (Tiềm năng)** và **Khách cũ (Đã mua)** với thanh chuyển tab mượt và thẻ lọc nhanh theo trạng thái (`Mới tiếp cận`, `Đã báo giá`, `Đang đàm phán`, `Thất bại`, `Đang hoạt động`, `Báo giá lại`, `Ngủ đông`, `Ngừng hợp tác`).
- Tìm kiếm & lọc đa chiều theo tên công ty, mã `CUS`, PIC, email, Quốc gia, Cảng đến, Phân loại kênh và Sale phụ trách.
- Cảnh báo trùng lặp tên công ty khi tạo mới, quản lý nhiều người liên hệ (PIC), nhật ký tương tác và lịch sử chuyển giai đoạn.
- Xem nhanh danh sách đơn hàng của từng khách và điều hướng trực tiếp sang trang Đơn hàng.

### 2. Báo giá & Kiểm tra Quy cách (`/quotations`)
- Quản lý báo giá theo phiên bản (`v1`, `v2`, ...) cho cả đơn **Standard** và **OEM**.
- Theo dõi quy trình **Check Specs OEM**, biên lợi nhuận và luồng phê duyệt của Trưởng phòng / Admin.
- Hỗ trợ in / xuất PDF báo giá.

### 3. Đơn hàng & Điều phối Xuất khẩu (`/orders`)
- Quản lý đơn hàng chi tiết theo từng mã hàng (SKU), tự động quy đổi trọng lượng (kg / Tấn MT) và tổng giá trị đơn.
- **Điều phối 6 bước & Logistics**: Số PO, ngày ký HĐ, lịch sản xuất dự kiến / thực tế, tình trạng bao bì, QA/QC, ngày đóng hàng, **ETD / ETA**, chứng từ và mã vận đơn DHL.
- **Cột Chú ý & Cảnh báo tự động**: Tô màu dòng theo mức độ cảnh báo (ví dụ sắp ETD 1 ngày, quá hạn ETD, chưa xong chứng từ/sản xuất), hover xem tooltip hoặc bấm mở hộp thoại chi tiết.
- Ghi nhận **thanh toán theo từng đợt** (Deposit, Balance, Swift Ref) và tự động tính công nợ còn lại.

### 4. Thư viện Sản phẩm Chuẩn (`/products`)
- Quản lý danh mục SKU, phân loại, Net Weight, quy cách đóng thùng, CBM, định mức Container 20ft/40HC và giá bán.
- Hỗ trợ tải file Excel mẫu và **Import hàng loạt từ Excel/CSV** (`xlsx`).

### 5. Báo cáo Tháng & Phân tích Xuất khẩu (`/dashboard`)
- 4 chỉ số KPI cốt lõi có hiệu ứng đếm số mượt: **Tổng doanh thu**, **Tổng sản lượng (Tấn / MT)**, **Số đơn / Container**, và **Tổng công nợ chưa thu**.
- Lọc theo mốc **Ngày ký HĐ (KPI Sale)** hoặc **Ngày tàu chạy (ETD)**, theo tháng/năm, loại đơn (`Standard` / `OEM`) và từng Sale.
- Xếp hạng SKU bán chạy, Thị trường / Quốc gia và xuất báo cáo **Excel/CSV** hoặc in **PDF**.

### 6. Nhân sự & Bảo mật (`/users`, `/login`, `/change-password`)
- Phân quyền 4 vai trò: `ADMIN`, `MANAGER`, `SALES_ADMIN`, `SALE`.
- Xác thực qua **HttpOnly Database Session Cookie** (`tannhien_crm_session`), mã hóa mật khẩu bằng `bcryptjs`, tạm khóa khi đăng nhập sai nhiều lần và bắt buộc đổi mật khẩu tạm ở lần đăng nhập đầu tiên.

### 7. Trải nghiệm giao diện (UX)
- **Dark Mode** toàn hệ thống kèm hiệu ứng lan tỏa hình tròn (View Transitions API) tại nút chuyển giao diện.
- **Hướng dẫn tương tác (`driver.js`)**: Nút **Hướng dẫn** trên thanh top bar chạy tour giới thiệu từng bước theo đúng trang đang mở.
- **Responsive**: Tối ưu cho màn hình Laptop HD, Desktop rộng, Tablet (bố cục card 2 cột) và Mobile.

---

## Công nghệ sử dụng

- **Framework**: [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components) & React 19
- **Ngôn ngữ**: TypeScript 5
- **Giao diện**: Tailwind CSS v4, Lucide Icons, `driver.js`, Recharts
- **Cơ sở dữ liệu**: PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-pg`)
- **Tiện ích**: `bcryptjs`, `xlsx` (Import/Export Excel), `@hello-pangea/dnd`

---

## Cấu trúc thư mục

```text
├── prisma/
│   ├── schema.prisma          # Định nghĩa bảng PostgreSQL & enums
│   └── seed.ts                # Script khởi tạo dữ liệu mẫu
├── public/                    # Logo và tài nguyên tĩnh
├── src/
│   ├── app/
│   │   ├── api/               # REST API routes (auth, customers, orders, quotations, products, dashboard, users)
│   │   ├── dashboard/         # Trang Báo cáo Tháng
│   │   ├── login/             # Trang Đăng nhập (split-screen)
│   │   ├── orders/            # Trang Đơn hàng & Điều phối
│   │   ├── products/          # Trang Thư viện Sản phẩm (SKU)
│   │   ├── quotations/        # Trang Báo giá & Check Specs
│   │   ├── users/             # Trang Quản lý Nhân sự
│   │   ├── change-password/   # Trang Đổi mật khẩu
│   │   ├── globals.css        # Tailwind v4, Dark Mode, Animation & Driver.js theme
│   │   ├── layout.tsx         # Root layout & khởi tạo theme
│   │   └── page.tsx           # Trang Khách hàng (CRM)
│   ├── components/
│   │   ├── crm/               # Modal khách hàng, danh sách, lịch sử giai đoạn, tab đơn hàng
│   │   ├── ui/                # ThemeToggle, ProductTourButton, AnimatedNumber, CustomSelect, DatePicker, Dialog
│   │   └── AppShell.tsx       # Khung điều hướng sidebar + top bar + mobile nav
│   ├── lib/                   # Auth session, Prisma client, constants, helpers
│   └── types/                 # TypeScript interfaces dùng chung
└── .env.example               # Mẫu biến môi trường kết nối PostgreSQL
```

---

## Hướng dẫn cài đặt & chạy dự án

### 1. Yêu cầu môi trường
- Node.js `>= 20` (khuyến nghị Node 20 LTS hoặc 22+)
- PostgreSQL (hoặc [Neon PostgreSQL](https://neon.tech))

### 2. Cài đặt dependencies

```bash
npm install
```

### 3. Cấu hình biến môi trường

Sao chép `.env.example` thành `.env` và điền chuỗi kết nối PostgreSQL:

```bash
cp .env.example .env
```

Nội dung `.env`:

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
```

### 4. Khởi tạo Prisma Client & Database

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 5. Chạy môi trường phát triển (Development)

```bash
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

### 6. Build Production

```bash
npx tsc --noEmit
npm run build
npm run start
```

---

## Các lệnh NPM chính

| Lệnh | Mô tả |
| :--- | :--- |
| `npm run dev` | Chạy server phát triển Next.js |
| `npm run build` | Kiểm tra & build bản production |
| `npm run start` | Khởi chạy bản production đã build |
| `npm run lint` | Chạy ESLint kiểm tra mã nguồn |
| `npm run db:generate` | Tạo lại Prisma Client từ `prisma/schema.prisma` |
| `npm run db:push` | Đồng bộ schema lên cơ sở dữ liệu PostgreSQL |
| `npm run db:seed` | Nạp dữ liệu mẫu ban đầu |
