"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark";
const storageKey = "nook-theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const hasManualPreference = useRef(false);

  useEffect(() => {
    const preferred = window.matchMedia("(prefers-color-scheme: dark)");
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch {}
    hasManualPreference.current ||= saved === "dark" || saved === "light";
    const root = document.documentElement;
    const initial = root.dataset.theme === "dark" || root.dataset.theme === "light"
      ? root.dataset.theme
      : preferred.matches ? "dark" : "light";
    root.dataset.theme = initial;
    setTheme(initial);

    function followSystem(event: MediaQueryListEvent) {
      if (hasManualPreference.current) return;
      const next = event.matches ? "dark" : "light";
      root.dataset.theme = next;
      setTheme(next);
    }
    preferred.addEventListener("change", followSystem);
    return () => preferred.removeEventListener("change", followSystem);
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
    hasManualPreference.current = true;
    root.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem(storageKey, next); } catch {}
  }

  return <button
    type="button"
    className="theme-toggle"
    onClick={toggle}
    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    aria-pressed={theme === "dark"}
    title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
  >
    <Sun className="theme-icon-sun" size={19} aria-hidden="true" />
    <Moon className="theme-icon-moon" size={19} aria-hidden="true" />
  </button>;
}
