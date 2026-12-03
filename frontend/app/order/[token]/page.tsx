"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check, Clock3, Heart, ShieldAlert } from "lucide-react";
import { fetchJson, money, Order } from "@/lib/api";
import { useCart } from "@/components/cart";

export default function OrderPage() {
  const { token } = useParams<{ token: string }>();
  const { clear } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [returned, setReturned] = useState("");
  useEffect(() => { setReturned(new URLSearchParams(window.location.search).get("return") || ""); }, []);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await fetchJson<Order>(`/orders/${encodeURIComponent(token)}`);
        if (active) { setOrder(result); if (result.status === "paid" || result.status === "needs_review") clear(); }
      } catch (err) { if (active) setError(err instanceof Error ? err.message : "Could not load order."); }
    }
    load(); const timer = setInterval(load, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [token, clear]);
  const paid = order?.status === "paid";
  const review = order?.status === "needs_review";
  const cancelled = order?.status === "cancelled" || returned === "cancel";
  const failed = order?.status === "failed" || returned === "fail";
  const discount = Number(order?.discount_bdt ?? 0);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return <main className="container result-page">
    {error ? <div className="result-card">
      <h1>Order unavailable</h1><p>{error}</p><Link href="/" className="button button-dark">Back to store</Link>
    </div> : !order ? <div className="result-card">
      <Clock3 size={42} /><h1>Checking your order…</h1>
    </div> : <div className="result-card">
      <div className={`result-icon ${paid ? "success" : review ? "review" : "pending"}`}>{paid ? <Check size={35} /> : review ? <ShieldAlert size={35} /> : <Clock3 size={35} />}</div>
      <span className="eyebrow">ORDER {order.transaction_id}</span>
      <h1>{paid ? "Thank you, " + order.customer_name.split(" ")[0] + "!" : review ? "Payment under review" : cancelled ? "Checkout was cancelled" : failed ? "Payment was not completed" : "We’re confirming your payment"}</h1>
      <p>{demoMode ? "No payment was charged and no items will be shipped." : paid ? "Your payment is confirmed." : review ? "Your order needs a manual check. Please contact the store with your order number." : cancelled || failed ? "You can return to the shop whenever you’re ready." : "This page updates when the payment provider confirms your payment."}</p>
      {paid && Boolean(order.coins_earned) && <p><strong>+{order.coins_earned} coins earned</strong></p>}
      <div className="result-items">
        {order.items.map((item, i) => <div key={i}><span>{item.name} × {item.quantity}</span><strong>{money(Number(item.unit_price_bdt) * item.quantity)}</strong></div>)}
        <div><span>Delivery</span><strong>{money(order.shipping_bdt)}</strong></div>
        {discount > 0 && <div><span>Coin discount</span><strong>−{money(discount)}</strong></div>}
        <div className="result-total"><span>Total</span><strong>{money(order.total_bdt)}</strong></div>
      </div>
      <Link href="/#shop" className="button button-dark">Continue shopping</Link>
      {!demoMode && paid && <div className="result-foot"><Heart size={17} /> Little joys, on their way.</div>}
    </div>}
  </main>;
}
