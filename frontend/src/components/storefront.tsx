"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Minus, Plus, Power, RotateCcw } from "lucide-react";
import { useStore } from "./store-provider";
import { Navigation } from "./navigation";
import { CartDrawer } from "./cart-drawer";
import { LampFallback } from "./lamp-fallback";
import { Footer } from "./footer";
import { money } from "@/lib/catalog";
import type { SceneState } from "./product/lamp-scene";
import { useStoryMotion } from "./product/use-story-motion";
import { ProductPreview } from "./product/product-preview";

const LampScene = dynamic(() => import("./product/lamp-scene"), { ssr: false, loading: () => <div className="scene-fallback"><LampFallback/><span className="scene-loading">Preparing the studio</span></div> });
const subscribeMotion = (callback: () => void) => { const media = matchMedia("(prefers-reduced-motion: reduce)"); media.addEventListener("change", callback); return () => media.removeEventListener("change", callback); };
const motionSnapshot = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeViewport = (callback: () => void) => { const media = matchMedia("(max-width: 767px), (max-width: 1023px) and (max-aspect-ratio: 5/4)"); media.addEventListener("change", callback); return () => media.removeEventListener("change", callback); };
const viewportSnapshot = (): boolean | null => matchMedia("(max-width: 767px), (max-width: 1023px) and (max-aspect-ratio: 5/4)").matches;
const serverViewport = (): boolean | null => null;

export function FinishSelector({ compact = false }: { compact?: boolean }) {
  const { product, finish, setFinish } = useStore();
  return <fieldset className={`finish-selector ${compact ? "compact" : ""}`}><legend>{compact ? "Explore the finishes" : "Prototype finish"}</legend><div className="swatches">{product.variants.map(variant => <label className={`swatch-label ${finish === variant.id ? "selected" : ""}`} key={variant.id} title={variant.name}>
    <input type="radio" name={compact ? "preview-finish" : "product-finish"} value={variant.id} aria-label={variant.name} checked={finish === variant.id} onChange={() => setFinish(variant.id)} disabled={!variant.available}/>
    <span className="swatch" style={{ backgroundColor: variant.color }}>{finish === variant.id && <Check size={11} color={variant.id === "obsidian" ? "#fff" : "#201b16"}/>}</span><span className="swatch-name">{variant.name}</span>
  </label>)}</div></fieldset>;
}

export function Storefront({ no3d = false }: { no3d?: boolean }) {
  const { product, finish, add, busy } = useStore();
  const variant = product.variants.find(v => v.id === finish)!;
  const stage = useRef<HTMLDivElement>(null);
  const state = useRef<SceneState>({ progress: 0, pointerX: 0, pointerY: 0, rotation: 0, illuminated: true });
  const [lightOn, setLightOn] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const mobile = useSyncExternalStore(subscribeViewport, viewportSnapshot, serverViewport);
  const [mobile3d, setMobile3d] = useState(false);
  const show3d = !no3d && (mobile === false || mobile3d);
  const reduced = useSyncExternalStore(subscribeMotion, motionSnapshot, () => false);
  const registerInvalidate = useCallback((callback?: () => void) => { state.current.invalidate = callback; if (callback) setMobile3d(true); }, []);
  useStoryMotion(stage, state, mobile, reduced);
  useEffect(() => { state.current.illuminated = lightOn; state.current.invalidate?.(); }, [lightOn]);
  useEffect(() => { state.current.invalidate?.(); }, [finish]);
  return <>
    <Navigation/>
    <main id="main-content">
      <div className="story" ref={stage} onPointerMove={event => { if (event.pointerType === "mouse" && !reduced) { state.current.pointerX = event.clientX / window.innerWidth * 2 - 1; state.current.pointerY = event.clientY / window.innerHeight * 2 - 1; state.current.invalidate?.(); } }}>
        <div className="scene-layer" aria-hidden="true" data-illuminated={lightOn} style={{ "--lamp-color": variant.color } as React.CSSProperties}>{!show3d ? <div className={`scene-fallback ${lightOn ? "" : "light-is-off"}`}><LampFallback/>{no3d && <p>Lightweight product preview</p>}</div> : <LampScene state={state} finish={variant.color} reduced={reduced} registerInvalidate={registerInvalidate}/>}</div>
        <div className="story-sections">
          <section className="hero story-scene" id="introduction" aria-labelledby="hero-title">
            <div className="hero-content"><p className="eyebrow"><span className="eyebrow-line"/>A study in light & form</p>
              <h1 id="hero-title">A different<br/>kind of <em>light.</em></h1>
              <p className="hero-description">Designed to transform<br/>the way your space feels.</p>
              <a className="button button-light hero-cta" href="#object">Discover AURA ONE <ArrowUpRight size={17}/></a>
              <a className="quiet-link" href="#engineering">Explore the details <span>↗</span></a>
            </div>
            {mobile && !no3d && <button className="mobile-3d-control" disabled={mobile3d} onClick={() => setMobile3d(true)}>{mobile3d ? "3D enabled" : "Explore in 3D"}<ArrowUpRight size={13}/></button>}
            <span className="vertical-caption">One object. A new atmosphere.</span>
            <div className="hero-bottom"><a href="#object" className="scroll-cue"><span className="scroll-circle"><ArrowDown size={15}/></span>Scroll to discover</a><div className="hero-product-caption"><span>AURA ONE</span><span>Sculptural desk light</span></div><div className="hero-edition"><span>THE FIRST EDITION</span><span>A design concept, brought to light.</span></div></div>
            <div className="hero-scene-count"><span>01</span><span className="count-rule"/>09</div>
          </section>
          <section className="story-scene scene-right" id="object" aria-labelledby="object-title"><div className="story-copy"><span className="eyebrow">The object</span><h2 id="object-title">Form follows<br/><em>feeling.</em></h2><p>A floating shade. A slender silhouette.<br/>An object that feels at home, even before the light comes on.</p><a href="#engineering" className="editorial-link">Look a little closer <ArrowRight size={16}/></a></div><span className="scene-index">02 / THE OBJECT</span></section>
          <section className="story-scene scene-detail" id="finishes" aria-labelledby="finishes-title"><div className="story-copy"><span className="eyebrow">A finish for your space</span><h2 id="finishes-title">A surface with<br/><em>quiet depth.</em></h2><p>Three prototype finishes. Explore the way each surface catches the light.</p><FinishSelector compact/><div className="rotate-control"><RotateCcw size={14}/><label htmlFor="rotate-lamp">Rotate the object</label><input id="rotate-lamp" type="range" disabled={no3d} min="-180" max="180" defaultValue="0" onChange={event => { if (mobile && !mobile3d) setMobile3d(true); state.current.rotation = Number(event.target.value) * Math.PI / 180; state.current.invalidate?.(); }}/></div><span className="micro-note">Prototype finish configurations.</span></div><span className="scene-index">03 / THE SURFACE</span></section>
          <section className="story-scene scene-right" id="engineering" aria-labelledby="engineering-title"><div className="story-copy"><span className="eyebrow">Considered, piece by piece</span><h2 id="engineering-title">Every detail<br/>has a <em>purpose.</em></h2><p>The concept, deconstructed. A shaped metal shade, a light diffuser, and a balanced foundation.</p><div className="construction-labels"><span><b>01</b> Floating shade</span><span><b>02</b> Light diffuser</span><span><b>03</b> Stem & weighted base</span></div><span className="micro-note">Procedural design study. Final construction to be confirmed.</span></div><span className="scene-index">04 / THE DETAILS</span></section>
          <section className="story-scene" id="atmosphere" aria-labelledby="atmosphere-title"><div className="story-copy"><span className="eyebrow">The space between light & shadow</span><h2 id="atmosphere-title">Not just light.<br/><em>Atmosphere.</em></h2><p>A warmer corner. A quieter evening.<br/>See how a single light can change the feeling of a space.</p><button className="light-control" aria-pressed={lightOn} onClick={() => setLightOn(!lightOn)}><Power size={16}/>{lightOn ? "Light on" : "Light off"}<span className={`toggle-track ${lightOn ? "on" : ""}`}><span/></span></button><span className="micro-note">An artistic lighting simulation, not a photometric measurement.</span></div><span className="scene-index">05 / THE ATMOSPHERE</span></section>
          <section className="story-scene" id="context" aria-labelledby="context-title"><div className="story-copy"><span className="eyebrow">An everyday ritual</span><h2 id="context-title">Find your own<br/><em>atmosphere.</em></h2><p>For the last page of a good book.<br/>For an idea that can’t wait until morning.<br/>For a little space of your own.</p><a className="editorial-link" href="#purchase">Make room for AURA ONE <ArrowRight size={16}/></a></div><span className="scene-index">06 / IN YOUR SPACE</span></section>
          <section className="story-scene scene-handoff" id="your-aura" aria-labelledby="handoff-title"><div className="story-copy"><span className="eyebrow">The considered object</span><h2 id="handoff-title">Make it<br/><em>your own.</em></h2><p>One silhouette. A different expression.<br/>Find the finish that feels like your space.</p><div className="handoff-configuration"><span className="handoff-swatch" style={{ backgroundColor: variant.color }}/><span>{variant.name}</span><span>{money(variant.price_minor, product.currency)}</span></div><a href="#purchase" className="button button-light">Choose your finish <ArrowUpRight size={16}/></a>{product.is_development && <span className="micro-note">Prototype configuration · Development pricing</span>}</div><span className="scene-index">07 / YOUR AURA</span></section>
        </div>
      </div>
      <section className="purchase-section" id="purchase" aria-labelledby="purchase-title">
        <div className="purchase-heading"><span className="eyebrow">Your space. Your light.</span><h2 id="purchase-title">Bring AURA ONE <em>home.</em></h2><span className="section-marker">08 / THE FIRST EDITION</span></div>
        <div className="purchase-grid"><div className="purchase-image" style={{ "--lamp-color": variant.color } as React.CSSProperties}><ProductPreview finish={variant.color} reduced={reduced} disabled={no3d}/><span className="image-caption">AURA ONE / {variant.name}</span></div>
          <div className="purchase-info"><div className="purchase-name"><h3>AURA ONE</h3><span>{money(variant.price_minor, product.currency)}</span></div><p className="product-subtitle">Sculptural desk light</p><p className="product-description">{product.description}</p><FinishSelector/><div className="selected-finish"><span>{variant.name}</span><span>{variant.available ? "Available in demo" : "Unavailable"}</span></div>
          <div className="purchase-actions"><div className="quantity"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={14}/></button><span aria-live="polite">{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= 10} onClick={() => setQuantity(quantity + 1)}><Plus size={14}/></button></div><button className="button button-dark" disabled={busy || !variant.available} onClick={() => add(quantity)}>{busy ? "Adding to your bag…" : "Add to bag"}<ArrowRight size={17}/></button></div>
          {product.is_development && <p className="development-note">Concept store · Sample price and inventory. Demo checkout only; no payment is collected.</p>}
          <div className="product-accordions">{[["The considered details", product.materials + ". Dimensions: " + product.dimensions + "."], ["What’s included", product.included], ["Shipping & returns", product.shipping + " " + product.returns]].map(([title, content]) => <details key={title}><summary>{title}<Plus size={15}/></summary><p>{content}</p></details>)}</div>
          </div>
        </div>
      </section>
      <section className="closing-section" aria-labelledby="closing-title"><span className="eyebrow">Light, reimagined.</span><h2 id="closing-title">Make room<br/>for better <em>light.</em></h2><a href="#purchase" className="closing-link" aria-label="Explore AURA ONE purchase options"><ArrowUpRight strokeWidth={1} size={48}/></a><span className="closing-caption">AURA ONE · A design concept</span></section>
    </main><Footer/><CartDrawer/>
  </>;
}
