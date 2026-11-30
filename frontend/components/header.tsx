"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./cart";
import { ThemeToggle } from "./theme-toggle";
import { BrandLink } from "./brand-link";
import { HeaderSearch } from "./header-search";
import { HeaderCategories } from "./header-categories";

export function Header() {
  const { count, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  useEffect(() => {
    if (!menu) return;
    function closeOnOutside(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(false);
        menuButton.current?.focus();
      }
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menu]);

  function closeMenu() { setMenu(false); }

  return <>
    <div className="announcement">Thoughtful finds for everyday living <span>·</span> Delivery across Bangladesh</div>
    <header className="site-header" data-storefront="bichitra-shop" data-storefront-mode={demoMode ? "demo" : "store"}><div className="header-inner container">
      <div className="header-leading" ref={menuRef}>
        <button
          type="button"
          ref={menuButton}
          className="menu-button icon-button"
          onClick={() => setMenu((isOpen) => !isOpen)}
          aria-label={menu ? "Close navigation" : "Open navigation"}
          aria-expanded={menu}
          aria-controls={menu ? "store-navigation" : undefined}
        >
          <svg className="menu-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path className="menu-line-top" d="M4 12h16" />
            <path className="menu-line-middle" d="M4 12h16" />
            <path className="menu-line-bottom" d="M4 12h16" />
          </svg>
        </button>
        {menu && <nav className="menu-panel" id="store-navigation" aria-label="Main navigation">
          <div className="menu-panel-links">
            <Link href="/#shop" onClick={closeMenu}>Shop all</Link>
            <Link href="/#featured" onClick={closeMenu}>New &amp; loved</Link>
            <Link href="/#story" onClick={closeMenu}>Our story</Link>
          </div>
          <div className="menu-panel-auth">
            <Link href="/login" onClick={closeMenu}>Login</Link>
            <Link href="/admin/login" onClick={closeMenu}>Admin login</Link>
          </div>
        </nav>}
        <BrandLink onClick={closeMenu} />
      </div>
      <HeaderSearch />
      <div className="header-actions">
        <HeaderCategories />
        <ThemeToggle />
        <button type="button" className="bag-button" onClick={() => setOpen(true)} aria-label={`Open bag with ${count} items`} title="Open bag">
          <ShoppingBag size={21} />{count > 0 && <b>{count}</b>}
        </button>
      </div>
    </div></header>
  </>;
}
