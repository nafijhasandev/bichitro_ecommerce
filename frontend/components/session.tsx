"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, fetchJson } from "@/lib/api";

export type Session = { email: string; full_name?: string | null; role: "customer" | "admin"; avatar?: string | null };

type SessionState = {
  session: Session | null | undefined;
  setSession: (session: Session | null) => void;
  updateAvatar: (account: Session, avatar: string | null) => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

export function profileHref(session: Session) {
  return session.role === "admin" ? "/admin" : "/account";
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, updateSession] = useState<Session | null>();
  const pending = useRef<AbortController | null>(null);

  const setSession = useCallback((next: Session | null) => {
    pending.current?.abort();
    updateSession(next);
  }, []);

  useEffect(() => {
    async function refresh() {
      pending.current?.abort();
      const request = new AbortController();
      pending.current = request;
      try {
        const current = await fetchJson<Session>("/auth/session", { signal: request.signal });
        if (!request.signal.aborted) updateSession(current);
      } catch (error) {
        if (request.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) updateSession(null);
        else updateSession((current) => current ?? null);
      }
    }

    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      pending.current?.abort();
      window.removeEventListener("focus", refresh);
    };
  }, []);

  async function signOut() {
    await fetchJson("/auth/logout", { method: "POST" });
    setSession(null);
  }

  function updateAvatar(account: Session, avatar: string | null) {
    pending.current?.abort();
    updateSession((current) => current?.email === account.email && current.role === account.role ? { ...current, avatar } : current);
  }

  return <SessionContext.Provider value={{ session, setSession, updateAvatar, signOut }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const state = useContext(SessionContext);
  if (!state) throw new Error("useSession must be used within SessionProvider");
  return state;
}
