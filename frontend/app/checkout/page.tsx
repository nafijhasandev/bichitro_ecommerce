"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, LockKeyhole, ShoppingBag, ShieldCheck } from "lucide-react";
import { useCart } from "@/components/cart";
import { fetchJson, money, Product } from "@/lib/api";

type CheckoutConfig = { shipping_fee_bdt: string };
type OrderStart = { order_token: string; checkout_url: string };

export default function CheckoutPage() {
  const { lines, subtotal, sync } = useCart();
  const [shipping, setShipping] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([fetchJson<CheckoutConfig>("/checkout/config"), fetchJson<Product[]>("/products")])
      .then(([config, products]) => { setShipping(Number(config.shipping_fee_bdt)); sync(products); })
      .catch((err) => setError(err.message));
  }, [sync]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length) return;
    setSubmitting(true); setError("");
    const data = new FormData(event.currentTarget);
    const customer = Object.fromEntries(data.entries());
    try {
      const result = await fetchJson<OrderStart>("/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...customer, expected_total_bdt: (subtotal + (shipping || 0)).toFixed(2), items: lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })) }) });
      sessionStorage.setItem("nook-last-order", result.order_token);
      window.location.assign(result.checkout_url);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to start checkout.";
      if (message.includes("Cart total changed")) {
        fetchJson<Product[]>("/products").then(sync).catch(() => {});
      }
      setError(message); setSubmitting(false);
    }
  }

  return <main className="container checkout-page"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={15} /><span>Checkout</span></nav><div className="checkout-title"><span className="eyebrow">ALMOST THERE</span><h1>Checkout<span>.</span></h1><p>{process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "Enter your contact and delivery details." : "A few details and your finds are on their way."}</p></div>{lines.length === 0 ? <div className="empty-checkout"><ShoppingBag size={42} /><h2>Your bag is empty.</h2><p>There&apos;s plenty to discover in the collection.</p><Link href="/#shop" className="button button-dark">Keep exploring</Link></div> : <div className="checkout-grid"><form id="checkout-form" onSubmit={submit} className="checkout-form"><div className="form-section"><div className="form-section-head"><span>01</span><div><h2>Contact details</h2><p>Where we can reach you about your order.</p></div></div><div className="form-grid"><label className="full">Full name<input name="customer_name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your full name" /></label><label>Email address<input name="email" type="email" autoComplete="email" required maxLength={150} placeholder="you@example.com" /></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" required pattern="(?:\+?88)?01[3-9][0-9]{8}" minLength={11} maxLength={14} placeholder="01XXXXXXXXX" /></label></div></div><div className="form-section"><div className="form-section-head"><span>02</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div></div><div className="form-grid"><label className="full">Street address<input name="address" autoComplete="street-address" required minLength={5} maxLength={255} placeholder="House, road, area" /></label><label>City<input name="city" autoComplete="address-level2" required minLength={2} maxLength={100} placeholder="Dhaka" /></label><label>Postcode<input name="postcode" autoComplete="postal-code" required pattern="[0-9]{4}" minLength={4} maxLength={4} placeholder="1205" /></label></div></div><div className="checkout-security"><ShieldCheck size={22} /><div><strong>{process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "Payment simulation" : "Secure payment"}</strong><p>{process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "No payment is charged and no items are shipped." : "You'll be redirected to SSLCOMMERZ to finish paying. We never see or store your card details."}</p></div></div>{error && <p className="form-error" role="alert">{error}</p>}</form><aside className="order-summary"><h2>Your order <span>({lines.reduce((sum, line) => sum + line.quantity, 0)})</span></h2><div className="summary-items">{lines.map(({ product, quantity }) => <div className="summary-item" key={product.id}><div className="summary-image"><img src={product.image_url} alt="" /><b>{quantity}</b></div><div><strong>{product.name}</strong><span>{product.category}</span></div><b>{money(Number(product.price_bdt) * quantity)}</b></div>)}</div><div className="summary-totals"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Delivery</span><strong>{shipping === null ? "Calculating…" : money(shipping)}</strong></div><div className="summary-grand"><span>Total</span><strong>{shipping === null ? "—" : money(subtotal + shipping)}</strong></div></div><button form="checkout-form" type="submit" className="button button-dark button-block" disabled={submitting || shipping === null}>{submitting ? "Opening checkout…" : process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? "Continue to checkout" : "Pay securely"}</button>{process.env.NEXT_PUBLIC_DEMO_MODE !== "true" && <p className="summary-safe"><LockKeyhole size={15} /> Secure checkout powered by SSLCOMMERZ</p>}</aside></div>}</main>;
}
