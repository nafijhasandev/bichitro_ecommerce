"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Coins } from "lucide-react";
import { useSession } from "@/components/session";
import { ProfilePhotoEditor } from "@/components/profile-photo";
import { DeliveryProfileEditor } from "@/components/delivery-details";
import { ApiError, fetchJson, money, type Order, type Rewards } from "@/lib/api";

type HistoryOrder = Omit<Order, "customer_name">;

export default function AccountPage() {
  const router = useRouter();
  const { session, setSession, signOut } = useSession();
  const [dashboard, setDashboard] = useState<{ email: string; orders: HistoryOrder[]; rewards: Rewards | null } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [signOutError, setSignOutError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const checkingSession = session === undefined;
  const role = session?.role;
  const email = session?.email;
  const data = dashboard?.email === email ? dashboard : null;

  useEffect(() => {
    if (checkingSession) return;
    if (role !== "customer" || !email) {
      router.replace(role === "admin" ? "/admin" : "/login");
      return;
    }
    const request = new AbortController();
    const options = { signal: request.signal };
    async function load() {
      try {
        const rewards = await fetchJson<Rewards>("/auth/rewards", options).catch((error) => {
          if (process.env.NEXT_PUBLIC_DEMO_MODE === "true" && error instanceof ApiError && error.status === 404) return null;
          throw error;
        });
        const orders = await fetchJson<HistoryOrder[]>("/auth/orders", options);
        if (!request.signal.aborted && email) setDashboard({ email, orders, rewards });
      } catch (error) {
        if (request.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) setSession(null);
        else setLoadError(error instanceof Error ? error.message : "Could not load your dashboard.");
      }
    }
    void load();
    return () => request.abort();
  }, [attempt, checkingSession, email, role, router, setSession]);

  async function logout() {
    try {
      await signOut();
      router.replace("/");
    } catch {
      setSignOutError("Could not sign out. Please try again.");
    }
  }

  if (!session || session.role !== "customer") return <main className="account-page container"><p role="status">Loading account…</p></main>;

  const rewards = data?.rewards;
  const coinsNeeded = rewards ? Math.max(0, rewards.redemption_cost - rewards.balance) : 0;

  return <main className="account-page container">
    <header className="admin-heading">
      <div className="account-profile">
        <ProfilePhotoEditor />
        <div><span className="eyebrow">YOUR ACCOUNT</span><h1>{session.full_name || "Your profile"}</h1><p>{session.email}</p></div>
      </div>
      <button type="button" className="button button-outline" onClick={logout}>Sign out</button>
    </header>
    {signOutError && <p role="alert" className="form-error">{signOutError}</p>}
    <DeliveryProfileEditor key={session.email} />
    {loadError ? <div>
      <p role="alert" className="form-error">{loadError}</p>
      <button type="button" className="button button-outline" onClick={() => { setLoadError(""); setAttempt((n) => n + 1); }}>Try again</button>
    </div> : !data ? <p role="status">Loading orders and rewards…</p> : <>
      {rewards && <section className="rewards-card" aria-labelledby="rewards-heading">
        <div className="rewards-icon"><Coins size={24} aria-hidden="true" /></div>
        <div className="rewards-balance">
          <h2 id="rewards-heading">Available coins</h2>
          <strong>{rewards.balance.toLocaleString("en-BD")}</strong>
          {rewards.pending_coins > 0 && <p>{rewards.pending_coins.toLocaleString("en-BD")} coins held for pending orders</p>}
        </div>
        <div className="rewards-progress">
          <p>Earn {rewards.coins_per_order} coins on each confirmed purchase. Use {rewards.redemption_cost.toLocaleString("en-BD")} for {rewards.discount_percent}% off items at checkout.</p>
          <progress aria-label="Progress toward your next discount" max={rewards.redemption_cost} value={Math.min(rewards.balance, rewards.redemption_cost)} />
          <small>{coinsNeeded ? `${coinsNeeded.toLocaleString("en-BD")} more coins to unlock your discount` : "Your discount is available at checkout"}</small>
        </div>
      </section>}
      <section className="admin-section" aria-labelledby="order-history-heading">
        <h2 id="order-history-heading">Your orders</h2>
        {data.orders.length === 0 ? <div className="catalog-empty"><p>Orders you place while signed in will appear here.</p><Link className="button button-dark" href="/#shop">Browse the shop</Link></div> :
          <div className="table-wrap"><table className="admin-table account-orders">
            <thead><tr><th scope="col">Date</th><th scope="col">Order</th><th scope="col">Items</th><th scope="col">Status</th>{rewards && <th scope="col">Coins earned</th>}<th scope="col">Total</th></tr></thead>
            <tbody>{data.orders.map((order) => <tr key={order.transaction_id}>
              <td>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short" })}</td>
              <td>{order.transaction_id}</td>
              <td>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</td>
              <td><span className={`status-pill status-${order.status}`}>{order.status.replace("_", " ")}</span></td>
              {rewards && <td>{order.coins_earned ? `+${order.coins_earned}` : "—"}</td>}
              <td>{money(order.total_bdt)}{order.discount_bdt && Number(order.discount_bdt) > 0 && <small className="account-order-discount">{money(order.discount_bdt)} coin discount</small>}</td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </>}
  </main>;
}
