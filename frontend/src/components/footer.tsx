import Link from "next/link";
export function Footer() {
  return <footer className="site-footer"><div className="footer-top"><Link className="wordmark" href="/">AURA<span>ONE</span></Link><span>One object. One atmosphere.</span><Link href="/#purchase">Explore the collection ↗</Link></div><div className="footer-bottom"><span>© {new Date().getFullYear()} AURA ONE. Design concept.</span><nav aria-label="Footer navigation"><Link href="/information/support">Contact & support</Link><Link href="/information/shipping">Shipping & returns</Link><Link href="/information/privacy">Privacy</Link><Link href="/information/terms">Terms</Link><Link href="/account">Your account</Link></nav><Link href="/#introduction">Back to top ↑</Link></div></footer>;
}
