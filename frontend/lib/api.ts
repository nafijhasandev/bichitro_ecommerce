const API_URL = process.env.NEXT_PUBLIC_DEMO_MODE === "true"
  ? "/api"
  : (process.env.NEXT_PUBLIC_API_URL?.trim() || "/api").replace(/\/+$/, "");

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  price_bdt: string;
  stock: number;
  image_url: string;
  featured: boolean;
};

export type Order = {
  transaction_id: string;
  status: "pending" | "paid" | "needs_review" | "failed" | "cancelled";
  customer_name: string;
  subtotal_bdt: string;
  shipping_bdt: string;
  discount_bdt?: string;
  coins_earned?: number;
  total_bdt: string;
  created_at: string;
  items: { name: string; quantity: number; unit_price_bdt: string }[];
};

export type Rewards = {
  balance: number;
  pending_coins: number;
  coins_per_order: number;
  redemption_cost: number;
  discount_percent: number;
};

export type DeliveryProfile = Record<"customer_name" | "email" | "phone" | "address" | "city" | "postcode", string | null>;

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export const money = (amount: string | number) =>
  `৳${Number(amount).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;

export async function fetchJson<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { credentials: "include", cache: "no-store", ...options });
  } catch {
    throw new Error("Store service is unavailable. Please try again shortly.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (typeof data?.detail === "string") throw new ApiError(data.detail, response.status);
    throw new ApiError(response.status >= 500
      ? "Store service is unavailable. Please try again shortly."
      : "Something went wrong. Please try again.", response.status);
  }
  return response.json() as Promise<T>;
}
