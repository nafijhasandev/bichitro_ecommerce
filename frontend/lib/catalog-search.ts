import type { Product } from "./api";

export function productCategories(products: Product[]) {
  return [...new Set(products.map(({ category }) => category))].sort((a, b) => a.localeCompare(b));
}

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)?.join(" ") ?? "";
}

export function searchProducts(products: Product[], query: string) {
  const prompt = normalize(query);
  if (!prompt) return [];
  const words = [...new Set(prompt.split(" "))];

  return products
    .map((product) => {
      const name = normalize(product.name);
      const category = normalize(product.category);
      const details = normalize(`${product.description} ${product.slug}`);
      const scores = words.map((word) => {
        if (name.includes(word)) return 4;
        if (category.includes(word)) return 2;
        return details.includes(word) ? 1 : 0;
      });
      const score = scores.every(Boolean)
        ? scores.reduce<number>((total, value) => total + value, 0) + (name.includes(prompt) ? 6 : 0)
        : 0;
      return { product, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ product }) => product);
}
