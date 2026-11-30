"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { fetchJson, money, Product } from "@/lib/api";

export type CartLine = { product: Product; quantity: number };
type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (value: boolean) => void;
  add: (product: Product, quantity?: number) => void;
  update: (id: number, quantity: number) => void;
  sync: (products: Product[]) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "nook-market-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setLines(saved.filter((item) => item?.product?.id && item.quantity > 0));
    } catch { /* Ignore damaged local cart data. */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)); }, [lines, loaded]);

  function add(product: Product, quantity = 1) {
    setLines((old) => {
      const existing = old.find((line) => line.product.id === product.id);
      if (existing) return old.map((line) => line.product.id === product.id
        ? { product, quantity: Math.min(product.stock, line.quantity + quantity) } : line);
      return [...old, { product, quantity: Math.min(product.stock, quantity) }];
    });
  }
  function update(id: number, quantity: number) {
    setLines((old) => old.map((line) => line.product.id === id
      ? { ...line, quantity: Math.min(line.product.stock, quantity) } : line)
      .filter((line) => line.quantity > 0));
  }
  const clear = useCallback(() => setLines([]), []);
  const sync = useCallback((products: Product[]) => {
    const latest = new Map(products.map((product) => [product.id, product]));
    setLines((old) => old.flatMap((line) => {
      const product = latest.get(line.product.id);
      return product && product.stock > 0
        ? [{ product, quantity: Math.min(line.quantity, product.stock) }]
        : [];
    }));
  }, []);
  useEffect(() => {
    if (!loaded) return;
    fetchJson<Product[]>("/products").then(sync).catch(() => {
      // The saved cart remains available while the catalog service is offline.
    });
  }, [loaded, sync]);
  const value: CartContextValue = {
    lines, count: lines.reduce((n, line) => n + line.quantity, 0),
    subtotal: lines.reduce((n, line) => n + Number(line.product.price_bdt) * line.quantity, 0),
    open, setOpen, add, update, sync, clear,
  };
  return <CartContext.Provider value={value}>{children}<CartDrawer /></CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("CartProvider is missing");
  return value;
}

function CartDrawer() {
  const { lines, subtotal, open, setOpen, update } = useCart();
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpen(false); return; }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled])'
      ));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); previousFocus?.focus(); };
  }, [open, setOpen]);
  return <>
    {open && <div className="drawer-backdrop" onClick={() => setOpen(false)} />}
    <aside ref={drawerRef} className={`cart-drawer ${open ? "is-open" : ""}`} role="dialog" aria-modal={open} aria-label="Shopping cart" aria-hidden={!open}>
      <div className="drawer-head"><div><span className="eyebrow">YOUR BAG</span><h2>Good choices.</h2></div><button ref={closeRef} className="icon-button" onClick={() => setOpen(false)} aria-label="Close cart"><X size={22} /></button></div>
      <div className="drawer-items">
        {lines.length === 0 ? <div className="empty-cart"><ShoppingBag size={38} strokeWidth={1.4} /><h3>Your bag is empty</h3><p>Find something you love and add it here.</p><button className="button button-dark" onClick={() => setOpen(false)}>Explore products</button></div>
          : lines.map(({ product, quantity }) => <div className="drawer-item" key={product.id}>
            <img src={product.image_url} alt="" /><div className="drawer-item-info"><p className="item-category">{product.category}</p><Link href={`/product/${product.slug}`} onClick={() => setOpen(false)}>{product.name}</Link><strong>{money(product.price_bdt)}</strong><div className="quantity-control"><button onClick={() => update(product.id, quantity - 1)} aria-label={`Decrease ${product.name}`}><Minus size={14} /></button><span>{quantity}</span><button onClick={() => update(product.id, quantity + 1)} disabled={quantity >= product.stock} aria-label={`Increase ${product.name}`}><Plus size={14} /></button></div></div><button className="remove-button" onClick={() => update(product.id, 0)} aria-label={`Remove ${product.name}`}><Trash2 size={17} /></button>
          </div>)}
      </div>
      {lines.length > 0 && <div className="drawer-footer"><div className="subtotal-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><p>Shipping calculated at checkout.</p><Link href="/checkout" className="button button-dark button-block" onClick={() => setOpen(false)}>Continue to checkout</Link></div>}
    </aside>
  </>;
}
