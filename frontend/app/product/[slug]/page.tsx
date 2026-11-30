"use client";

import { useEffect, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Heart, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { Product, fetchJson, money } from "@/lib/api";
import { useCart } from "@/components/cart";

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const { add } = useCart();
  useEffect(() => { fetchJson<Product>(`/products/${encodeURIComponent(params.slug)}`).then(setProduct).catch((err) => setError(err.message)); }, [params.slug]);
  if (error) return <main className="container page-message"><h1>We couldn&apos;t find that piece.</h1><p>{error}</p><Link className="button button-dark" href="/#shop">Back to the collection</Link></main>;
  if (!product) return <main className="container page-message"><p>Finding the details…</p></main>;
  return <main className="container detail-page"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={15} /><Link href="/#shop">Shop</Link><ChevronRight size={15} /><span>{product.name}</span></nav><div className="detail-grid"><div className="detail-image"><img src={product.image_url} alt={product.name} /></div><div className="detail-content"><span className="eyebrow">{product.category.toUpperCase()} / {BRAND_NAME}</span><h1>{product.name}</h1><p className="detail-price">{money(product.price_bdt)}</p><div className="detail-divider" /><p className="detail-description">{product.description}</p><p className="stock-text"><span className={product.stock > 0 ? "stock-dot" : "stock-dot empty"} />{product.stock > 0 ? `${product.stock} available` : "Out of stock"}</p><div className="detail-buy"><div className="quantity-control large"><button aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={17} /></button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= product.stock} onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}><Plus size={17} /></button></div><button className="button button-dark" disabled={product.stock === 0} onClick={() => add(product, quantity)}>Add to bag <Heart size={18} /></button></div><div className="detail-perks"><p><Truck size={20} /> Delivery across Bangladesh</p>{process.env.NEXT_PUBLIC_DEMO_MODE !== "true" && <p><ShieldCheck size={20} /> Secure checkout through SSLCOMMERZ</p>}</div></div></div></main>;
}
