"use client";

import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";
import { Plus } from "lucide-react";
import { Product, money } from "@/lib/api";
import { useCart } from "./cart";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  return <article className="product-card"><Link href={`/product/${product.slug}`} className="product-image"><img src={product.image_url} alt={product.name} loading="lazy" />{product.featured && <span className="product-badge">A favourite from {BRAND_NAME}</span>}</Link><div className="product-meta"><div><p>{product.category}</p><Link href={`/product/${product.slug}`}>{product.name}</Link><strong>{money(product.price_bdt)}</strong><span className="product-stock">{product.stock > 0 ? `${product.stock} available` : "Sold out"}</span></div><button onClick={() => add(product)} disabled={product.stock === 0} aria-label={`Add ${product.name} to bag`} className="quick-add"><Plus size={20} /></button></div></article>;
}
