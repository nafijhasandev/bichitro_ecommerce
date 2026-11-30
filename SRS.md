# Software Requirements Specification — AI Shop

Version 1.1 · 25 November 2026

## 1. Purpose and scope

AI Shop is a responsive Bangladesh-focused online store for physical lifestyle goods. This MVP supports browsing, search and category filtering, a browser cart, guest checkout, order tracking, and payment through the SSLCOMMERZ hosted checkout. Store management, customer accounts, coupons, refunds, and shipping carrier integration are outside this release.

## 2. Users and journeys

- **Shopper:** browse products, view details, add quantities to cart, enter delivery details, pay in BDT, and see an order result.
- **Store operator:** load and update catalog data in MySQL and inspect orders through the database. A protected admin UI is future work.
- **Payment provider:** redirect shoppers and send server-to-server Instant Payment Notifications (IPN).

## 3. Functional requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| FR-01 | Display active products with name, image, price, category and availability. | `GET /products` supplies the catalog and the home page renders it. |
| FR-02 | Search product names and descriptions and filter by category. | Filtering updates the visible products without a page reload. |
| FR-03 | Show product details and quantity selection. | Product URL opens details and prevents adding more than available stock. |
| FR-04 | Maintain a cart on the shopper's device. | Cart survives refresh through local storage and supports update/remove. |
| FR-05 | Collect name, email, phone, address, city and postcode at guest checkout. | Invalid or missing values are rejected by both client and API. |
| FR-06 | Recalculate prices and availability on the server. | API ignores client prices, rejects unavailable items, and rejects a changed total until the shopper reviews it. |
| FR-07 | Create an order with immutable item price snapshots and a unique transaction ID. | Order and items persist in MySQL before payment initiation. |
| FR-08 | Initiate SSLCOMMERZ hosted checkout in BDT. | API returns its `GatewayPageURL`; browser redirects there. |
| FR-09 | Verify payment using the SSLCOMMERZ validation API. | Only matching transaction ID, amount, currency and valid provider status can mark an order paid. Repeated callbacks are safe. |
| FR-10 | Accept IPN and success/fail/cancel callbacks. | Success/IPN validate server-side; fail/cancel show a result without claiming payment succeeded. |
| FR-11 | Show order state using a private, unguessable order token. | Result page can read its order and shows pending, paid, or review state. |
| FR-12 | Handle stock changes between checkout and payment. | On validated payment, stock is decremented atomically; if stock ran out, order is marked `needs_review` for manual resolution. |
| FR-13 | Offer light and dark appearance modes. | A visible, keyboard-usable toggle switches the entire store, saves the choice locally, and follows the device preference before a choice is saved. |

## 4. Nonfunctional requirements

- **Stack:** Next.js App Router + TypeScript frontend, FastAPI + SQLAlchemy backend, MySQL 8.4 database, Docker Compose for local setup.
- **Security:** credentials only on the server; CORS limited to configured storefront origin; parameterized ORM queries; no card data stored; HTTPS required for public deployment; no payment status accepted solely from browser parameters or callback body.
- **Reliability:** duplicate payment notifications do not decrement stock twice. Database transactions protect order status and inventory updates. Gateway/network failures leave orders pending.
- **Accessibility:** semantic controls, visible focus, labels, keyboard usable cart and checkout, readable mobile layout.
- **Performance:** catalog is capped at 100 products in this MVP; images load lazily; typical UI interactions do not require full page reloads.
- **Privacy:** guest delivery data is stored for fulfillment. Production operators must define retention, access control, backup and deletion policies before launch.

## 5. Data model and API

- `products`: id, slug, name, description, category, price_bdt, stock, image_url, featured, active.
- `orders`: id, public_token, transaction_id, customer/delivery fields, total_bdt, status, provider_validation_id, created_at.
- `order_items`: order_id, product_id, name_snapshot, unit_price_bdt, quantity.
- Public API: `GET /health`, `GET /products`, `GET /products/{slug}`, `POST /orders`, `GET /orders/{token}`.
- Payment API: `POST /payments/ipn`, `GET|POST /payments/success`, `GET|POST /payments/fail`, `GET|POST /payments/cancel`.

## 6. Assumptions and limits

- One store, physical goods, Bangladesh delivery, BDT only. Shipping is a flat configurable fee; totals remain within SSLCOMMERZ's documented transaction range.
- Product seed data is demonstration content. Images, stock and pricing must be replaced before a real launch.
- A public HTTPS API URL and real sandbox or live merchant credentials are required for gateway callbacks. `localhost` callbacks cannot receive external IPN.
- Refunds, payment disputes, fulfillment and `needs_review` cases require operator handling in this MVP.
- The product URL on the frontend uses a private order token; keep it out of shared screenshots and analytics.

## 7. Verification

1. Run `npm run preview` in `frontend`; verify every frontend journey with demo orders. Demo payment is simulated and clearly labeled.
2. Start Compose and check `/health` and the catalog.
3. Add, change and remove cart items; refresh to confirm persistence.
4. Submit checkout with invalid details and an out-of-stock quantity; confirm validation.
5. In sandbox with a public API URL, complete and cancel payments. Check paid orders only follow gateway validation and duplicate IPNs do not change stock twice.
6. Check desktop and mobile layouts and keyboard navigation.

Payment protocol reference: [SSLCOMMERZ integration documentation](https://developer.sslcommerz.com/doc/v4/).
