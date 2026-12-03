"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { fetchJson, money, Order } from "@/lib/api";
import styles from "./page.module.css";

export default function DemoPaymentPage() {
  const { token } = useParams<{ token: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchJson<Order>(`/orders/${encodeURIComponent(token)}`)
      .then(setOrder).catch((cause) => setError(cause.message));
  }, [token]);

  async function finish(action: "complete" | "cancel") {
    setBusy(true); setError("");
    try {
      await fetchJson(`/demo-payments/${encodeURIComponent(token)}/${action}`, { method: "POST" });
      window.location.assign(`/order/${encodeURIComponent(token)}?return=${action === "complete" ? "success" : "cancel"}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your order.");
      setBusy(false);
    }
  }

  return <main className={styles.page}><div className={styles.card}>
    <div className={styles.icon}><LockKeyhole size={28} /></div>
    <h1>Confirm your order</h1>
    <p className={styles.intro}>This is a simulated payment. No payment is charged and no items are shipped.</p>
    {order ? <>
      <div className={styles.lines}>{order.items.map((item, index) => <div key={index}><span>{item.name} × {item.quantity}</span><strong>{money(Number(item.unit_price_bdt) * item.quantity)}</strong></div>)}<div><span>Delivery</span><strong>{money(order.shipping_bdt)}</strong></div>{Number(order.discount_bdt) > 0 && <div><span>Coin discount</span><strong>−{money(Number(order.discount_bdt))}</strong></div>}<div className={styles.total}><span>Order total</span><strong>{money(order.total_bdt)}</strong></div></div>
      {order.status === "pending" ? <div className={styles.actions}><button className="button button-dark" disabled={busy} onClick={() => finish("complete")}><CheckCircle2 size={18} /> {busy ? "Updating…" : "Complete order"}</button><button className="button button-outline" disabled={busy} onClick={() => finish("cancel")}>Cancel checkout</button></div> : <Link className="button button-dark" href={`/order/${encodeURIComponent(token)}`}>View order status</Link>}
    </> : !error && <p>Loading your order…</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div></main>;
}
