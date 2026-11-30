"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetchJson, money } from "@/lib/api";

type Session = { email: string; full_name?: string; role: "customer" | "admin" };
type Order = { transaction_id: string; status: string; created_at: string; subtotal_bdt: string; shipping_bdt: string; total_bdt: string; items: { name: string; quantity: number; unit_price_bdt: string }[] };

export default function AccountPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const current = await fetchJson<Session>("/auth/session");
        if (current.role !== "customer") { router.replace("/admin"); return; }
        const history = await fetchJson<Order[]>("/auth/orders");
        if (active) { setSession(current); setOrders(history); }
      } catch {
        router.replace("/login");
      }
    }
    load();
    return () => { active = false; };
  }, [router]);

  async function logout() {
    try { await fetchJson("/auth/logout", { method: "POST" }); } finally { router.push("/"); }
  }

  return <main className="account-page container">
    <div className="admin-heading"><div><span className="eyebrow">YOUR ACCOUNT</span><h1>{session ? `Hello, ${session.full_name || session.email}` : "Loading account…"}</h1><p>Orders placed while signed in appear here.</p></div><button className="button button-outline" onClick={logout}>Sign out</button></div>
    <section className="admin-section"><h2>Your orders</h2>{orders.length === 0 ? <div className="catalog-empty"><p>No orders are linked to this account yet.</p><Link className="button button-dark" href="/#shop">Browse the shop</Link></div> : <div className="table-wrap"><table className="admin-table"><thead><tr><th>Date</th><th>Order</th><th>Items</th><th>Status</th><th>Total</th></tr></thead><tbody>{orders.map((order) => <tr key={order.transaction_id}><td>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short" })}</td><td>{order.transaction_id}</td><td>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</td><td><span className={`status-pill status-${order.status}`}>{order.status.replace("_", " ")}</span></td><td>{money(order.total_bdt)}</td></tr>)}</tbody></table></div>}</section>
  </main>;
}
