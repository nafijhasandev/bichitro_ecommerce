"use client";

import { FormEvent, useEffect, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetchJson } from "@/lib/api";
import { PasswordField } from "@/components/password-field";
import { profileHref, useSession, type Session } from "@/components/session";

export default function LoginPage() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const [registering, setRegistering] = useState(false);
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
    const body = Object.fromEntries(data.entries());
    try {
      const account = await fetchJson<Session>(registering ? "/auth/register" : "/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      setSession(account);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setBusy(false);
    }
  }

  if (session !== null) return <main className="auth-page container"><p role="status">Opening your account…</p></main>;

  return <main className="auth-page container">
    <section className="auth-card">
      <span className="eyebrow">YOUR ACCOUNT · {BRAND_NAME}</span>
      <h1>{registering ? "Create your account." : "Welcome back."}</h1>
      <p>{registering ? "Create an account to see orders linked to your email." : "Sign in to view your account and order history."}</p>
      <form onSubmit={submit} className="auth-form">
        {registering && <label>Full name<input name="full_name" autoComplete="name" required minLength={2} maxLength={100} /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={150} /></label>
        <PasswordField key={String(registering)} creatingAccount={registering} />
        {registering && <small>Use at least 10 characters.</small>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-dark button-block" disabled={busy}>{busy ? "Please wait…" : registering ? "Create account" : "Sign in"}</button>
      </form>
      <button type="button" className="auth-switch" onClick={() => { setRegistering(!registering); setError(""); }}>
        {registering ? "Already have an account? Sign in" : "New here? Create an account"}
      </button>
      <p className="auth-admin-link"><Link href="/admin/login">Administrator login</Link></p>
    </section>
  </main>;
}
