# Daftarak Frontend Handoff

## What is in this frontend

The `frontend/` directory is a separate Next.js App Router application written in TypeScript. It uses Next.js 16, React 19, the App Router's catch-all route for the storefront paths, and one shared typed API client in `frontend/api.ts`. No backend business logic or existing backend files were changed.

The interface is Persian-first, RTL, and responsive. It uses Vazirmatn, a warm paper canvas (`#FAF7F0`), navy structure (`#1F3A5F`), terracotta actions (`#C2410C`), inline stationery SVG artwork, lifted and tilted product cards, image zoom, add-to-cart notices, and a reduced-motion media query. No external product images or locally supplied AI Studio source files were available.

## Routes

- `/`: storefront, product highlights, category links, and search.
- `/catalog`, `/categories`, `/search?q=...`, `/products/{id}`: catalog, categories derived from returned products, search results, and product details.
- `/login`, `/register`: username/password authentication; email is optional on registration.
- `/cart`, `/checkout`: server-backed cart and order creation.
- `/account`, `/account/profile`, `/account/addresses`, `/account/orders`, `/account/orders/{id}`: account summary, email-only profile editing, orders, and order detail.
- `/payments/{id}`: server payment status and gateway checkout link.
- `/admin`, `/admin/inventory`, `/admin/reports`, `/admin/products`, `/admin/categories`, `/admin/orders`, `/admin/payments`: manager dashboard routes. Inventory and sales reports use implemented backend endpoints; unsupported manager operations explain the missing API rather than simulating them.

## API integration and known backend limits

The client uses `NEXT_PUBLIC_API_BASE_URL` and sends `Authorization: Token ...` from session storage. Local development defaults to `http://127.0.0.1:8000`; in production the variable is required and there is no localhost fallback. Requests use only the endpoints documented in the root `API_CONTRACT.md` and implemented by `backend/`:

- Authentication: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET/PATCH /api/auth/me`.
- Catalog: paginated `GET /api/catalog/products` and `GET /api/catalog/products/{product_id}`.
- Cart: `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/{item_id}`, `DELETE /api/cart/items/{item_id}`.
- Orders: `GET/POST /api/orders`, `GET /api/orders/{order_id}`, `POST /api/orders/{order_id}/cancel`.
- Payments: `POST /api/payments/{order_id}/start`, `GET /api/payments/{payment_id}`.
- Inventory: `GET /api/inventory/items`, `PUT /api/inventory/items/{product_id}`.
- Sales report: `GET /api/reports/sales`.

The backend has no category list or category/product management API, no customer address API, no profile fields beyond email, no manager-wide order listing/status transitions, and no manager payment list/refund endpoint. Inventory writes and reports are permission-checked by the backend. The user profile response does not expose a manager role, so the interface does not infer or fabricate one.

Orders are created without an address because the current order endpoint accepts no request body. Payment status is read from the backend; checkout sends the customer to the real gateway `checkout_url`. The interface does not fake payment success or call the backend gateway callback as a user action.

## Live search

The catalog endpoint does not accept a search query. The client fetches the complete active catalog through its supported pagination and filters locally while typing. Search starts at two normalized characters, matches partial text, and filters both suggestions and result products. Normalization applies Unicode compatibility normalization, Persian/Arabic Yeh and Kaf normalization, digit normalization, and removes ZWNJ, tatweel, combining marks, and directional characters; for example, typing `پاک` matches `پاک‌کن`. This avoids adding an unsupported query parameter or changing backend behavior.

## Configuration and checks

- Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_BASE_URL`.
- For Liara, set `NEXT_PUBLIC_API_BASE_URL` to the backend's public HTTPS URL before building/deploying the frontend. Next.js inlines `NEXT_PUBLIC_*` values into the browser bundle at build time, so a runtime-only change will not update an existing build.
- Allow the frontend's exact public origin in the backend's `CORS_ALLOWED_ORIGINS`; `ALLOWED_HOSTS` is the backend hostname only, without scheme or path.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm run build` builds the Next.js application.
- `frontend/liara.json` selects the Next platform on port 3000.
- `.gitignore` excludes `node_modules/`, `.next/`, build output, and environment files while retaining `.env.example`.