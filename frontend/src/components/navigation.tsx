"use client";
import Link from "next/link";
import { ArrowUpRight, Menu, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useStore } from "./store-provider";

export function Navigation({ home = true }: { home?: boolean }) {
  const { cart, setOpen } = useStore();
  const [menu, setMenu] = useState(false);
  const prefix = home ? "" : "/";
  return <header className="site-header">
    <Link className="wordmark" href="/" aria-label="AURA ONE home">AURA<span>ONE</span></Link>
    <nav className="desktop-nav" aria-label="Main navigation">
      <a href={`${prefix}#object`}>The object</a><a href={`${prefix}#engineering`}>The details</a><a href={`${prefix}#atmosphere`}>The atmosphere</a>
    </nav>
    <div className="nav-actions"><a className="nav-shop" href={`${prefix}#purchase`}>Discover AURA ONE <ArrowUpRight size={14}/></a>
      <button className="bag-button" onClick={() => setOpen(true)} aria-label={`Open bag, ${cart.count} items`}><ShoppingBag size={18} strokeWidth={1.4}/><span>{String(cart.count).padStart(2, "0")}</span></button>
      <button className="menu-toggle icon-button" aria-expanded={menu} aria-controls="mobile-navigation" aria-label={menu ? "Close menu" : "Open menu"} onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
    </div>
    {menu && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">{[["object", "The object"], ["engineering", "The details"], ["atmosphere", "The atmosphere"], ["purchase", "Discover AURA ONE"]].map(([id, label]) => <a key={id} href={`${prefix}#${id}`} onClick={() => setMenu(false)}>{label}<ArrowUpRight size={20}/></a>)}</nav>}
  </header>;
}
