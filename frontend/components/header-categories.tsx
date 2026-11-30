"use client";

import { ChevronDown, LayoutGrid } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { fetchJson, type Product } from "@/lib/api";
import { productCategories } from "@/lib/catalog-search";
import { useCatalogSearch, useOpenCatalog } from "./catalog-search-state";

export function HeaderCategories() {
  const { search } = useCatalogSearch();
  const openCatalog = useOpenCatalog();
  const panelId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<string[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const selected = search.kind === "browse" ? search.category ?? "" : undefined;

  useEffect(() => {
    if (!open) return;
    const request = new AbortController();
    fetchJson<Product[]>("/products", { signal: request.signal }).then((products) => {
      if (!request.signal.aborted) setCategories(productCategories(products));
    }).catch(() => {
      if (!request.signal.aborted) setLoadFailed(true);
    });
    return () => request.abort();
  }, [open, attempt]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function choose(category?: string) {
    setOpen(false);
    openCatalog({ kind: "browse", category });
  }

  return (
    <div className="header-categories" ref={wrapper}>
      <button
        type="button"
        className="header-categories-trigger"
        ref={trigger}
        aria-label="All categories"
        title="All categories"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => { setLoadFailed(false); setOpen((isOpen) => !isOpen); }}
      >
        <LayoutGrid size={17} aria-hidden="true" />
        <span>All categories</span>
        <ChevronDown size={14} className="header-categories-chevron" aria-hidden="true" />
      </button>
      {open && (
        <nav className="header-categories-panel" id={panelId} aria-label="Browse product categories">
          <button type="button" aria-current={selected === "" ? "true" : undefined} onClick={() => choose()}>
            View all products
          </button>
          {categories?.map((category) => (
            <button
              type="button"
              key={category}
              aria-current={selected === category ? "true" : undefined}
              onClick={() => choose(category)}
            >
              {category}
            </button>
          ))}
          {!categories && !loadFailed && <p role="status">Loading categories…</p>}
          {loadFailed && (
            <>
              <p role="status">Couldn’t load categories.</p>
              <button type="button" onClick={() => { setLoadFailed(false); setAttempt((value) => value + 1); }}>
                Try again
              </button>
            </>
          )}
        </nav>
      )}
    </div>
  );
}
