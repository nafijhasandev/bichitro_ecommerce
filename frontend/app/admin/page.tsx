"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BarChart3, LayoutDashboard, Package, ReceiptText } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { fetchJson, money } from "@/lib/api";
import { AdminIncome, type MonthRevenue } from "@/components/admin-income";
import { AdminOrders, type AdminOrder } from "@/components/admin-orders";
import { AdminProductCatalog, type AdminProductSummary } from "@/components/admin-product-catalog";
import { useSession } from "@/components/session";
import { ProfilePhotoEditor } from "@/components/profile-photo";
import "./portal.css";

type Overview = {
  revenue_this_month_bdt: string;
  revenue_previous_month_bdt: string;
  paid_orders_this_month: number;
  paid_orders_total: number;
  buyers_total: number;
  gross_profit_this_month_bdt: string | null;
  profit_costs_complete: boolean;
  profit_note: string;
  monthly_revenue: MonthRevenue[];
  orders: AdminOrder[];
  products: AdminProductSummary[];
};

const views = [
  { id: "sales-dashboard", title: "Sales dashboard", icon: LayoutDashboard },
  { id: "income-details", title: "Income details", icon: BarChart3 },
  { id: "orders", title: "Orders", icon: ReceiptText },
  { id: "admin-products", title: "Manage products", icon: Package },
] as const;

type View = (typeof views)[number]["id"];

export default function AdminPage() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const role = session?.role;
  const checkingSession = session === undefined;
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState<View>("sales-dashboard");
  const tabs = useRef<Partial<Record<View, HTMLButtonElement>>>({});

  useEffect(() => {
    if (checkingSession) return;
    if (role !== "admin") {
      router.replace(role === "customer" ? "/account" : "/admin/login");
      return;
    }
    const controller = new AbortController();
    async function load() {
      try {
        const report = await fetchJson<Overview>("/admin/overview", { signal: controller.signal });
        if (!controller.signal.aborted) setData(report);
      } catch {
        if (!controller.signal.aborted) setError("Sales data couldn’t load. Please try again.");
      }
    }
    void load();
    return () => controller.abort();
  }, [router, attempt, role, checkingSession]);

  useEffect(() => {
    function readHash() {
      const view = views.find(({ id }) => window.location.hash === `#${id}`);
      setActive(view?.id ?? "sales-dashboard");
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  function select(view: View, focus = false) {
    setActive(view);
    window.history.replaceState(window.history.state, "", `#${view}`);
    if (focus) tabs.current[view]?.focus();
  }

  function handleTabKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % views.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + views.length) % views.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = views.length - 1;
    else return;
    event.preventDefault();
    select(views[next].id, true);
  }

  async function logout() {
    try {
      await signOut();
      router.replace("/admin/login");
    } catch {
      setData(null);
      setError("Sign-out failed. Try again.");
    }
  }

  if (role !== "admin" || !data) return (
    <main className="admin-page container">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button type="button" className="button button-outline" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Try again</button>
        </>
      ) : <p role="status">Loading sales report…</p>}
    </main>
  );

  return (
    <main className="admin-page admin-portal container">
      <header className="portal-toolbar">
        <div className="portal-identity"><span className="eyebrow">ADMIN · {BRAND_NAME}</span><ProfilePhotoEditor /></div>
        <div className="portal-actions">
          <Link className="portal-store-link" href="/">View store <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <button className="button button-outline" type="button" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="portal-tabs" role="tablist" aria-label="Admin sections">
        {views.map(({ id, title, icon: Icon }, index) => (
          <button
            id={`portal-tab-${id}`}
            key={id}
            ref={(element) => { if (element) tabs.current[id] = element; }}
            type="button"
            role="tab"
            aria-controls={`portal-panel-${id}`}
            aria-selected={active === id}
            tabIndex={active === id ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={(event) => handleTabKeys(event, index)}
          >
            <Icon size={17} aria-hidden="true" />
            {title}
          </button>
        ))}
      </div>

      <section className="portal-panel" id="portal-panel-sales-dashboard" role="tabpanel" aria-labelledby="portal-tab-sales-dashboard" hidden={active !== "sales-dashboard"} tabIndex={0}>
        <header className="portal-view-heading"><h1>Sales dashboard</h1><p>Revenue, buyers, and recent orders.</p></header>
        <div className="metric-grid">
          <article className="metric-card"><span>Income this month</span><strong>{money(data.revenue_this_month_bdt)}</strong><small>{data.paid_orders_this_month} paid orders</small></article>
          <article className="metric-card"><span>Previous month</span><strong>{money(data.revenue_previous_month_bdt)}</strong><small>Paid order totals</small></article>
          <article className="metric-card"><span>Paid orders</span><strong>{data.paid_orders_total}</strong><small>All time</small></article>
          <article className="metric-card"><span>Buyers</span><strong>{data.buyers_total}</strong><small>Unique buyers with paid orders</small></article>
          <article className="metric-card"><span>Gross profit this month</span><strong>{data.gross_profit_this_month_bdt === null ? "—" : money(data.gross_profit_this_month_bdt)}</strong><small>{data.profit_costs_complete ? "Before shipping and overhead" : "Purchase costs are missing"}</small></article>
        </div>
        <div className="portal-section-heading">
          <h2>Recent orders</h2>
          <button type="button" className="button button-outline" onClick={() => select("orders", true)}>View all orders</button>
        </div>
        <AdminOrders orders={data.orders.slice(0, 5)} />
      </section>

      <section className="portal-panel" id="portal-panel-income-details" role="tabpanel" aria-labelledby="portal-tab-income-details" hidden={active !== "income-details"} tabIndex={0}>
        <header className="portal-view-heading"><h1>Income details</h1><p>Compare paid revenue across the last six months.</p></header>
        <AdminIncome months={data.monthly_revenue} thisMonth={data.revenue_this_month_bdt} previousMonth={data.revenue_previous_month_bdt} profitNote={data.profit_note} />
      </section>

      <section className="portal-panel" id="portal-panel-orders" role="tabpanel" aria-labelledby="portal-tab-orders" hidden={active !== "orders"} tabIndex={0}>
        <header className="portal-view-heading"><h1>All orders</h1><p>Buyer details, items, and payment status.</p></header>
        <AdminOrders orders={data.orders} />
      </section>

      <section className="portal-panel" id="portal-panel-admin-products" role="tabpanel" aria-labelledby="portal-tab-admin-products" hidden={active !== "admin-products"} tabIndex={0}>
        <AdminProductCatalog initialProducts={data.products} />
      </section>
    </main>
  );
}
