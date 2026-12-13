import fixture from "../../../shared/development-product.json";

export interface Variant {
  id: string; name: string; color: string; price_minor: number; available: boolean; stock: number;
}
export interface Product {
  id: string; name: string; slug: string; description: string; currency: string;
  is_development: boolean; dimensions: string; materials: string; included: string;
  shipping: string; returns: string; variants: Variant[];
}
export const developmentProduct: Product = fixture;
export function money(minor: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
}
export async function getProduct(): Promise<Product> {
  try {
    const response = await fetch(`${process.env.API_INTERNAL_URL || "http://127.0.0.1:8000"}/api/v1/products/aura-one/`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (response.ok) return await response.json();
  } catch { /* Initial HTML remains available when the API is offline. Shopping reports connectivity errors. */ }
  return developmentProduct;
}
