"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { MoveUpRight, RotateCcw, RotateCw, X } from "lucide-react";
import { LampFallback } from "../lamp-fallback";

const ProductViewer = dynamic(() => import("./product-viewer"), { ssr: false, loading: () => <><LampFallback/><span className="inspection-loading" role="status">Opening the product viewer…</span></> });

export function ProductPreview({ finish, reduced, disabled }: { finish: string; reduced: boolean; disabled: boolean }) {
  const openButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(false);
  const [angle, setAngle] = useState(0);
  return <div className="product-preview" role="group" aria-label="Selected finish preview">
    {active ? <>
      <ProductViewer finish={finish} angle={angle} reduced={reduced}/>
      <div className="inspection-controls"><button className="icon-button" aria-label="Rotate product left" onClick={() => setAngle(angle - Math.PI / 6)}><RotateCcw size={16}/></button><span>Drag to explore</span><button className="icon-button" aria-label="Rotate product right" onClick={() => setAngle(angle + Math.PI / 6)}><RotateCw size={16}/></button></div>
      <button className="inspection-close icon-button" aria-label="Show still product preview" onClick={() => { setActive(false); requestAnimationFrame(() => openButton.current?.focus()); }}><X size={17}/></button>
    </> : <><LampFallback/>{!disabled && <button ref={openButton} className="inspection-open" onClick={() => setActive(true)}>Inspect in 3D <MoveUpRight size={14}/></button>}</>}
  </div>;
}
