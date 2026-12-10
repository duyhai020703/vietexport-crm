# TanNhienExport-CRM (`vietexport-crm`)

An internal **B2B Export CRM & Order Operations Platform** built for international sales teams, sales administrators, and management — covering the full export lifecycle from lead qualification and OEM/Standard quotations to 6-step order coordination, ETD/ETA tracking, payment installments, and monthly analytics.

---

## Screenshots

### Login (Split-Screen)
![Login Page](docs/screenshots/login.png)

### Customer CRM (`/`)
![Customer CRM](docs/screenshots/customers.png)

### Quotations & Specs Check (`/quotations`)
![Quotations & Specs Check](docs/screenshots/quotations.png)

### Orders & Export Coordination (`/orders`)
![Orders & Export Coordination](docs/screenshots/orders.png)

### Product Master (`/products`)
![Product Master](docs/screenshots/products.png)

### Monthly Export Dashboard (`/dashboard`)
![Monthly Export Dashboard](docs/screenshots/dashboard.png)

### User & Role Management (`/users`)
![User & Role Management](docs/screenshots/users.png)

---

## Key Features

### 1. Customer CRM (`/`)
- Separate views for **New Leads (Prospects)** and **Existing Customers (Repeat Buyers)** with a sliding tab switcher and status-count filter cards.
- Multi-dimensional search and filtering by company name, `CUS` code, PIC, email, country, destination port, channel, and assigned sales rep.
- Duplicate company warning on creation, multi-contact (PIC) management, activity logs, stage-transition history, and linked order overview.

### 2. Quotations & Specs Check (`/quotations`)
- Versioned quotation management (`v1`, `v2`, ...) supporting both **Standard** and **OEM** orders.
- **OEM Specs Check** workflow, margin validation, Manager/Admin approval states, and print/PDF export.

### 3. Orders & Export Coordination (`/orders`)
- Line-item order builder with automatic weight conversion (`kg` / `MT`) and total amount calculation.
- **6-Step Coordination & Logistics**: PO number, contract date, estimated vs. actual production schedule, packaging status, QA/QC, stuffing date, **ETD / ETA**, shipping documents, and DHL tracking.
- **Attention & Alert Column**: Severity-tinted rows and interactive alert badges/tooltips for upcoming or overdue ETDs and pending production/documentation.
- **Payment Installments**: Track deposits, balance payments, SWIFT references, and remaining unpaid debt.

### 4. Product Master (`/products`)
- Standardized SKU catalog with category, net weight, carton packing specs, CBM, 20ft/40HC container capacities, and unit pricing.
- Downloadable Excel template and **bulk Excel/CSV import** powered by `xlsx`.

### 5. Monthly Export Dashboard (`/dashboard`)
- Four core KPI cards with animated count-up metrics: **Monthly Revenue**, **Total Volume (MT)**, **Orders / Containers**, and **Total Unpaid Debt**.
- Switchable date basis (**Contract Date** vs. **ETD**), month/year/order-type/sales-rep filters, SKU & country rankings, pipeline & lost-reason charts, and **CSV/PDF** export.

### 6. Authentication, RBAC & UX
- **Role-Based Access Control**: `ADMIN`, `MANAGER`, `SALES_ADMIN`, and `SALE`.
- **HttpOnly Database Session Cookie** (`tannhien_crm_session`), `bcryptjs` password hashing, temporary lockout after repeated failed login attempts, and forced first-login password change.
- **Dark Mode** with a circular View Transition reveal animation (`ThemeToggle`), **Interactive Product Tour** (`driver.js`), and responsive layouts for desktop, laptop HD, tablet, and mobile.

---

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components) & React 19
- **Language**: TypeScript 5
- **Styling & UI**: Tailwind CSS v4, Lucide Icons, `driver.js`, Recharts
- **Database**: PostgreSQL (Neon) + Prisma ORM 7 (`@prisma/adapter-pg`)
- **Utilities**: `bcryptjs`, `xlsx` (Excel import/export), `@hello-pangea/dnd`

---

## Project Structure

```text
├── docs/
│   └── screenshots/           # UI screenshots referenced in README
├── prisma/
│   ├── schema.prisma          # PostgreSQL schema & enums
│   └── seed.ts                # Seed script for initial sample data
├── public/                    # Static assets & brand logo
├── src/
│   ├── app/
│   │   ├── api/               # REST API routes (auth, customers, orders, quotations, products, dashboard, users)
│   │   ├── dashboard/         # Monthly Export Dashboard
│   │   ├── login/             # Split-screen Login page
│   │   ├── orders/            # Orders & 6-step Coordination page
│   │   ├── products/          # Product Master (SKU) page
│   │   ├── quotations/        # Quotations & Specs Check page
│   │   ├── users/             # User & Role Management page
│   │   ├── change-password/   # Password change page
│   │   ├── globals.css        # Tailwind v4 theme, Dark Mode, motion & Driver.js styles
│   │   ├── layout.tsx         # Root layout & pre-paint theme script
│   │   └── page.tsx           # Customer CRM home page
│   ├── components/
│   │   ├── crm/               # Customer modals, list view, stage history & order tab
│   │   ├── ui/                # ThemeToggle, ProductTourButton, AnimatedNumber, CustomSelect, DatePicker, Dialog
│   │   └── AppShell.tsx       # Sidebar, sticky top bar & mobile/tablet navigation
│   ├── lib/                   # Auth session helpers, Prisma client, constants
│   └── types/                 # Shared TypeScript interfaces
└── .env.example               # PostgreSQL connection string template
```

---

## Getting Started

### 1. Prerequisites
- Node.js `>= 20` (Node 20 LTS or 22+ recommended)
- PostgreSQL database (or [Neon PostgreSQL](https://neon.tech))

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and set your PostgreSQL connection string:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
```

### 4. Initialize Prisma Client & Database

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Production build

```bash
npx tsc --noEmit
npm run build
npm run start
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Type-check and build the production bundle |
| `npm run start` | Start the built production server |
| `npm run lint` | Run ESLint across the codebase |
| `npm run db:generate` | Generate Prisma Client from `prisma/schema.prisma` |
| `npm run db:push` | Push Prisma schema changes to PostgreSQL |
| `npm run db:seed` | Seed initial sample data |
