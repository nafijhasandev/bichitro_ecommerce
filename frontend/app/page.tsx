"use client";

import { useEffect, useMemo, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import Link from "next/link";
import { ArrowUpRight, Heart, Search, Sparkles, Truck, X } from "lucide-react";
import { Product, fetchJson } from "@/lib/api";
import { ProductCard } from "@/components/product-card";
import { HeroLamp } from "@/components/hero-lamp";
import { useCatalogSearch, type CatalogSearch } from "@/components/catalog-search-state";
import { productCategories, searchProducts } from "@/lib/catalog-search";

export default function HomePage() {
  const { search, setSearch } = useCatalogSearch();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [selection, setSelection] = useState<{ search: CatalogSearch; category: string }>();
  const [error, setError] = useState("");
  const [catalogRequest, retryCatalog] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    fetchJson<Product[]>("/products", { signal: request.signal }).then((catalog) => {
      if (!request.signal.aborted) setProducts(catalog);
    }).catch((cause: Error) => {
      if (!request.signal.aborted) setError(cause.message);
    });
    return () => request.abort();
  }, [catalogRequest]);

  const ranked = useMemo(() => {
    if (!products) return [];
    if (search.kind === "text") return searchProducts(products, search.query);
    if (search.kind === "photo") {
      const byId = new Map(products.map((product) => [product.id, product]));
      return search.matches.flatMap((id) => {
        const product = byId.get(id);
        return product ? [product] : [];
      });
    }
    return products;
  }, [products, search]);
  const photoCategory = search.kind === "photo" ? ranked[0]?.category : undefined;
  const category = search.kind === "browse"
    ? search.category ?? ""
    : selection?.search === search ? selection.category : photoCategory ?? "";
  const categories = productCategories(search.kind === "photo" ? ranked : products ?? []);
  const visible = category ? ranked.filter((product) => product.category === category) : ranked;

  function clearSearch() {
    setSelection(undefined);
    setSearch({ kind: "browse" });
  }

  function chooseCategory(category: string) {
    if (search.kind === "browse") setSearch({ kind: "browse", category: category || undefined });
    else setSelection({ search, category });
  }

  return <main>
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <h1>Make room for <em className="hero-joys">little joys.</em></h1>
          <p>Considered pieces for your home, your days, and everything in between. Discover the things you&apos;ll reach for again and again.</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="#shop">Explore the collection</Link>
            <Link className="text-link" href="#story">Get to know us <ArrowUpRight size={17} /></Link>
          </div>
        </div>
        <div className="hero-visual"><HeroLamp /></div>
      </div>
    </section>

    <section className="benefits"><div className="container benefit-grid"><div><Truck size={23} /><span>Delivery across Bangladesh</span></div><div><Heart size={23} /><span>Thoughtfully chosen finds</span></div><div><Sparkles size={23} /><span>Everyday made a little brighter</span></div></div></section>

    <section className="section featured-section" id="featured"><div className="container"><div className="section-heading"><div><span className="eyebrow">THE SHORTLIST</span><h2>A few of our favourites<span>.</span></h2></div><Link href="#shop" className="text-link">Explore everything <ArrowUpRight size={18} /></Link></div><div className="product-grid featured-grid">{(products ?? []).filter((p) => p.featured).slice(0, 3).map((product) => <ProductCard key={product.id} product={product} />)}{error && <p className="error-text">{error}</p>}</div></div></section>

    <section className="story-band" id="story"><div className="container story-grid"><div className="story-image"><img src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=90" alt="Thoughtfully arranged home accessories" /><div className="story-image-label">A softer sort of everyday</div></div><div className="story-copy"><span className="eyebrow">ABOUT {BRAND_NAME}</span><h2>The things around us shape how we feel.</h2><p>We believe the best pieces make ordinary moments feel a little more special. We bring together useful, lovely finds that sit comfortably in real life.</p><p>Nothing complicated. Just good things, chosen with care.</p><Link href="#shop" className="button button-outline">Find your next favourite</Link></div></div></section>

    <section className="section catalog-section" id="shop">
      <div className="container">
        <div className="section-heading catalog-heading">
          <div>
            <span className="eyebrow">THE COLLECTION</span>
            <h2 id="collection-title" tabIndex={-1}>Find your kind of lovely<span>.</span></h2>
            <p>Browse the little things that make a big difference.</p>
          </div>
          <div className="catalog-count">{visible.length} {visible.length === 1 ? "product" : "products"}</div>
        </div>

        <div className="catalog-tools">
          <div className="category-list" role="group" aria-label="Filter by category">
            <button type="button" className={category ? undefined : "active"} aria-pressed={!category} onClick={() => chooseCategory("")}>
              {search.kind === "photo" ? "All matches" : "All"}
            </button>
            {categories.map((name) => (
              <button key={name} type="button" className={category === name ? "active" : undefined} aria-pressed={category === name} onClick={() => chooseCategory(name)}>
                {name}
              </button>
            ))}
          </div>
          {search.kind !== "browse" && (
            <button type="button" className="catalog-clear-search" onClick={clearSearch}>
              <X size={16} aria-hidden="true" /> Clear search
            </button>
          )}
        </div>

        {search.kind !== "browse" && products && (
          <p className="catalog-search-summary" role="status">
            {search.kind === "text"
              ? `${visible.length} results for “${search.query}”`
              : photoCategory
                ? `${visible.length} photo ${visible.length === 1 ? "match" : "matches"}. Closest category: ${photoCategory}.`
                : "No close photo matches."}
          </p>
        )}

        {error ? (
          <div className="catalog-empty">
            <p role="alert">{error}</p>
            <button className="button button-dark" onClick={() => { setError(""); retryCatalog((request) => request + 1); }}>Try again</button>
          </div>
        ) : !products ? (
          <p role="status">Loading the collection…</p>
        ) : visible.length ? (
          <div className="product-grid">{visible.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : (
          <div className="catalog-empty">
            <Search size={30} aria-hidden="true" />
            <h3>No matching products</h3>
            <p>{search.kind === "photo" ? "Try a clear photo that shows one product." : search.kind === "text" ? "Try a product name, category, or fewer words." : "Choose another category or browse the whole collection."}</p>
            <button className="button button-dark" onClick={clearSearch}>Browse all products</button>
          </div>
        )}
      </div>
    </section>
  </main>;
}
