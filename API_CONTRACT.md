# Daftarak API contract

Base URL: `/api`. Requests with a body use `Content-Type: application/json`. JSON
objects with unknown fields are rejected. Monetary amounts are integer IRR. IDs
are positive integers. Paginated collections accept `page` (1-based) and
`page_size` (1–100); the response contains `count`, `page`, `page_size`, and
`results`.

Private endpoints require `Authorization: Token <token>`. Public endpoints do
not require authentication. Staff-only endpoints additionally require a Django
staff account. All timestamps are ISO-8601 UTC strings.

Errors use this shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "یک یا چند فیلد نامعتبر است.",
    "fields": {"quantity": "باید عدد صحیح باشد."}
  }
}
```

`fields` is empty for errors not associated with individual input fields.
Invalid JSON/object shapes and invalid field values return 400; missing
resources return 404; authentication failures return 401; authorization
failures return 403; conflicts return 409; unavailable payment-gateway
responses return 502 or 503.

| Method and path | Access | Purpose and body | Success |
|---|---|---|---|
| `POST /auth/register` | Public | `{username, password, email?}` | 201 `{user, token}` |
| `POST /auth/login` | Public | `{username, password}` | 200 `{user, token}` |
| `POST /auth/logout` | Private | Empty body; invalidates token | 204 |
| `GET /auth/me` | Private | Current profile | 200 `{user}` |
| `PATCH /auth/me` | Private | `{email}` | 200 `{user}` |
| `GET /catalog/products` | Public | Optional `category_id`, pagination | 200 page of products |
| `GET /catalog/products/{product_id}` | Public | Product detail | 200 product |
| `GET /inventory/items` | Private | Optional `product_id`, pagination | 200 page of stock |
| `PUT /inventory/items/{product_id}` | Staff | `{on_hand}`; sets physical stock, not below reservations | 200 stock |
| `GET /cart` | Private | Current cart; prices are current server prices | 200 `{items, total_irr}` |
| `POST /cart/items` | Private | `{product_id, quantity}` | 201 current cart |
| `PATCH /cart/items/{item_id}` | Private | `{quantity}` | 200 current cart |
| `DELETE /cart/items/{item_id}` | Private | Empty body | 204 |
| `GET /orders` | Private | Pagination | 200 page of owned orders |
| `POST /orders` | Private | Empty body; reserves all cart items atomically | 201 order |
| `GET /orders/{order_id}` | Private | Owned order detail | 200 order |
| `POST /orders/{order_id}/cancel` | Private | Empty body; pending orders only | 200 order |
| `POST /payments/{order_id}/start` | Private | **Path ID is an order ID**; starts/reuses its pending checkout | 201 new payment; 200 idempotent reuse |
| `GET /payments/{payment_id}` | Private | Own payment detail | 200 payment |
| `POST /payments/callback` | Public gateway callback | `{payment_id, reference}`; backend verifies reference and amount directly with gateway | 200 payment |
| `GET /reports/sales` | Staff | Sales aggregate | 200 `{paid_order_count, revenue_irr, reconciliation_required_count, sold_units, top_products}` |

Product objects contain `id`, `name`, `sku`, `description`, `price_irr`,
`category`, and `in_stock` (true when a stock row has units available).
Cart line items contain `id`, `product_id`, `name`, `quantity`,
`unit_price_irr`, and `line_total_irr`. Order status values are
`pending_payment`, `paid`, `cancelled`, and `expired`; payment status values are
`pending`, `succeeded`, `failed`, and `reconciliation_required`. A provider
confirmation after an order expires or is cancelled is retained as
`reconciliation_required` and the callback responds with 409; an operator must
reconcile/refund it with the payment provider.

## Gateway adapter

`PAYMENT_GATEWAY_CREATE_URL` accepts a JSON POST with `payment_id`, `amount_irr`
and `callback_url`, and returns `{"reference":"…","checkout_url":"https://…"}`.
`PAYMENT_GATEWAY_VERIFY_URL` accepts `{"reference":"…"}` and returns
`{"verified":true,"status":"paid","amount_irr":<integer>}` (or a non-paid
status). Both requests include bearer authentication when
`PAYMENT_GATEWAY_TOKEN` is configured. The callback payload itself is never
trusted for payment state.

Run the app from `backend/` with `python manage.py ...`. Run demo data with
`python -m catalog.seed_demo` after migrations. Reservation expiry is a separate
process: run `python -m payments.run_scheduler` continuously (or
`python -m payments.run_scheduler --once` from an external scheduler). On Liara,
deploy the web container normally and configure a **separate worker/service**
using the same image, environment and PostgreSQL database with command
`python -m payments.run_scheduler`; do not launch the loop in the web process.
