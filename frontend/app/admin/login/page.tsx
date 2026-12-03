"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetchJson } from "@/lib/api";
import { PasswordField } from "@/components/password-field";
import { profileHref, useSession, type Session } from "@/components/session";

export default function AdminLoginPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (session) router.replace(profileHref(session));
  }, [router, session]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const account = await fetchJson<Session>("/auth/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data.entries())),
      });
      setSession(account);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setBusy(false);
    }
  }

  if (session !== null) return <main className="auth-page container"><p role="status">Checking your session…</p></main>;

  return <main className="auth-page container">
    <section className="auth-card">
      <span className="eyebrow">PRIVATE ADMIN AREA</span>
      <h1>Administrator sign in.</h1>
      <p>Use the administrator credentials configured for this store.</p>
      <form onSubmit={submit} className="auth-form">
        <label>Admin email<input name="email" type="email" autoComplete="username" required maxLength={150} /></label>
        <PasswordField />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-dark button-block" disabled={busy}>{busy ? "Please wait…" : "Sign in to dashboard"}</button>
      </form>
      <p className="auth-admin-link"><Link href="/login">Customer login</Link></p>
    </section>
  </main>;
}
