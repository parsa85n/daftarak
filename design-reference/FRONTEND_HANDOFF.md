# FRONTEND_HANDOFF.md — Daftarak (دفترک)

> **Instructions to GitHub Copilot:** This document is a complete, exact audit of the current exported frontend codebase for **Daftarak (دفترک)**. Use only the exact values recorded here. Items labeled `NOT IMPLEMENTED` do not exist in the current source. Do not redesign the visual layer or motion language when migrating or integrating.

---

## 1. Stack

- **Framework:** React `^19.0.1` + Vite `^8.3.0` SPA (TypeScript `^7.0.2`). **NOT Next.js** (migration to Next.js App Router is required per final instructions).
- **CSS Framework:** Tailwind CSS `^4.3.3` via `@tailwindcss/vite` `^4.3.3` (`@import "tailwindcss";` in `src/index.css`).
- **Animation Library:** `framer-motion` `^12.0.0`.
- **Icons:** `lucide-react` `^0.546.0`.
- **Router Type:** Client-side hash router implemented manually in `src/context/AppContext.tsx` (`window.location.hash`, `hashchange` listener) and resolved in `src/App.tsx` via `resolveRouteElement(route, navigate)`.
- **Path Alias:** `@/*` -> `./*` (defined in `tsconfig.json` and `vite.config.ts`).
- **HTML Entry:** `index.html` (`<html lang="fa" dir="rtl">`).
- **Package Manager Lockfile present:** `bun.lock`.

### Exact Dependencies (`package.json`)

**dependencies:**
- `@google/genai`: `^2.4.0` *(installed in template; NOT imported anywhere in `src/`)*
- `@tailwindcss/vite`: `^4.3.3`
- `@vitejs/plugin-react`: `^6.1.1`
- `dotenv`: `^17.2.3` *(installed in template; NOT imported anywhere in `src/`)*
- `express`: `^4.21.2` *(installed in template; NO `server.ts` exists in this repo)*
- `framer-motion`: `^12.0.0`
- `lucide-react`: `^0.546.0`
- `react`: `^19.0.1`
- `react-dom`: `^19.0.1`
- `vite`: `^8.3.0`

**devDependencies:**
- `@types/express`: `^4.17.21`
- `@types/node`: `^22.14.0`
- `@types/react`: `^19.3.0`
- `@types/react-dom`: `^19.3.0`
- `autoprefixer`: `^10.4.21`
- `esbuild`: `^0.25.0`
- `tailwindcss`: `^4.3.3`
- `tsx`: `^4.21.0`
- `typescript`: `^7.0.2`

### Build Commands (`package.json` scripts)
- `dev`: `vite --port=3000 --host=0.0.0.0`
- `build`: `vite build`
- `preview`: `vite preview`
- `clean`: `rm -rf dist server.js`
- `lint`: `tsc --noEmit`

### Folder Tree (excluding `node_modules/`, `.git/`, `dist/`, `.aistudio/`)
```text
.
├── .env.example
├── .gitignore
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── assets/
│       └── aistudio/
│           ├── 123_e353bfb8.txt
│           └── Front_2c990d4a.txt
└── src/
    ├── App.tsx                       (118 lines)
    ├── index.css                     (194 lines)
    ├── main.tsx                      (6 lines)
    ├── api/
    │   ├── client.ts                 (296 lines)
    │   ├── mockSeed.ts               (1035 lines)
    │   ├── mockServices.ts           (1359 lines)
    │   └── services.ts               (610 lines)
    ├── assets/
    │   └── images/
    │       ├── hero_daftarak_desk_1798700025543.jpg       (661080 bytes)
    │       ├── product_desk_organizer_1798700026639.jpg   (512981 bytes)
    │       ├── product_fountain_pen_1798700025914.jpg     (494244 bytes)
    │       ├── product_markers_set_1798700027582.jpg      (666663 bytes)
    │       ├── product_notebook_linen_1798700025567.jpg   (599072 bytes)
    │       └── product_planner_minimal_1798700027574.jpg  (625880 bytes)
    ├── components/
    │   ├── CartDrawer.tsx            (256 lines)
    │   ├── Layout.tsx                (384 lines)
    │   ├── ProductCard.tsx           (207 lines)
    │   ├── ProductVisual.tsx         (88 lines)
    │   ├── QuickViewModal.tsx        (194 lines)
    │   ├── StationeryIllustrations.tsx (668 lines)
    │   └── UI.tsx                    (236 lines)
    ├── context/
    │   └── AppContext.tsx            (308 lines)
    ├── pages/
    │   ├── AdminPages.tsx            (1398 lines)
    │   ├── CustomerPages.tsx         (1502 lines)
    │   └── StorefrontPages.tsx       (1412 lines)
    ├── types/
    │   └── domain.ts                 (298 lines)
    └── utils/
        ├── format.ts                 (106 lines)
        └── labels.ts                 (95 lines)
```

### Environment Variable Names (never values)
From `.env.example`:
- `GEMINI_API_KEY` *(unused by frontend source; template leftover)*
- `APP_URL` *(unused by frontend source; template leftover)*
- `VITE_API_BASE_URL` *(read in `src/api/client.ts`; rename to `NEXT_PUBLIC_API_BASE_URL` during Next.js migration)*

From `vite.config.ts`:
- `DISABLE_HMR` *(AI Studio dev server flag only)*

### `.gitignore` Rules (current)
`node_modules/`, `build/`, `dist/`, `coverage/`, `.DS_Store`, `*.log`, `.env*`, `!.env.example`.

---

## 2. Design Tokens (`src/index.css` `@theme` & `index.html`)

### Colors (strict 60-30-10 system)
**60% Warm Paper Canvas:**
- `--color-canvas`: `#FAF7F0` (page background, subtle grain overlay, dot-grid base)
- `--color-surface`: `#FFFDF8` (cards, modals, inputs, sticky mobile bar)
- `--color-surface-muted`: `#F2ECE0` (soft tints, SVG backdrops, photo warm frame, preview strip)
- `--color-surface-subtle`: `#EAE1D1` (skeleton loaders, disabled button backgrounds)

**30% Ink Navy Structure & Typography:**
- `--color-navy`: `#1F3A5F` (header, footer, headings `h1`/`h2`/`h3`, customer/admin sidebars, table headers, navy editorial band, secondary button borders)
- `--color-navy-deep`: `#162A46` (header border/hover, modal/drawer backdrops, deep SVG shading)
- `--color-navy-soft`: `#E9EFF6` (soft hover/icon/notice/category tints)
- `--color-ink`: `#1C2E47` (default body text)
- `--color-ink-secondary`: `#3A4E69` (subtitles, secondary copy)
- `--color-ink-muted`: `#5A6B82` (captions, helper labels, timestamps)
- `--color-line`: `#E3DAC9` (default borders & dividers)
- `--color-line-strong`: `#CBBFA9` (dashed dividers, input borders, secondary borders)

**10% Vivid Accent (Burnt Terracotta / Vermilion Stamp):**
- `--color-accent`: `#C2410C` (primary CTAs, cart badge, active nav underline, sliding filter pills, bookmark badges, hover borders, hand-drawn underline, focus outline)
- `--color-accent-hover`: `#9A3412` (primary CTA hover, washi-tape text)
- `--color-accent-soft`: `#FBECE6` (washi-tape background, category tints, icon chips, selection highlight)

**Semantic Status Colors (paired with Persian text labels):**
- `--color-success`: `#1F6B4E` / `--color-success-soft`: `#E9F5EF`
- `--color-warning`: `#8C5A00` / `--color-warning-soft`: `#FAF1DF`
- `--color-danger`: `#A63228` / `--color-danger-soft`: `#FBECEB`

### SVG Illustration Hardcoded Constants (`src/components/StationeryIllustrations.tsx`)
- `PAPER`: `#FAF7F0`, `PAPER_BRIGHT`: `#FFFDF8`, `PAPER_TINT`: `#F2ECE0`, `PAPER_SHADOW`: `#DDD2BF`
- `NAVY`: `#1F3A5F`, `NAVY_DEEP`: `#162A46`, `NAVY_MID`: `#35547E`, `NAVY_SOFT`: `#E9EFF6`
- `ACCENT`: `#C2410C`, `ACCENT_DARK`: `#9A3412`, `ACCENT_SOFT`: `#FBECE6`, `LINE`: `#CBBFA9`

### Fonts (`index.html` + `src/index.css`)
- `--font-sans`: `"Vazirmatn", system-ui, -apple-system, BlinkMacSystemFont, sans-serif` (Google Fonts loads weights `400;500;600;700`; note gap in Section 8 regarding `font-extrabold` / `800`).
- `--font-mono`: `"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace` (Google Fonts loads weights `400;500`).
- OpenType feature on `body`: `font-feature-settings: "ss01";`.
- Number utility: `.tabular-nums { font-variant-numeric: tabular-nums; }`.
- Isolated LTR codes/emails/phones: `.ltr-inline { direction: ltr; unicode-bidi: isolate; }`.

### Type Scale (actual Tailwind classes used)
- Hero `h1`: `text-[28px] sm:text-[36px] lg:text-[42px] font-extrabold leading-[1.4]`
- `PageHeader` `h1`: `text-2xl sm:text-[30px] font-extrabold`
- Product Detail `h1`: `text-2xl sm:text-[28px] font-extrabold leading-snug`
- Auth `h1`: `text-2xl font-extrabold`
- Section `h2`: `text-2xl font-extrabold` (or `text-xl` / `text-lg` in modals/related/guards)
- Navy band `h2`: `text-2xl sm:text-3xl font-extrabold`
- Card title (`ProductCard`): `text-base font-bold`
- Price (`ProductCard`): `text-[17px] font-extrabold tabular-nums`
- Price (`ProductDetail` / `QuickViewModal`): `text-2xl sm:text-[28px] font-extrabold tabular-nums`
- Body copy: `text-sm` / `text-[15px]` (`leading-7` / `leading-8` / `leading-relaxed`)
- Controls / filter pills / badges / metadata: `text-xs` (`12px`) and `text-[11px]` / `text-[10px]` (admin chart bar captions).

### Spacing & Layout
- Main container: `max-w-7xl mx-auto px-4 sm:px-6`
- Main vertical padding: `py-8 sm:py-10`
- Home section rhythm: `space-y-14 sm:space-y-20`
- Grids: `gap-4` to `gap-6` (`lg:gap-12` on Hero & Product Detail)
- Header height: `h-16` (`64px`)
- Control heights: `h-9` (`36px`), `h-10` (`40px`), `h-11` (`44px`), `h-12` (`48px`)
- Footer top margin: `mt-16`

### Border Radius
- `--radius-card`: `0.875rem` (`14px`)
- `--radius-inner`: `0.625rem` (`10px`)
- `--radius-control`: `0.5rem` (`8px`)
- Hero & Navy band outer containers: `rounded-[1.25rem]` (`20px`)
- Quick filter tabs / cart badge count / accents: `rounded-full`

### Shadows
- `--shadow-card`: `0 2px 6px -2px rgba(31, 58, 95, 0.08), 0 1px 2px 0 rgba(31, 58, 95, 0.04)`
- `--shadow-lift`: `0 16px 32px -12px rgba(31, 58, 95, 0.18), 0 4px 10px -4px rgba(31, 58, 95, 0.08)`
- `--shadow-drawer`: `-14px 0 40px -10px rgba(22, 42, 70, 0.24)`

### Utility Surfaces & Decorations (`src/index.css`)
- Body paper grain: `radial-gradient(rgba(31, 58, 95, 0.03) 1px, transparent 0)` (`28px 28px`) + inline SVG `feTurbulence` noise overlay (`opacity='0.032'`, `160px 160px`).
- `.bg-dot-grid`: `#FAF7F0` + `radial-gradient(rgba(31, 58, 95, 0.14) 1px, transparent 1px)` (`18px 18px`).
- `.bg-lined-paper`: `#FFFDF8` + repeating horizontal rule every `28px` (`rgba(31, 58, 95, 0.08)`).
- `.bg-navy-grid`: `#1F3A5F` + `24px 24px` graph lines (`rgba(250, 247, 240, 0.05)`).
- `.washi-tape`: rotated `-1.2deg`, `rgba(251, 236, 230, 0.94)`, `#9A3412`, dashed inline border `rgba(194, 65, 12, 0.28)`.
- `.washi-tape-navy`: rotated `1deg`, `rgba(233, 239, 246, 0.96)`, `#1F3A5F`, dashed inline border `rgba(31, 58, 95, 0.28)`.
- `.bookmark-badge`: `clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%); padding-bottom: 0.7rem;`.
- `.photo-warm-frame`: `#F2ECE0` bg + `img { filter: sepia(0.08) saturate(1.04) contrast(1.01); }`.
- `.touch-visible-action`: hidden by default (`opacity: 0; transform: translateY(10px)`), shown on `.group:hover` / `.group:focus-within`, forced visible under `@media (hover: none)`.
- `.perspective-card`: `perspective: 900px;`.
- `.no-scrollbar`: hides native scrollbars on horizontal pill/tab strips.

### Breakpoints
Standard Tailwind v4 defaults (no custom breakpoints defined): `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`).

---

## 3. Routes (All 23 Implemented Hash Routes + 404 Fallback)

All routes are currently hash-based (`#/...`) in `src/App.tsx`.

### Public Storefront (7 pages + alias route)
1. **`/`** (`HomePage`, `src/pages/StorefrontPages.tsx`) — Role: Guest/Customer/Manager.
   - Purpose: Storefront landing page.
   - Sections in order: (1) Layered dot-grid Hero with staggered copy, hand-drawn underline, 2 CTAs, and `HeroDeskComposition`; (2) 3 grounded benefit cards; (3) Featured collection (`منتخب فصل`) with sliding `layoutId` quick category tabs and 6-card `ProductCard` grid; (4) Ink navy editorial band (`پالت کاغذ و جوهر`); (5) 5-column interactive category grid.
   - Components: `HeroDeskComposition`, `HandDrawnUnderline`, `ScrollReveal`, `LoadingSkeleton`, `ErrorBanner`, `EmptyState`, `ProductCard`, `InteractiveCategoryCard`, `CategoryIllustration`, `QuickViewModal`.
2. **`/catalog`** and **`/categories/:slug`** (`CatalogPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest/Customer/Manager.
   - Purpose: Full product catalog with search, category filter, in-stock checkbox, sorting (`newest`, `price_asc`, `price_desc`, `name`), pagination (`page_size: 9`).
   - Sections in order: `PageHeader`; filter toolbar (search form, in-stock checkbox, sort select, sliding `layoutId` category tabs); result count & page indicator; 3-column `ProductCard` grid; pagination controls.
   - Components: `PageHeader`, `LoadingSkeleton`, `ErrorBanner`, `EmptyState`, `ProductCard`, `QuickViewModal`.
3. **`/products/:slug`** (`ProductDetailPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest/Customer/Manager.
   - Purpose: Product detail, live availability/reserved note, purchase box, description, specs, related products.
   - Sections in order: Breadcrumb; 2-column sticky purchase module (warm-framed `ProductVisual` | category washi badge, title, summary, Toman price + API Rial reference, stock/reserved count, qty stepper + check-morph add button, non-reservation `InlineNotice`, description, specs `<dl>`); related products grid (up to 3); mobile-only fixed sticky bottom buy bar.
   - Components: `ProductVisual`, `InlineNotice`, `LoadingSkeleton`, `ErrorBanner`, `ScrollReveal`, `ProductCard`, `QuickViewModal`.
4. **`/categories`** (`CategoriesPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest/Customer/Manager.
   - Purpose: Browse active categories (English slugs hidden).
   - Sections in order: `PageHeader`; 3-column tinted `InteractiveCategoryCard` grid wrapped in `ScrollReveal`.
   - Components: `PageHeader`, `LoadingSkeleton`, `ScrollReveal`, `InteractiveCategoryCard`, `CategoryIllustration`.
5. **`/search`** (`SearchPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest/Customer/Manager.
   - Purpose: Keyword search (`?q=...`, `page_size: 24`).
   - Sections in order: `PageHeader`; search form; result count; 3-column `ProductCard` grid.
   - Components: `PageHeader`, `LoadingSkeleton`, `EmptyState`, `ProductCard`, `QuickViewModal`.
6. **`/login`** (`LoginPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest (accessible anytime).
   - Purpose: Email/password sign-in.
   - Sections in order: Split layout (`lg:grid-cols-12`): Form card (heading, error banner, email/password inputs, submit button, 2 demo quick-fill buttons, register link) | `AuthStudioIllustration` (`mode="login"`, hidden below `lg`).
   - Components: `ErrorBanner`, `AuthStudioIllustration`.
7. **`/register`** (`RegisterPage`, `src/pages/StorefrontPages.tsx`) — Role: Guest.
   - Purpose: New customer registration (`full_name`, `email`, `phone`, `password`, `confirm_password`).
   - Sections in order: Split layout: Form card (heading, error banner, 5 inputs with field errors, submit button, login link) | `AuthStudioIllustration` (`mode="register"`, hidden below `lg`).
   - Components: `ErrorBanner`, `AuthStudioIllustration`.

### Customer Area (8 pages)
All `/account*` pages wrap content inside `CustomerShell` (navy sidebar + `RoleGuardNotice` if `!user`). `/cart`, `/checkout`, and `/payments/:authority` use standalone `RoleGuardNotice` if `!user`.

8. **`/account`** (`CustomerDashboardPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
   - Sections: `PageHeader`; 3 KPI cards (total orders, pending payment, cart items); conditional pending-refund `InlineNotice`; recent orders list (up to 4).
9. **`/account/profile`** (`ProfilePage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
   - Sections: `PageHeader`; editable profile form (`full_name`, `phone`), read-only email & role display, save button.
10. **`/account/addresses`** (`AddressesPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader` with add button; collapsible create/edit address form (recipient, phone, province, city, street, 10-digit postal code, `is_default`); 2-column address card grid with edit/delete actions.
11. **`/cart`** (`CartPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader`; conditional stock-issue `InlineNotice`; cart item list with `ProductVisual`, qty steppers, delete; sticky summary card (subtotal, shipping, total, server-calculated shipping note, checkout button).
12. **`/checkout`** (`CheckoutPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader`; error banner; address radio selector card; optional order note textarea; sticky order summary with Rial API reference and button triggering order creation + payment initiation (`POST /api/orders/` then `POST /api/payments/initiate/`).
13. **`/account/orders`** (`OrderHistoryPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader`; status filter buttons (`ALL`, `PENDING_PAYMENT`, `PAID`, `PROCESSING`, `DELIVERED`, `CANCELLED`, `EXPIRED`); orders table (`thead` in navy).
14. **`/account/orders/:orderNumber`** (`OrderDetailPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader` with back button; status `InlineNotice` (with live 1-second `payment_deadline_at` countdown for `PENDING_PAYMENT`); conditional Pay / Cancel buttons (`PENDING_PAYMENT` or `PAID`); frozen order items table + shipping/total/Rial summary; 2-column reservations & payments cards; chronological `order_status_history` list; shipping address snapshot card.
15. **`/payments/:authority`** (`PaymentStatusPage`, `src/pages/CustomerPages.tsx`) — Role: Customer/Manager.
    - Sections: `PageHeader`; card-security `InlineNotice`; conditional server response `InlineNotice`; transaction summary `<dl>` (order number, authority, payment status, order status, refund status, Toman/Rial amount, `gateway_ref_id`); Sandbox callback buttons (`SUCCEEDED` / `FAILED` / `CANCELLED`) calling `POST /api/payments/verify/`.

### Store Manager Dashboard (8 pages)
All `/admin*` pages wrap content inside `AdminShell` (navy sidebar + `RoleGuardNotice` requiring `role === 'MANAGER'`).

16. **`/admin`** (`AdminOverviewPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader` with manual scheduler trigger (`OP-15`) & demo reset button; 4 KPI cards (gross sales, pending refunds, pending-payment orders, low-stock count); 7-day SVG-free HTML bar chart (`bg-navy hover:bg-accent`) + low-stock list; recent orders table (up to 5).
17. **`/admin/products`** (`AdminProductsPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader` with add button; collapsible create/edit form (name, slug, sku, category, `price_rial`, `stock_qty`, summary, `illustration_key`); products table with edit & soft toggle-active actions.
18. **`/admin/categories`** (`AdminCategoriesPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader` with add button; collapsible create/edit form (name, slug, `sort_order`, description); categories table (displays slug here for manager) with edit & toggle-active actions.
19. **`/admin/inventory`** (`AdminInventoryPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader`; manual adjustment form (`MANUAL_ADJUST`: product select, delta, reason); `stock_reservations` table; `stock_movements` table (up to 20 most recent).
20. **`/admin/orders`** (`AdminOrdersPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader`; status filter strip (all 7 statuses + `ALL`); orders table with allowed transition buttons per `ALLOWED_MANAGER_TRANSITIONS`.
21. **`/admin/order-history`** (`AdminOrderHistoryPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader`; global audit log table (`order_status_history`).
22. **`/admin/payments`** (`AdminPaymentsPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader`; payments table with link to `/payments/:authority` and `completeRefund` action for `refund_status === 'PENDING'`.
23. **`/admin/reports`** (`AdminReportsPage`, `src/pages/AdminPages.tsx`) — Role: Manager.
    - Sections: `PageHeader` with CSV download (`daftarak-sales-report.csv`); date range filter (`date_from`, `date_to`); calculation `InlineNotice`; 3 KPI cards (gross sales, AOV, cancelled/expired counts); 2-column tables (`by_category`, `top_products`).

### Fallback Route
- Any unmatched hash path renders `EmptyState` (`صفحه موردنظر یافت نشد`) with button navigating to `/`.

---

## 4. Shared Components

| Component | Path | Props | Variants / States |
|---|---|---|---|
| `Layout` | `src/components/Layout.tsx` | `{ children: React.ReactNode }` | Dismissible mock-mode role-switcher strip (only when `dataSourceMode === 'mock'`); sticky `#1F3A5F` header with animated nav indicator; cart icon target (`cartTargetRef`) + bouncing `#C2410C` count badge; mobile slide-over drawer; `#1F3A5F` grid footer; global flying-thumbnail overlay; mounts `CartDrawer` and `ToastStack`. |
| `CartDrawer` | `src/components/CartDrawer.tsx` | `{ open: boolean; onClose: () => void }` | Empty guest state (login CTA), empty authenticated state (catalog CTA), populated list with `availability_issue` error text, per-item `busyId` disabled state on qty/delete, footer disabled checkout when `cart.has_issues`. Closes on `Escape` and backdrop click. |
| `ProductCard` | `src/components/ProductCard.tsx` | `{ product: ProductView; onOpen: (slug: string) => void; onAddToCart: (productId: number) => Promise<boolean>; onQuickView?: (product: ProductView) => void }` | In-stock, low-stock (`<=5`, `#C2410C` bookmark badge), out-of-stock/inactive (`#1F3A5F` bookmark badge, disabled button). Add button states: idle, `adding` (`...`), `added` (check icon + `bg-success` for 1600ms ONLY after `onAddToCart` returns `true`). Hover: 3D tilt, `-8px` lift, accent top/bottom bars, image zoom+crossfade, quick-view slide-up (always visible on `@media (hover: none)`). |
| `ProductVisual` | `src/components/ProductVisual.tsx` | `{ name: string; imageUrl: string | null; illustrationKey: Product['illustration_key']; className?: string; enableHoverCrossfade?: boolean; hovered?: boolean }` | Photo mode with `onError` fallback to SVG mode; `ProductIllustration` SVG mode; hover zoom `1.08` + crossfade to angle 2 (photo crop or SVG `angle={2}`). |
| `QuickViewModal` | `src/components/QuickViewModal.tsx` | `{ product: ProductView | null; onClose: () => void; onOpenFull: (slug: string) => void }` | Mounted via `AnimatePresence` when `product !== null`. States: out-of-stock disabled, `adding`, `added` (1800ms check morph + fly-to-cart). Closes on `Escape` or backdrop click. |
| `HandDrawnUnderline` | `src/components/StationeryIllustrations.tsx` | `{ className?: string; delay?: number }` | Decorative dual-stroke SVG animated via `pathLength`. |
| `CategoryIllustration` | `src/components/StationeryIllustrations.tsx` | `{ slug: string; hovered?: boolean; className?: string }` | Variants: `notebooks-paper`, `writing-tools`, `planners`, `markers-highlighters`, default (`desk-accessories`). Multi-layer hover motion. |
| `ProductIllustration` | `src/components/StationeryIllustrations.tsx` | `{ illustrationKey: Product['illustration_key']; angle?: 1 | 2; className?: string }` | Detailed SVGs for `paper`, `ink`, `ruler`, `binder`, `eraser`; generic notebook fallback for `notebook`, `pen`, `planner`, `markers`, `organizer`. Angle 2 rotates/tints backdrop and adds accents. |
| `AuthStudioIllustration` | `src/components/StationeryIllustrations.tsx` | `{ mode: 'login' | 'register' }` | Navy-grid panel with ambient animated stationery SVG and mode-specific Persian copy. |
| `HeroDeskComposition` | `src/components/StationeryIllustrations.tsx` | `{ heroImage: string }` | Layered dot-grid backing, navy card, warm-framed studio photo, washi-tape label, floating pen mini-card (`hidden sm:block`), bookmark tag. |
| `ScrollReveal` | `src/components/UI.tsx` | `{ children: React.ReactNode; className?: string; delay?: number }` | Scroll-triggered fade/slide (`viewport={{ once: true, amount: 0.12 }}`). |
| `PageHeader` | `src/components/UI.tsx` | `{ title: string; subtitle?: string; action?: React.ReactNode }` | Accent vertical bar + heading + optional subtitle & right/end action slot. |
| `LoadingSkeleton` | `src/components/UI.tsx` | `{ rows?: number; variant?: 'grid' | 'table' | 'detail' }` | `animate-pulse` warm parchment blocks. |
| `EmptyState` | `src/components/UI.tsx` | `{ title: string; description: string; actionLabel?: string; onAction?: () => void }` | Dot-grid bordered box with icon, title, copy, optional accent CTA. |
| `ErrorBanner` | `src/components/UI.tsx` | `{ message: string; onRetry?: () => void }` | `role="alert"`, danger tint box, optional retry button. |
| `InlineNotice` | `src/components/UI.tsx` | `{ tone?: 'info' | 'warning' | 'success' | 'danger'; title?: string; children: React.ReactNode }` | Toned callout box with matching icon. |
| `ToastStack` | `src/components/UI.tsx` | `{ toasts: ToastMessage[]; onDismiss: (id: number) => void }` | `aria-live="polite"`, max 3 stacked (`slice(-2)` + new), auto-dismiss `4200ms`. Kinds: `success`, `error`, `info`. |
| `RoleGuardNotice` | `src/components/UI.tsx` | `{ requiredRole: 'CUSTOMER' | 'MANAGER'; onAction: () => void; onSwitchPreview: () => void }` | Lined-paper card with washi badge, login CTA, and preview role-switch CTA. |

---

## 5. Animations & Motion

Global wrapper in `src/App.tsx`: `<MotionConfig reducedMotion="user">`. CSS fallback in `src/index.css`: `@media (prefers-reduced-motion: reduce)` forces `animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important;`. Default Framer Motion easing across app: `[0.22, 1, 0.36, 1]`.

| Component | Trigger | Properties | Duration | Easing / Spring | Delay | Reduced-Motion / Touch |
|---|---|---|---|---|---|---|
| `RouteView` (`App.tsx`) | Route key change | `opacity` (`0→1→0`), `y` (`8→0→-6`, or `0` on `/admin`) | `0.22s` (`0.16s` on `/admin`) | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `Layout` nav underline | Active nav link change | `layoutId="nav-active-underline"` | `0.24s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `Layout` cart badge | `cartBumpKey` increment | `scale` (`0.7` -> `[1.35, 0.92, 1]`) | `0.34s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `Layout` mobile drawer | `mobileMenuOpen` toggle | Backdrop `opacity`; panel `x` (`'100%'→0`) | `0.2s` / `0.26s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `Layout` flying thumbnail | `triggerFlyToCart` (on `addToCart` success) | `x`, `y`, `scale` (`1→0.35`), `opacity` (`1→0.25`), `rotate` (`-6→12`) | `0.54s` | `[0.22, 1, 0.36, 1]` | `0` | Skipped explicitly if `prefers-reduced-motion: reduce` |
| `CartDrawer` | `open` prop toggle | Backdrop `opacity`; panel `x` (`'-100%'→0`) | `0.2s` / `0.28s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `QuickViewModal` | `product` non-null | Backdrop `opacity`; modal `opacity`, `scale` (`0.94→1→0.96`), `y` (`16→0→10`) | `0.18s` / `0.24s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `ProductCard` tilt & lift | Mouse pointer enter/move/leave | `y` (`0→-8`), `rotateX`/`rotateY` (`±4.5deg`), `layout` grid reorder | `0.28s` lift/layout; spring `{ stiffness: 260, damping: 22, mass: 0.6 }` | `[0.22, 1, 0.36, 1]` / spring | `0` | Only `e.pointerType === 'mouse'` triggers hover/tilt |
| `ProductCard` accent border | `hovered` state | CSS `scaleX` (`0→1`) top (origin-right) & bottom (origin-left) | `300ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0` | Disabled via reduced-motion CSS |
| `ProductCard` quick-view bar | `.group:hover` / `:focus-within` | CSS `opacity` (`0→1`), `translateY` (`10px→0`) | `220ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `0` | Always visible (`opacity:1; translateY(0)`) on `@media (hover: none)` |
| `ProductVisual` hover zoom | `enableHoverCrossfade && hovered` | Primary `scale` (`1→1.08`), secondary overlay `opacity` (`0→1`) | `500ms` / `300ms` | `cubic-bezier(0.22,1,0.36,1)` / `ease-out` | `0` | Only triggered by mouse hover |
| `HomePage` hero parallax | Scroll (`useScroll` on hero section) | `heroVisualY` (`0→32`), `heroTextY` (`0→14`) | Continuous scroll-linked | Linear map | `0` | Handled by `MotionConfig` |
| `HomePage` hero text stagger | Mount | `opacity`, `y` (`12/16/14/12→0`) | `0.45s–0.52s` | `[0.22, 1, 0.36, 1]` | `0`, `0.08s`, `0.16s`, `0.24s` | Handled by `MotionConfig` |
| `HandDrawnUnderline` | Mount | Dual SVG `pathLength` (`0→1`), `opacity` (`0→1`) | `0.75s` / `0.6s` | `[0.22, 1, 0.36, 1]` | `0.45s` (`0.48s` on Home), `+0.2s` | Handled by `MotionConfig` |
| `HeroDeskComposition` | Mount + idle loop | Backing sheets `rotate`/`y`; framed print `scale`/`y`; washi `y`/`rotate`; bookmark `y`; mini pen card infinite `y` (`[0,-6,0]`) & `rotate` (`[2,0.5,2]`) | `0.5s–0.75s`; loop `5.5s` | `[0.22, 1, 0.36, 1]` / `easeInOut` | `0`, `0.08s`, `0.14s`, `0.32s`, `0.4s`, `0.42s` | Handled by `MotionConfig` |
| `InteractiveCategoryCard` | Mouse hover | `CategoryIllustration` layered `x`/`y`/`rotate`/`scaleX`/`skewY`; arrow `x` (`0→-5`) | `0.24s–0.38s` | `[0.22, 1, 0.36, 1]` | `0` | Only `e.pointerType === 'mouse'` triggers hover |
| `AuthStudioIllustration` | Infinite ambient loop | Back sheet `y` (`[0,-5,0]`, `6s`), journal `y` (`[0,4,0]`, `5.2s`), pen `rotate` (`[-24,-20,-24]`, `6.5s`) | `5.2s–6.5s` | `easeInOut` | `0`, `0.4s` | Handled by `MotionConfig` |
| `HomePage` & `CatalogPage` filter pill | Active tab change | `layoutId="home-cat-pill"` / `layoutId="catalog-cat-pill"` | `0.26s` / `0.25s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| `ScrollReveal` | Scroll into view (`amount: 0.12`, `once: true`) | `opacity` (`0→1`), `y` (`18→0`) | `0.48s` | `[0.22, 1, 0.36, 1]` | optional (`0.05s * idx` on Categories) | Handled by `MotionConfig` |
| `ToastStack` | Toast add/remove | `layout`, `opacity`, `y` (`14→0→8`), `scale` (`0.96→1→0.96`) | `0.22s` | `[0.22, 1, 0.36, 1]` | `0` | Handled by `MotionConfig` |
| Action buttons (`motion.button`) | Press | `whileTap={{ scale: 0.97 }}` (`0.96` on header cart button, `0.98` on category card) | Default Framer spring | Default Framer | `0` | Handled by `MotionConfig` |

---

## 6. Assets

### Local Raster Images (`src/assets/images/`)
All referenced as **root-relative strings** (`/src/assets/images/...`) in `src/api/mockSeed.ts` and copied into `dist/src/assets` by a custom Vite plugin (`copy-unbundled-src-assets` in `vite.config.ts`). **Action for Next.js migration:** Move these files into `frontend/public/images/...` (or ES-import them) and update URLs accordingly—Vite's `closeBundle` plugin will not run in Next.js.

| Path | Size | Used In |
|---|---|---|
| `/src/assets/images/hero_daftarak_desk_1798700025543.jpg` | 661,080 B | `HERO_IMAGE` -> `HomePage` (`HeroDeskComposition`) |
| `/src/assets/images/product_notebook_linen_1798700025567.jpg` | 599,072 B | Product ID 1 (`DF-NB-101`) |
| `/src/assets/images/product_fountain_pen_1798700025914.jpg` | 494,244 B | Product ID 2 (`DF-PN-204`) |
| `/src/assets/images/product_planner_minimal_1798700027574.jpg` | 625,880 B | Product ID 3 (`DF-PL-302`) |
| `/src/assets/images/product_markers_set_1798700027582.jpg` | 666,663 B | Product ID 4 (`DF-MK-410`) |
| `/src/assets/images/product_desk_organizer_1798700026639.jpg` | 512,981 B | Product ID 5 (`DF-OR-501`) |

Products ID 6–11 have `image_url: null` and render `ProductIllustration` SVGs.

### Inline SVGs
- Brand logo mark: inline SVG in `src/components/Layout.tsx`.
- Noise grain texture: inline `data:image/svg+xml` in `src/index.css`.
- `HandDrawnUnderline`, `CategoryIllustration`, `ProductIllustration`, `AuthStudioIllustration`, and mini pen card inside `HeroDeskComposition`: all inline React SVGs in `src/components/StationeryIllustrations.tsx`.
- UI icons: `lucide-react`.

### External URLs / Static Spec Assets
- **External Google Fonts (`index.html`):** `https://fonts.googleapis.com` and `https://fonts.gstatic.com` loading `IBM Plex Mono` (`400;500`) and `Vazirmatn` (`400;500;600;700`). For Next.js, migrate to `next/font/google` or self-host (note Liara/Iran network reliability).
- **No external image URLs or CDN URLs** are used.
- **Template spec files in `public/assets/aistudio/`:** `123_e353bfb8.txt` and `Front_2c990d4a.txt` (do NOT expose in production `public/` folder).

---

## 7. Data Layer

### Architecture (`src/api/`)
- **`src/api/client.ts`**:
  - `API_BASE_URL`: reads `import.meta.env.VITE_API_BASE_URL`, defaults to `'http://127.0.0.1:8000'`.
  - `API_ENDPOINTS`: `{ auth: '/api/auth/', catalog: '/api/catalog/', inventory: '/api/inventory/', cart: '/api/cart/', orders: '/api/orders/', payments: '/api/payments/', reports: '/api/reports/' }`.
  - `requestBackend<T>(path, options)`: `fetch` with `credentials: 'include'`, `Accept: 'application/json'`, `Content-Type: 'application/json'` (when body present), `X-CSRFToken` read from `csrftoken` cookie on non-GET requests, `timeoutMs = 3500`. Unwraps `{ data: T }` envelope if present, otherwise returns raw JSON.
  - Throws `BackendUnreachableError` on network error, timeout, 5xx, or non-JSON response (switching runtime `dataSourceMode` to `'mock'`).
  - Throws `ApiException` on structured 4xx responses (mapping `401→UNAUTHENTICATED`, `403→FORBIDDEN`, `404→NOT_FOUND`, `400/422→VALIDATION_ERROR`, reading `error.code`/`error.message`/`error.fieldErrors` or `field_errors` or `detail`).
  - `withMockFallback(requestFn, mockFn)`: falls back to isolated `mockServices.ts` backed by `localStorage` key `'daftarak_mock_backend_v1'` ONLY on `BackendUnreachableError`. Never swallows 4xx errors.
- **`src/api/services.ts`**: 7 service modules wrapping `requestBackend` + `withMockFallback`.
- **`src/api/mockSeed.ts`**: Seeds 2 users (`sara.rahimi@example.ir` CUSTOMER, `manager@daftarak.ir` MANAGER), 2 addresses, 5 categories, 11 products (10 active + 1 inactive), 1 cart with 1 item, 5 orders (all major statuses), 5 payments (including 1 `PENDING` refund), 7 reservations, 8 stock movements, 10 status history rows.
- **`src/api/mockServices.ts`**: Local `localStorage` implementation of all endpoints EXCEPT payment verification.

### Every API Call (`src/api/services.ts`)

**`accountsApi` (`/api/auth/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `getSession` | GET | `/api/auth/session/` | — | `User \| null` | `mockAccounts.getSession` |
| `login` | POST | `/api/auth/login/` | `{ email, password }` | `User` | `mockAccounts.login` (ignores password value as long as non-empty!) |
| `switchPreviewRole` | — | *(local only)* | `role: UserRole` | `User \| null` | `mockAccounts.switchPreviewRole` (remove for production!) |
| `register` | POST | `/api/auth/register/` | `{ full_name, email, phone, password }` | `User` | `mockAccounts.register` |
| `logout` | POST | `/api/auth/logout/` | — | `null` | `mockAccounts.logout` |
| `updateProfile` | PATCH | `/api/auth/profile/` | `{ full_name, phone }` | `User` | `mockAccounts.updateProfile` |
| `listAddresses` | GET | `/api/auth/addresses/` | — | `Address[]` | `mockAccounts.listAddresses` |
| `saveAddress` | POST / PATCH | `/api/auth/addresses/` or `/{editId}/` | `Omit<Address, 'id'\|'user_id'\|'created_at'\|'updated_at'>` | `Address` | `mockAccounts.saveAddress` |
| `deleteAddress` | DELETE | `/api/auth/addresses/{addressId}/` | — | `null` | `mockAccounts.deleteAddress` |
| `resetDemoData` | — | *(local only)* | — | `void` | `mockAccounts.resetDemoData` (remove for production!) |

**`catalogApi` (`/api/catalog/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `listCategories` | GET | `/api/catalog/categories/` | `?include_inactive=true` (optional) | `Array<Category & { product_count: number }>` | `mockCatalog.listCategories` |
| `saveCategory` | POST / PATCH | `/api/catalog/categories/` or `/{editId}/` | `{ name, slug, description, sort_order, is_active }` | `Category` | `mockCatalog.saveCategory` |
| `toggleCategoryActive` | POST | `/api/catalog/categories/{categoryId}/toggle-active/` | — | `Category` | `mockCatalog.toggleCategoryActive` |
| `listProducts` | GET | `/api/catalog/products/` | `?q&category_slug&in_stock_only&include_inactive&min_price_rial&max_price_rial&sort&page&page_size` | `PaginatedResponse<ProductView>` | `mockCatalog.listProducts` |
| `getProductBySlug` | GET | `/api/catalog/products/{slug}/` | — | `{ product: ProductView; related: ProductView[] }` | `mockCatalog.getProductBySlug` |
| `saveProduct` | POST / PATCH | `/api/catalog/products/` or `/{editId}/` | `{ name, slug, sku, category_id, summary, description, price_rial, stock_qty, is_active, illustration_key }` | `ProductView` | `mockCatalog.saveProduct` |
| `toggleProductActive` | POST | `/api/catalog/products/{productId}/toggle-active/` | — | `ProductView` | `mockCatalog.toggleProductActive` |

**`inventoryApi` (`/api/inventory/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `getSnapshot` | GET | `/api/inventory/snapshot/` | — | `{ products: ProductView[]; reservations: ...[]; movements: ...[] }` | `mockInventory.getSnapshot` |
| `adjustStock` | POST | `/api/inventory/adjust/` | `{ product_id, delta, reason }` | `ProductView` | `mockInventory.adjustStock` |

**`cartApi` (`/api/cart/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `getCart` | GET | `/api/cart/` | — | `CartSummary \| null` | `mockCart.getCart` |
| `addItem` | POST | `/api/cart/items/` | `{ product_id, quantity }` | `CartSummary` | `mockCart.addItem` |
| `updateItemQuantity` | PATCH | `/api/cart/items/{cartItemId}/` | `{ quantity }` | `CartSummary` | `mockCart.updateItemQuantity` |
| `removeItem` | DELETE | `/api/cart/items/{cartItemId}/` | — | `CartSummary` | `mockCart.removeItem` |

**`ordersApi` (`/api/orders/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `createOrderFromCart` | POST | `/api/orders/` | `{ address_id, customer_note }` | `OrderDetailView` | `mockOrders.createOrderFromCart` |
| `listMyOrders` | GET | `/api/orders/my/` | `?status=...` (optional) | `OrderDetailView[]` | `mockOrders.listMyOrders` |
| `listAllOrders` | GET | `/api/orders/all/` | `?status=...` (optional) | `OrderDetailView[]` | `mockOrders.listAllOrders` |
| `getOrderByNumber` | GET | `/api/orders/{orderNumber}/` | — | `OrderDetailView` | `mockOrders.getOrderByNumber` |
| `cancelOrder` | POST | `/api/orders/{orderNumber}/cancel/` | `{ reason }` | `OrderDetailView` | `mockOrders.cancelOrder` |
| `transitionOrderStatus` | POST | `/api/orders/{orderNumber}/status/` | `{ to_status, note }` | `OrderDetailView` | `mockOrders.transitionOrderStatus` |
| `runScheduler` | POST | `/api/orders/scheduler/run/` | `{ force_expire_all_pending }` | `SchedulerRunSummary` | `mockOrders.runScheduler` |
| `listGlobalHistory` | GET | `/api/orders/history/` | — | `OrderStatusHistory[]` | `mockOrders.listGlobalHistory` |

**`paymentsApi` (`/api/payments/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `initiatePayment` | POST | `/api/payments/initiate/` | `{ order_number }` | `{ payment: Payment; order: OrderDetailView; reused: boolean }` | `mockPayments.initiatePayment` |
| `getPaymentByAuthority` | GET | `/api/payments/authority/{authority}/` | — | `{ payment: Payment; order: OrderDetailView }` | `mockPayments.getPaymentByAuthority` |
| `verifySandboxCallback` | POST | `/api/payments/verify/` | `{ authority, outcome: 'SUCCEEDED' \| 'FAILED' \| 'CANCELLED' }` | `{ payment, order, message, idempotent_replay }` | **NO MOCK** — throws `ApiException({ code: 'NETWORK_ERROR', ... })` when offline |
| `listAllPayments` | GET | `/api/payments/` | — | `Array<Payment & { order_number, order_status, customer_name }>` | `mockPayments.listAllPayments` |
| `completeRefund` | POST | `/api/payments/{paymentId}/complete-refund/` | `{ note }` | `Payment` | `mockPayments.completeRefund` |

**`reportsApi` (`/api/reports/`):**
| Method | HTTP | Path | Request Body / Query | Response (`T`) | Mock |
|---|---|---|---|---|---|
| `getSalesReport` | GET | `/api/reports/sales/` | `?date_from&date_to` | `SalesReport` | `mockReports.getSalesReport` |

### Auth Handling & Client State (`src/context/AppContext.tsx`)
- Assumes **cookie-based Django session auth** (`credentials: 'include'`) + **`csrftoken` cookie** sent as `X-CSRFToken` on mutations.
- No JWT / Bearer tokens are implemented in `src/api/client.ts`.
- Context state: `route`, `searchParams`, `user`, `role` (`'GUEST' | 'CUSTOMER' | 'MANAGER'`), `authLoading`, `cart`, `cartLoading`, `toasts`, `dataSourceMode`, `cartTargetRef`, `flyItems`, `cartBumpKey`.
- On mount, `refreshSession()` calls `accountsApi.getSession()` and, if authenticated, fetches `cartApi.getCart()`.
- On `addToCart` when `!user`, notifies and redirects to `/login` (guest cart merging is `NOT IMPLEMENTED`).

---

## 8. Gaps, Bugs, Mocks & Missing Items

1. **Framework mismatch:** Currently React + Vite SPA with hash routing (`#/...`). **Next.js App Router is `NOT IMPLEMENTED`**. `frontend/liara.json` is **`NOT IMPLEMENTED`**.
2. **All API calls fall back to mock data when unreachable:** `src/api/services.ts` wraps every endpoint except `verifySandboxCallback` in `withMockFallback`. Also `LoginPage` includes two hardcoded demo quick-fill buttons (`sara.rahimi@example.ir` / `demo-customer` and `manager@daftarak.ir` / `demo-manager`), `mockAccounts.login` accepts any non-empty password, `Layout` displays a role-switcher strip in mock mode, and `AdminOverviewPage` exposes a `resetDemoData()` button. **All mocks, preview role switchers, and demo credentials must be removed when connecting to real Django.**
3. **Hardcoded shipping/deadline constants in mock layer:** `src/utils/labels.ts` still exports `FREE_SHIPPING_THRESHOLD_RIAL = 15_000_000`, `FLAT_SHIPPING_RIAL = 650_000`, and `PAYMENT_DEADLINE_MINUTES = 15` (used by `mockServices.ts`). In `CustomerPages.tsx` UI copy those marketing claims were removed, but confirm actual backend rules in `API_CONTRACT.md`.
4. **Font weight `800` not loaded:** Components widely use `font-extrabold` (`800`), but `index.html` only loads `Vazirmatn:wght@400;500;600;700` from Google Fonts (browsers synthesize bold or cap at 700). Load weight `800` during Next.js migration.
5. **`PaymentStatusPage` error-handling bug (`src/pages/CustomerPages.tsx`):** When `sendCallback()` throws `NETWORK_ERROR` (e.g., offline), it calls `setError(...)`. Because the render guard checks `if (error || !payment || !order)`, it wipes out the entire payment summary card and replaces it with `ErrorBanner` instead of showing the error inline above the card.
6. **`AdminProductsPage` form gaps (`src/pages/AdminPages.tsx`):**
   - Takes raw **Rial** integer input (`price_rial`) with Toman preview underneath, rather than accepting Toman input and converting back to Rial.
   - No input field for `description` (state holds `form.description` and submits it, but the UI never renders a textarea for it).
   - `illustration_key` `<select>` is missing `'markers'` and `'organizer'` options present in `src/types/domain.ts`.
   - No image upload input exists (`NOT IMPLEMENTED`).
7. **`AdminOrdersPage` & `AdminPaymentsPage`:** `transitionOrderStatus` and `completeRefund` submit hardcoded/empty notes rather than a note input dialog/field (`NOT IMPLEMENTED`).
8. **Product illustrations fallback:** In `ProductIllustration` (`src/components/StationeryIllustrations.tsx`), keys `'notebook'`, `'pen'`, `'planner'`, `'markers'`, and `'organizer'` share one generic notebook SVG fallback (only `'paper'`, `'ink'`, `'ruler'`, `'binder'`, and `'eraser'` have unique product SVGs, because IDs 1–5 use raster photos).
9. **Static spec files in `public/`:** `public/assets/aistudio/123_e353bfb8.txt` and `Front_2c990d4a.txt` are bundled into `public/` and should be removed from web-served `public/` when migrating.
10. **Unused template dependencies:** `@google/genai`, `dotenv`, `express`, `@types/express`, `tsx` are in `package.json` but unused in this frontend.
11. **Unused export / dead constant:** `IS_MOCK_MODE = false` in `src/api/client.ts` is unused.
12. **Features `NOT IMPLEMENTED`:**
    - Guest cart (`localStorage` cart merged upon login).
    - Password reset / forgot password / email verification pages.
    - Real CSRF preflight endpoint call (relies on `csrftoken` cookie already being set).
    - SSR / SEO metadata per dynamic product/category route (currently static `index.html` tags).
    - `next/image` optimization (currently plain `<img>` with `referrerPolicy="no-referrer"`).
    - `frontend/liara.json` deployment configuration.

---

## Direct Instructions to GitHub Copilot

Follow these rules strictly:

- The exported source is in `frontend/`. It is the visual source of truth: keep its design and motion; do not redesign.
- Keep `frontend/` and `backend/` fully separate, each with its own dependencies, env example, gitignore rules and Liara config.
- If `frontend/` is not Next.js with TypeScript, migrate it to Next.js App Router without visual changes. Replace hash routes with real routes.
- Read `backend/` and `API_CONTRACT.md` before integrating. They are the source of truth for endpoints, fields, auth and errors. Do not invent endpoints; report mismatches. Do not change backend business logic (only CORS/CSRF env settings if required).
- Replace all mocks and demo accounts with real API calls in one central typed client.
- Backend amounts are integer Rial; display Toman (Rial / 10) and convert any Toman input back to Rial.
- API base URL comes from an environment variable. No secrets in client code.
- `frontend/liara.json` uses the Next platform on port 3000. Leave the backend deployment unchanged.
- Run typecheck and build, and report anything not verified. No new tests.
- Work only on `main`: `git pull`, `git add frontend` plus required files by name, commit, `git push origin main`. Never commit `node_modules`, `.next` or `.env` files. No force push.
