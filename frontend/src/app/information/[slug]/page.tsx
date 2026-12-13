import Link from "next/link";
import { notFound } from "next/navigation";
import { StoreProvider } from "@/components/store-provider";
import { Navigation } from "@/components/navigation";
import { CartDrawer } from "@/components/cart-drawer";
import { Footer } from "@/components/footer";
import { getProduct } from "@/lib/catalog";
const titles: Record<string, string> = { support: "A little assistance.", shipping: "Shipping & returns.", privacy: "Your privacy.", terms: "The considered details." };
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return { title: titles[slug] || "Information" }; }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; if (!titles[slug]) notFound();
  const product = await getProduct();
  return <StoreProvider product={product}><Navigation home={false}/><main className="interior-page" id="main-content"><span className="eyebrow">The studio / information</span><h1>{titles[slug]}</h1><div className="legal-content">
    {slug === "support" && <><p>AURA ONE is a proposed product concept. A customer support address has not been configured for this development store.</p><h2>Accounts & orders</h2><p><Link href="/account">Your account</Link> provides access to order records and password recovery. Guest order references remain available in the browser session used for checkout.</p><h2>Questions about this preview</h2><p>Contact the owner of this project. A verified support email, business address and service hours must be supplied before the store launches.</p></>}
    {slug === "shipping" && <><h2>Shipping</h2><p>{product.shipping}</p><h2>Returns & warranty</h2><p>{product.returns}</p><h2>Development orders</h2><p>Demo orders do not arrange shipment. A sample zero shipping charge is used for checkout testing. No delivery estimate or warranty promise is made.</p></>}
    {slug === "privacy" && <><p>This local development application stores account details, session identifiers, shopping bags and the contact and address details submitted at checkout in its configured database.</p><h2>Cookies & payment details</h2><p>Essential session and CSRF cookies support your bag, sign-in and request security. This implementation includes no analytics or advertising trackers. Payment card details are handled by the payment provider when configured, and are never stored by this application.</p><h2>Before production</h2><p>Use sample information in this preview. The business owner must supply a privacy notice identifying the data controller, lawful purposes, retention periods, contact details, processors and applicable rights before real customer data is collected.</p></>}
    {slug === "terms" && <><p>This is a development demonstration of a proposed sculptural lamp. It is not an offer to supply a verified physical product.</p><h2>Concept configurations</h2><p>Prices, stock and finishes are labelled development fixtures. Final dimensions, materials, electrical specifications, certifications and included accessories are unverified.</p><h2>Orders & payments</h2><p>Demo checkout records a test order and takes no payment. Production commerce requires approved product information, shipping and returns policies, business identity, tax configuration and a configured payment account.</p><h2>Brand identity</h2><p>AURA ONE is a working name. Trademark, domain and commercial availability have not been verified. These preview notes are not a final legal agreement.</p></>}
    <Link className="button button-light" href="/#purchase">Return to AURA ONE ↗</Link></div></main><Footer/><CartDrawer/></StoreProvider>;
}
