import { StoreProvider } from "@/components/store-provider";
import { Account } from "@/components/account";
import { getProduct } from "@/lib/catalog";
export const metadata = { title: "Reset your password", robots: { index: false, follow: false } };
export default async function Page() { return <StoreProvider product={await getProduct()}><Account reset/></StoreProvider>; }
