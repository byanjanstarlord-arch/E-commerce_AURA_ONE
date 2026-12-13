"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole } from "lucide-react";
import { useStore } from "./store-provider";
import { api, type Order } from "@/lib/api";
import { money } from "@/lib/catalog";
import { Navigation } from "./navigation";
import { CartDrawer } from "./cart-drawer";
import { Footer } from "./footer";

interface CheckoutConfig { demo: boolean; payments_configured: boolean; live_ordering_enabled: boolean; shipping_minor: number | null; }
interface PaymentResult { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; }
interface GatewayOptions { key: string; amount: number; currency: string; order_id: string; name: string; description: string; handler: (result: PaymentResult) => Promise<void>; modal: { ondismiss: () => void }; theme: { color: string }; }
interface GatewayInstance { open: () => void; on: (name: string, callback: () => void) => void; }
declare global { interface Window { Razorpay?: new (options: GatewayOptions) => GatewayInstance; } }
async function loadGateway() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js"; script.async = true;
    script.onload = () => resolve(); script.onerror = () => { script.remove(); reject(new Error("The payment window could not load. Please try again.")); }; document.head.appendChild(script);
  });
}
export function Checkout() {
  const { cart, refresh } = useStore();
  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const key = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(location.search).get("order");
    Promise.all([api<CheckoutConfig>("/checkout/config/"), id ? api<Order>(`/orders/${id}/`) : Promise.resolve(null)])
      .then(([settings, record]) => { if (active) { setConfig(settings); setOrder(record); } })
      .catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function pay(record: Order) {
    setBusy(true); setError("");
    try {
      const payment = await api<{ key_id: string; gateway_order_id: string; amount: number; currency: string }>("/payments/create/", { method: "POST", body: JSON.stringify({ order_id: record.id }) });
      await loadGateway();
      if (!window.Razorpay) throw new Error("The payment provider could not be loaded.");
      const gateway = new window.Razorpay({ key: payment.key_id, amount: payment.amount, currency: payment.currency, order_id: payment.gateway_order_id, name: "AURA ONE", description: "Sculptural desk light", theme: { color: "#302b23" },
        handler: async result => {
          try {
            const verified = await api<Order | { payment_status: string; detail: string }>("/payments/verify/", { method: "POST", body: JSON.stringify({ order_id: record.id, ...result }) });
            if ("id" in verified) setOrder(verified);
            else { setError(verified.detail); setOrder(await api<Order>(`/orders/${record.id}/`)); }
          } catch(e) { setError((e as Error).message); } finally { setBusy(false); }
        },
        modal: { ondismiss: () => { setBusy(false); setError("The payment window was closed. No payment has been confirmed. Check your order status before retrying."); } },
      });
      gateway.on("payment.failed", () => { setBusy(false); setError("The provider reported a payment failure. Check your order status before trying again."); });
      gateway.open();
    } catch(e) { setError((e as Error).message); setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || !config) return;
    setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    key.current ??= crypto.randomUUID();
    try {
      const record = await api<Order>("/orders/", { method: "POST", body: JSON.stringify({
        full_name: form.get("full_name"), email: form.get("email"), demo: config.demo, idempotency_key: key.current,
        shipping_address: { line1: form.get("line1"), line2: form.get("line2"), city: form.get("city"), state: form.get("state"), postal_code: form.get("postal_code"), country: "IN" },
      }) });
      setOrder(record); history.replaceState(null, "", `/checkout?order=${record.id}`);
      await refresh();
      if (record.status === "pending_payment") await pay(record);
      else setBusy(false);
    } catch(e) { setError((e as Error).message); setBusy(false); }
  }
  return <><Navigation home={false}/><main className="interior-page" id="main-content"><Link className="quiet-link" href="/#purchase"><ArrowLeft size={14}/>Back to the object</Link><span className="eyebrow">The last little detail</span><h1>{order ? "A little more atmosphere." : "Make it your own."}</h1>
    <p className="interior-intro">{config?.demo ? "You’re exploring the concept store. This checkout records a demo order without charging you or arranging delivery. Use sample details." : "Review your configuration and order details."}</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    {loading ? <p className="form-notice" role="status">Opening the studio checkout…</p> : order ? <section className="order-confirmation" aria-live="polite"><CheckCircle2 className="confirmation-icon" size={30}/><h2>{order.status === "demo_recorded" ? "Your demo order is recorded." : order.payment_status === "paid" ? "Your payment is confirmed." : "Your order is awaiting payment."}</h2><p>Reference: <code>{order.id}</code></p><p>Order status: {order.status.replaceAll("_", " ")} · Payment: {order.payment_status.replaceAll("_", " ")}</p>{order.items.map((item, i) => <div className="order-summary-item" key={i}><span>{item.name} · {item.variant_name} × {item.quantity}</span><span>{money(item.unit_price_minor * item.quantity, order.currency)}</span></div>)}<p className="summary-total">{money(order.total_minor, order.currency)}</p>{order.is_development && <p className="form-notice">Development record. No real product purchase or delivery is implied.</p>}{order.status === "pending_payment" && <div className="purchase-actions"><button className="button button-light" disabled={busy} onClick={() => pay(order)}>{busy ? "Waiting for the provider…" : "Continue payment"}<ArrowRight size={15}/></button><button className="button" disabled={busy} onClick={async () => { try { setOrder(await api<Order>(`/orders/${order.id}/`)); } catch(e) { setError((e as Error).message); } }}>Refresh status</button></div>}<Link className="button button-light" href="/">Return to the studio <ArrowUpRightIcon/></Link></section> : cart.items.length === 0 ? <section className="order-confirmation"><h2>Your bag is waiting.</h2><p>Choose your finish before moving to checkout.</p><Link href="/#purchase" className="button button-light">Explore AURA ONE <ArrowRight size={16}/></Link></section> : <div className="checkout-grid">
      <form className="checkout-form" onSubmit={submit}><h2>Contact details</h2><div className="field-grid"><Field name="full_name" label="Full name" autoComplete="name" maxLength={150} full/><Field name="email" label="Email address" type="email" autoComplete="email" full/></div><h2 className="form-section">{config?.demo ? "Sample delivery details" : "Delivery details"}</h2><div className="field-grid"><Field name="line1" label="Street address" autoComplete="address-line1" full/><Field name="line2" label="Apartment, suite, etc. (optional)" autoComplete="address-line2" required={false} full/><Field name="city" label="City" autoComplete="address-level2"/><Field name="state" label="State" autoComplete="address-level1"/><Field name="postal_code" label="Postal code" autoComplete="postal-code" pattern="[0-9]{6}" inputMode="numeric" title="Enter a six-digit Indian postal code" maxLength={6}/><div className="field"><label htmlFor="country">Country</label><select id="country" name="country"><option value="IN">India</option></select></div></div><p className="form-notice">{config?.demo ? "Demo shipping is ₹0. Actual shipping, taxes and delivery terms will be supplied before launch." : "Final totals are calculated by the studio’s server."}</p>{config?.demo && <label className="consent-label"><input type="checkbox" required/>I understand this is a demo order. No payment or delivery.</label>}<button className="button button-light" disabled={busy || !config || (!config.demo && !config.live_ordering_enabled)} type="submit">{busy ? "Recording your order…" : config?.demo ? "Place demo order" : "Continue to payment"}<ArrowRight size={16}/></button>{config && !config.demo && !config.live_ordering_enabled && <p className="form-notice">Live ordering is not enabled. Approved product data and payment configuration are required.</p>}<p className="checkout-security"><LockKeyhole size={12}/>Your order total is validated on the server.</p></form>
      <aside className="order-summary"><h2>Your configuration</h2>{cart.items.map(item => <div key={item.id} className="order-summary-item"><div>AURA ONE<p>{item.variant_name} · Qty {item.quantity}</p></div><span>{money(item.total_minor, cart.currency)}</span></div>)}<div className="summary-total"><span>Subtotal</span><span>{money(cart.subtotal_minor, cart.currency)}</span></div><div className="order-summary-item"><span>{config?.demo ? "Demo shipping" : "Shipping"}</span><span>{money(config?.demo ? 0 : config?.shipping_minor || 0, cart.currency)}</span></div><div className="summary-total"><span>Total</span><span>{money(cart.subtotal_minor + (config?.demo ? 0 : config?.shipping_minor || 0), cart.currency)}</span></div><p className="form-notice">Concept product. Sample pricing.<br/>Final specifications, shipping and return policies are to be confirmed.</p><Link className="quiet-link" href="/information/privacy">How your details are stored <ArrowRight size={12}/></Link></aside>
    </div>}
  </main><Footer/><CartDrawer/></>;
}
function ArrowUpRightIcon() { return <ArrowRight size={16} style={{ transform: "rotate(-45deg)" }}/>; }
function Field({ name, label, full, ...props }: { name: string; label: string; full?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div className={`field ${full ? "full" : ""}`}><label htmlFor={name}>{label}</label><input id={name} name={name} required maxLength={200} {...props}/></div>;
}
