# বিচিত্রShop.

An ecommerce MVP built from [SRS.md](./SRS.md) with Next.js, FastAPI, MySQL and SSLCOMMERZ hosted checkout.

   Open the complete frontend preview

In VS Code, open a terminal in `E:\ECommercewebsite` and run:

```powershell
cd E:\ECommercewebsite\frontend
npm install
npm run preview
```

Keep that terminal open, then visit <http://localhost:3100>. One command starts the Next.js storefront and a local demo API on port 8200. You can browse, search, use the cart, enter sample checkout details, complete or cancel a **demo** order, and view its status. The preview never charges money or ships goods. Its orders are kept in memory and reset when the preview stops. Port 8200 is the API; if you open it directly, it redirects to the storefront.

Use the theme icon in the header to switch between light and dark mode. The browser remembers your choice; before you choose, the site follows your device setting. The hamburger menu on the left contains shopper and administrator login links.

The preview includes separate shopper and admin sign-in flows. Shopper accounts can be created on the Login page and show orders placed while signed in. The preview admin credentials are `admin@gmail.com` / `admin123`. Preview orders, accounts, and product pricing live in memory and reset when the demo API stops.

Use `npm run preview` for demo login on port 3100. A regular `npm run dev` session expects the FastAPI service. If a regular storefront is already running on port 3100, stop that frontend before starting the preview.

   Run the real FastAPI and MySQL stack

1. Install Docker Desktop and Docker Compose.
2. Copy `.env.example` to `.env`. Set `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, a random `AUTH_SESSION_SECRET` of at least 32 characters, a private `ADMIN_EMAIL` and strong `ADMIN_PASSWORD`, and your SSLCOMMERZ **sandbox** `STORE_ID` and `STORE_PASSWORD`. Set `AUTH_COOKIE_SECURE=true` when serving over HTTPS.
3. Run `docker compose up --build`.
4. Open <http://localhost:3000>. API docs are at <http://localhost:8000/docs>.

The API seeds demonstration products on first start. Shopper Login supports account creation and order history for orders placed while signed in; orders placed as a guest are not attached to an account. Admin login is separate and uses the credentials from `.env`. In the admin dashboard, set purchase cost for each product. New orders save cost snapshots; historical orders without those snapshots show that cost data is missing. Reported profit is gross margin before shipping and overhead, and only includes paid orders with known costs. Checkout needs merchant sandbox credentials. The provider must reach `API_PUBLIC_URL` for redirects and IPN; expose the API using your own public HTTPS URL for end-to-end sandbox testing, update `API_PUBLIC_URL`, and configure the IPN URL in the merchant panel as `https://YOUR_API_HOST/payments/ipn`.

   Local development without Compose

Run MySQL separately, set the same environment values, then:

```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```powershell
cd frontend
npm install
npm run dev
```

The frontend uses `NEXT_PUBLIC_API_URL=http://localhost:8000` by default. Never put merchant credentials in a `NEXT_PUBLIC_` variable.

The `npm run preview` command above is for frontend testing. Real order storage and SSLCOMMERZ sandbox checkout run through FastAPI and MySQL using Docker Compose.

   Production checklist

- Use HTTPS public domains for both apps, strong database credentials, and `SSLCOMMERZ_SANDBOX=false` only after live credentials are issued.
- Set `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`, and `API_PUBLIC_URL` to the deployed origins. Restrict database access and back it up.
- Replace demo product imagery, prices and stock. Establish an operator workflow for fulfillment, refunds and `needs_review` orders.
- Add versioned schema migrations, monitoring, login rate limiting, and email verification before scaling or accepting live traffic. `create_all` is provided only for this MVP's initial schema.

   Architecture

The frontend owns browse/cart UI. The API owns all prices, orders, provider credentials and validation. MySQL stores catalog and orders. The shopper's browser is redirected to SSLCOMMERZ; the API validates the provider response and updates payment state.
