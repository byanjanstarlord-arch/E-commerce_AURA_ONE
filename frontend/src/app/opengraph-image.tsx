import { ImageResponse } from "next/og";
export const alt = "AURA ONE. Light, reimagined. Sculptural lighting concept.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() { return new ImageResponse(<div style={{ background: "#151411", color: "#f5f1e9", width: "100%", height: "100%", display: "flex", padding: "65px", flexDirection: "column", justifyContent: "space-between" }}><div style={{ fontSize: 25, letterSpacing: 9 }}>AURA ONE</div><div style={{ fontSize: 100, fontFamily: "serif" }}>Light, reimagined.</div><div style={{ color: "#d8a66b", fontSize: 18, letterSpacing: 4 }}>ONE OBJECT. A NEW ATMOSPHERE.</div></div>, size); }
