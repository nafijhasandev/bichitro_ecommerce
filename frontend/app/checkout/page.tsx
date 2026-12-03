"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Coins, LockKeyhole, ShoppingBag, ShieldCheck } from "lucide-react";
import { useCart } from "@/components/cart";
import { DeliveryFields } from "@/components/delivery-details";
import { useSession } from "@/components/session";
import { ApiError, fetchJson, money, type DeliveryProfile, type Product, type Rewards } from "@/lib/api";

type CheckoutConfig = { shipping_fee_bdt: string };
type OrderStart = { order_token: string; checkout_url: string };

export default function CheckoutPage() {
  const { lines, subtotal, sync } = useCart();
  const { session } = useSession();
  const customerEmail = session?.role === "customer" ? session.email : null;
  const [savedDetails, setSavedDetails] = useState<{ email: string; profile: DeliveryProfile | null } | null>(null);
  const [editContact, setEditContact] = useState(false);
  const [editAddress, setEditAddress] = useState(false);
  const [coinStatus, setCoinStatus] = useState<{ email: string; rewards: Rewards | null } | null>(null);
  const [redeemFor, setRedeemFor] = useState<string | null>(null);
  const [coinAttempt, setCoinAttempt] = useState(0);
  const [shipping, setShipping] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const loadingDetails = session === undefined || Boolean(customerEmail && savedDetails?.email !== customerEmail);
  const profile: Partial<DeliveryProfile> | null = customerEmail && savedDetails?.email === customerEmail
    ? savedDetails.profile ?? { customer_name: session?.full_name ?? null, email: customerEmail }
    : null;
  const savedContact = Boolean(profile?.customer_name || profile?.email || profile?.phone);
  const savedAddress = Boolean(profile?.address || profile?.city || profile?.postcode);
  const completeContact = Boolean(profile?.customer_name && profile.email && profile.phone);
  const completeAddress = Boolean(profile?.address && profile.city && profile.postcode);
  const rewards = coinStatus?.email === customerEmail ? coinStatus.rewards : null;
  const subtotalCents = Math.round(subtotal * 100);
  const shippingCents = Math.round((shipping ?? 0) * 100);
  const savingsCents = rewards ? Math.round(subtotalCents * rewards.discount_percent / 100) : 0;
  const canRedeem = Boolean(rewards && rewards.balance >= rewards.redemption_cost && savingsCents > 0 &&
    shipping !== null && subtotalCents + shippingCents - savingsCents >= 1000);
  const redeem = canRedeem && customerEmail === redeemFor;
  const total = (subtotalCents + shippingCents - (redeem ? savingsCents : 0)) / 100;
  useEffect(() => {
    Promise.all([fetchJson<CheckoutConfig>("/checkout/config"), fetchJson<Product[]>("/products")])
      .then(([config, products]) => { setShipping(Number(config.shipping_fee_bdt)); sync(products); })
      .catch((err) => setError(err.message));
  }, [sync]);
  useEffect(() => {
    if (!customerEmail) return;
    const request = new AbortController();
    fetchJson<DeliveryProfile>("/auth/profile/delivery", { signal: request.signal })
      .then((profile) => { if (!request.signal.aborted) setSavedDetails({ email: customerEmail, profile }); })
      .catch(() => { if (!request.signal.aborted) setSavedDetails({ email: customerEmail, profile: null }); });
    return () => request.abort();
  }, [customerEmail]);
  useEffect(() => {
    if (!customerEmail) return;
    const request = new AbortController();
    fetchJson<Rewards>("/auth/rewards", { signal: request.signal })
      .then((rewards) => { if (!request.signal.aborted) setCoinStatus({ email: customerEmail, rewards }); })
      .catch(() => { if (!request.signal.aborted) setCoinStatus({ email: customerEmail, rewards: null }); });
    return () => request.abort();
  }, [coinAttempt, customerEmail]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length || shipping === null || loadingDetails || submitting) return;
    setSubmitting(true); setError("");
    const data = new FormData(event.currentTarget);
    const customer = { ...profile, ...Object.fromEntries(data.entries()) };
    try {
      const result = await fetchJson<OrderStart>("/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...customer, expected_total_bdt: total.toFixed(2), redeem_coins: redeem,
          items: lines.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
        }),
      });
      sessionStorage.setItem("nook-last-order", result.order_token);
      window.location.assign(result.checkout_url);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to start checkout.";
      if (message.includes("Cart total changed")) {
        fetchJson<Product[]>("/products").then(sync).catch(() => {});
      }
      if (redeem && err instanceof ApiError && [401, 409].includes(err.status)) {
        setRedeemFor(null);
        setCoinAttempt((value) => value + 1);
      }
      setError(message); setSubmitting(false);
    }
  }

  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  return <main className="container checkout-page">
    <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={15} /><span>Checkout</span></nav>
    <div className="checkout-title">
      <span className="eyebrow">ALMOST THERE</span><h1>Checkout<span>.</span></h1>
      <p>{demoMode ? "Enter your contact and delivery details." : "A few details and your finds are on their way."}</p>
    </div>
    {lines.length === 0 ? <div className="empty-checkout">
      <ShoppingBag size={42} /><h2>Your bag is empty.</h2><p>There&apos;s plenty to discover in the collection.</p>
      <Link href="/#shop" className="button button-dark">Keep exploring</Link>
    </div> : <div className="checkout-grid">
      <form id="checkout-form" onSubmit={submit} className="checkout-form">
        {loadingDetails ? <p role="status">Checking your saved details…</p> : <div key={customerEmail ?? "guest"}>
        <div className="form-section">
          <div className="form-section-head"><span>01</span><div><h2>Contact details</h2><p>Where we can reach you about your order.</p></div></div>
          {!completeContact || editContact ? <DeliveryFields group="contact" details={profile} showSaved={editContact} required /> : null}
          {savedContact && !editContact && <div className="saved-checkout-details">
            <span>{completeContact ? "Using saved contact details" : "Using the contact details already in your profile"}</span>
            <button className="text-button" type="button" onClick={() => setEditContact(true)}>Use different contact details</button>
          </div>}
        </div>
        <div className="form-section">
          <div className="form-section-head"><span>02</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div></div>
          {!completeAddress || editAddress ? <DeliveryFields group="address" details={profile} showSaved={editAddress} required /> : null}
          {savedAddress && !editAddress && <div className="saved-checkout-details">
            <span>{completeAddress ? "Using saved delivery address" : "Using the address details already in your profile"}</span>
            <button className="text-button" type="button" onClick={() => setEditAddress(true)}>Use a different address</button>
          </div>}
        </div></div>}
        <div className="checkout-security"><ShieldCheck size={22} /><div>
          <strong>{demoMode ? "Payment simulation" : "Secure payment"}</strong>
          <p>{demoMode ? "No payment is charged and no items are shipped." : "You'll be redirected to SSLCOMMERZ to finish paying. We never see or store your card details."}</p>
        </div></div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      <aside className="order-summary">
        <h2>Your order <span>({lines.reduce((sum, line) => sum + line.quantity, 0)})</span></h2>
        <div className="summary-items">{lines.map(({ product, quantity }) => <div className="summary-item" key={product.id}>
          <div className="summary-image"><img src={product.image_url} alt="" /><b>{quantity}</b></div>
          <div><strong>{product.name}</strong><span>{product.category}</span></div><b>{money(Number(product.price_bdt) * quantity)}</b>
        </div>)}</div>
        {customerEmail && <div className="checkout-coins">
          <Coins size={19} aria-hidden="true" />
          <div>{rewards ? <>
            <p><strong>{rewards.balance.toLocaleString("en-BD")} available coins</strong></p>
            {canRedeem ? <label><input type="checkbox" checked={redeem} disabled={submitting} onChange={(event) => setRedeemFor(event.target.checked ? customerEmail : null)} />
              Use {rewards.redemption_cost.toLocaleString("en-BD")} coins for {rewards.discount_percent}% off items</label>
              : <p>{rewards.redemption_cost.toLocaleString("en-BD")} coins unlock {rewards.discount_percent}% off items.</p>}
            <small>Earn {rewards.coins_per_order} coins when this order is confirmed.</small>
          </> : <p>{coinStatus?.email === customerEmail ? "Coin balance is temporarily unavailable." : "Checking your coin balance…"}</p>}</div>
        </div>}
        <div className="summary-totals" aria-live="polite">
          <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
          <div><span>Delivery</span><strong>{shipping === null ? "Calculating…" : money(shipping)}</strong></div>
          {redeem && <div><span>Coin discount</span><strong>−{money(savingsCents / 100)}</strong></div>}
          <div className="summary-grand"><span>Total</span><strong>{shipping === null ? "—" : money(total)}</strong></div>
        </div>
        <button form="checkout-form" type="submit" className="button button-dark button-block" disabled={submitting || shipping === null || loadingDetails}>
          {submitting ? "Opening checkout…" : demoMode ? "Continue to checkout" : "Pay securely"}
        </button>
        {!demoMode && <p className="summary-safe"><LockKeyhole size={15} /> Secure checkout powered by SSLCOMMERZ</p>}
      </aside>
    </div>}
  </main>;
}
