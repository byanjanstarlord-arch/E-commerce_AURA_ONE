export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
let csrfPromise: Promise<void> | null = null;
async function ensureCsrf() {
  if (document.cookie.includes("csrftoken=")) return;
  csrfPromise ??= fetch("/api/v1/auth/csrf/", { credentials: "same-origin" }).then(r => {
    if (!r.ok) throw new ApiError("The studio is temporarily offline. Please try again.", r.status);
  }).finally(() => { csrfPromise = null; });
  await csrfPromise;
}
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  try {
    const method = options.method || "GET";
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) await ensureCsrf();
    const csrf = document.cookie.split("; ").find(c => c.startsWith("csrftoken="))?.split("=")[1] || "";
    const response = await fetch(`/api/v1${path}`, {
      ...options, credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf, ...options.headers },
      signal: options.signal || AbortSignal.timeout(15000),
    });
    if (response.status === 204) return undefined as T;
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload.detail || Object.values(payload).flat().join(" ") || "We couldn’t complete that request. Please try again.";
      throw new ApiError(String(detail), response.status);
    }
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("We couldn’t reach the studio. Check your connection and try again.", 0);
  }
}
export interface CartItem { id: number; variant: string; variant_name: string; color: string; quantity: number; unit_price_minor: number; total_minor: number; }
export interface Cart { items: CartItem[]; subtotal_minor: number; currency: string; count: number; }
export interface Order {
  id: string; status: string; payment_status: string; total_minor: number; currency: string;
  is_development: boolean; items: { name: string; variant_name: string; quantity: number; unit_price_minor: number }[];
}
