"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, X, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "./store-provider";
import { money } from "@/lib/catalog";
import { LampFallback } from "./lamp-fallback";

export function CartDrawer() {
  const { opener, open, setOpen, cart, busy, error, remove, update } = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const previous = opener.current || document.activeElement as HTMLElement | null;
    element.showModal();
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = overflow; requestAnimationFrame(() => previous?.focus()); };
  }, [open, opener]);
  return <dialog ref={dialog} className="cart-dialog" aria-labelledby="bag-title" onCancel={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
    <div className="cart-panel"><div className="drawer-heading"><div><span className="eyebrow">A little more atmosphere</span><h2 id="bag-title">Your bag <sup>({cart.count})</sup></h2></div><button autoFocus aria-label="Close bag" className="icon-button" onClick={() => setOpen(false)}><X size={22}/></button></div>
      <div aria-live="polite">{error && <p className="form-error" role="alert">{error}</p>}</div>
      {cart.items.length === 0 ? <div className="empty-cart"><ShoppingBag size={36} strokeWidth={1}/><h3>Room for something beautiful.</h3><p>Your bag is waiting for a little light.</p><button className="button button-light" onClick={() => setOpen(false)}>Continue exploring <ArrowRight size={16}/></button></div> : <>
      <div className="cart-items">{cart.items.map(item => <article className="cart-item" key={item.id}>
        <div className="cart-thumb" style={{ "--lamp-color": item.color } as React.CSSProperties}><LampFallback small/></div>
        <div className="cart-item-info"><h3>AURA ONE</h3><p>{item.variant_name}</p><span>{money(item.unit_price_minor, cart.currency)}</span><div className="cart-item-controls"><div className="quantity"><button disabled={busy || item.quantity <= 1} aria-label={`Decrease ${item.variant_name} quantity`} onClick={() => update(item.id, item.quantity - 1)}><Minus size={12}/></button><span aria-label="Quantity">{item.quantity}</span><button disabled={busy || item.quantity >= 10} aria-label={`Increase ${item.variant_name} quantity`} onClick={() => update(item.id, item.quantity + 1)}><Plus size={12}/></button></div><button className="icon-button remove-item" disabled={busy} aria-label={`Remove ${item.variant_name}`} onClick={() => remove(item.id)}><Trash2 size={15}/></button></div></div>
      </article>)}</div>
      <div className="cart-summary"><div><span>Subtotal</span><span>{money(cart.subtotal_minor, cart.currency)}</span></div><p>Development pricing. No real payment is taken in demo mode.</p><Link className="button button-light" href="/checkout" onClick={() => setOpen(false)}>Continue to checkout <ArrowRight size={17}/></Link><button className="text-button" onClick={() => setOpen(false)}>Continue exploring</button></div></>}
    </div>
  </dialog>;
}
