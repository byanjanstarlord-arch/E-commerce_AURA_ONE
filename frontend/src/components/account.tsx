"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { api, type Order } from "@/lib/api";
import { money } from "@/lib/catalog";
import { Navigation } from "./navigation";
import { Footer } from "./footer";
import { CartDrawer } from "./cart-drawer";
import { useStore } from "./store-provider";

export function Account({ reset = false }: { reset?: boolean }) {
  const [customer, setCustomer] = useState<{ authenticated: boolean; email: string | null } | null>(null);
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useStore();
  useEffect(() => { api<{ authenticated: boolean; email: string | null }>("/auth/me/").then(setCustomer).catch(e => setError(e.message)); }, []);
  useEffect(() => { if (customer?.authenticated) api<Order[]>("/orders/").then(setOrders).catch(e => setError(e.message)); }, [customer]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const values = new FormData(event.currentTarget);
    try {
      if (reset) {
        const query = new URLSearchParams(location.search);
        const result = await api<{ detail: string }>("/auth/password-reset/confirm/", { method: "POST", body: JSON.stringify({ uid: query.get("uid"), token: query.get("token"), password: values.get("password") }) });
        setMessage(result.detail);
      } else if (mode === "recover") {
        const result = await api<{ detail: string }>("/auth/password-reset/", { method: "POST", body: JSON.stringify({ email: values.get("email") }) });
        setMessage(result.detail);
      } else {
        setCustomer(await api(`/auth/${mode}/`, { method: "POST", body: JSON.stringify({ email: values.get("email"), password: values.get("password") }) }));
        await refresh();
      }
    } catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <><Navigation home={false}/><main className="interior-page" id="main-content"><span className="eyebrow">Your corner of the studio</span><h1>{reset ? "A fresh start." : customer?.authenticated ? "Welcome back." : "Make yourself at home."}</h1><p className="interior-intro">{customer?.authenticated ? customer.email : "Sign in to keep your configurations and order history together."}</p>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
    {customer?.authenticated && !reset ? <><button className="text-button account-signout" onClick={async () => { try { await api("/auth/logout/", { method: "POST" }); setCustomer({ authenticated: false, email: null }); setOrders([]); setMode("login"); await refresh(); } catch(e) { setError((e as Error).message); } }}>Sign out</button><h2 className="account-orders-title">Your orders</h2>{orders.length === 0 ? <p className="form-notice">Your first chapter is still to come. <Link href="/#purchase">Explore AURA ONE ↗</Link></p> : orders.map(order => <Link className="order-summary-item" href={`/checkout?order=${order.id}`} key={order.id}><div>AURA ONE · {order.id.slice(0, 8)}<p>{order.status.replaceAll("_", " ")} · {order.payment_status.replaceAll("_", " ")}</p></div><span>{money(order.total_minor, order.currency)} ↗</span></Link>)}</> : <div className="account-form">{!reset && <div className="account-tabs">{(["login", "register", "recover"] as const).map(value => <button key={value} className={mode === value ? "active" : ""} onClick={() => { setMode(value); setError(""); setMessage(""); }}>{value === "login" ? "Sign in" : value === "register" ? "Create account" : "Reset password"}</button>)}</div>}<form onSubmit={submit} className="account-form">{!reset && <div className="field"><label htmlFor="account-email">Email address</label><input type="email" id="account-email" name="email" required autoComplete="email" maxLength={150}/></div>}{(reset || mode !== "recover") && <div className="field"><label htmlFor="account-password">{reset ? "New password" : "Password"}</label><input type="password" id="account-password" name="password" required minLength={mode === "register" || reset ? 10 : undefined} maxLength={128} autoComplete={reset || mode === "register" ? "new-password" : "current-password"}/>{(mode === "register" || reset) && <span className="micro-note">Use at least 10 characters. Avoid common passwords.</span>}</div>}<button className="button button-light" disabled={busy}>{busy ? "One moment…" : reset ? "Save new password" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset instructions"}<ArrowRight size={16}/></button></form>{reset && <Link className="quiet-link" href="/account">Back to sign in <ArrowRight size={14}/></Link>}<p className="form-notice">This is a development storefront. Use a test email and a unique test password.</p></div>}
  </main><Footer/><CartDrawer/></>;
}
