import type { Metadata } from "next";
import localFont from "next/font/local";
const manrope = localFont({ src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2", weight: "200 800", display: "swap", variable: "--font-manrope", fallback: ["Arial"] });
const cormorant = localFont({ src: [
  { path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
  { path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2", weight: "400", style: "italic" },
], display: "swap", variable: "--font-cormorant", fallback: ["Georgia"], adjustFontFallback: "Times New Roman" });
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl || "http://127.0.0.1:3000"),
  title: { default: "AURA ONE — Light, reimagined.", template: "%s | AURA ONE" },
  description: "A sculptural desk light. Explore AURA ONE through an interactive study in form, finish, and atmosphere. A proposed product concept.",
  ...(siteUrl ? { alternates: { canonical: "/" } } : {}),
  openGraph: { title: "AURA ONE — Light, reimagined.", description: "One object. A new atmosphere. Explore the sculptural desk lamp concept.", type: "website", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
  robots: siteUrl ? { index: true, follow: true } : { index: false, follow: false },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${manrope.variable} ${cormorant.variable}`}><body><a className="skip-link" href="#main-content">Skip to content</a>{children}</body></html>;
}
