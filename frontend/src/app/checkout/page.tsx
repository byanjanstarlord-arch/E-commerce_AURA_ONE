import { getProduct } from "@/lib/catalog";
import { StoreProvider } from "@/components/store-provider";
import { Checkout } from "@/components/checkout";
export const metadata = { title: "Your configuration", robots: { index: false, follow: false } };
export default async function Page() { return <StoreProvider product={await getProduct()}><Checkout/></StoreProvider>; }
