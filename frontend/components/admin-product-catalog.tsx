"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { fetchJson } from "@/lib/api";

export type AdminProductSummary = {
  id: number;
  slug: string;
  name: string;
  category: string;
  price_bdt: string;
  cost_bdt: string | null;
  stock: number;
};

function ProductAmountEditor({ product, kind }: { product: AdminProductSummary; kind: "price" | "cost" }) {
  const field = kind === "price" ? "price_bdt" : "cost_bdt";
  const label = kind === "price" ? "Selling price" : "Purchase cost";
  const [value, setValue] = useState(product[field] ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const update = await fetchJson<Partial<Record<"price_bdt" | "cost_bdt", string>>>(`/admin/products/${product.id}/${kind}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: Number(value).toFixed(2) }),
      });
      setValue(update[field] ?? value);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Could not save ${label.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="amount-editor" onSubmit={submit}>
      <input
        type="number"
        aria-label={`${label} for ${product.name} in BDT`}
        min={kind === "price" ? "0.01" : "0"}
        max="500000"
        step="0.01"
        value={value}
        onChange={(event) => { setValue(event.target.value); setSaved(false); setError(""); }}
        disabled={saving}
        required
      />
      <button className="button button-outline amount-save" disabled={saving}>
        {saving ? "Saving…" : `Save ${kind}`}
      </button>
      {saved && <small className="amount-saved" role="status">Saved</small>}
      {error && <small className="amount-error" role="alert">{error}</small>}
    </form>
  );
}

export function AdminProductCatalog({ initialProducts }: { initialProducts: AdminProductSummary[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [creating, setCreating] = useState(false);
  const [published, setPublished] = useState<AdminProductSummary | null>(null);
  const [error, setError] = useState("");
  const categories = [...new Set(products.map(({ category }) => category).filter(Boolean))].sort();

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const fields = Object.fromEntries(data.entries());
    setCreating(true);
    setPublished(null);
    setError("");
    try {
      const product = await fetchJson<AdminProductSummary>("/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          stock: Number(fields.stock),
          price_bdt: Number(fields.price_bdt).toFixed(2),
          cost_bdt: fields.cost_bdt ? Number(fields.cost_bdt).toFixed(2) : null,
        }),
      });
      setProducts((current) => [product, ...current]);
      form.reset();
      setPublished(product);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add the product.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <section className="admin-section" id="admin-products">
      <div className="section-heading">
        <div><span className="eyebrow">CATALOG</span><h2>Manage products</h2><p>New orders use the latest selling price and purchase cost.</p></div>
      </div>
      <details className="admin-create-product">
        <summary><Plus size={18} aria-hidden="true" /> Add product</summary>
        <form className="form-grid admin-product-form" onSubmit={publish}>
          <label>Product name<input name="name" maxLength={150} required /></label>
          <label>Category<input name="category" list="admin-product-categories" maxLength={60} required /></label>
          <datalist id="admin-product-categories">
            {categories.map((category) => <option key={category} value={category} />)}
          </datalist>
          <label>Selling price (BDT)<input type="number" name="price_bdt" min="0.01" max="500000" step="0.01" required /></label>
          <label>Stock<input type="number" name="stock" min="0" max="1000000" step="1" defaultValue="0" required /></label>
          <label>Purchase cost (optional)<input type="number" name="cost_bdt" min="0" max="500000" step="0.01" /></label>
          <label>Image URL (optional)<input type="url" name="image_url" maxLength={500} placeholder="https://…" /></label>
          <label className="full">Description<textarea name="description" rows={3} maxLength={2000} required /></label>
          {error && <p className="full form-error" role="alert">{error}</p>}
          {published && <p className="full success-text" role="status">{published.name} is now in the catalog. <Link href={`/product/${published.slug}`}>View product</Link></p>}
          <div className="full"><button className="button button-dark" disabled={creating}>{creating ? "Publishing…" : "Publish product"}</button></div>
        </form>
      </details>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Product</th><th>Stock</th><th>Selling price (BDT)</th><th>Purchase cost (BDT)</th></tr></thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td><strong>{product.name}</strong>{product.category && <div className="admin-product-category">{product.category}</div>}</td>
                <td>{product.stock}</td>
                <td><ProductAmountEditor product={product} kind="price" /></td>
                <td><ProductAmountEditor product={product} kind="cost" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
