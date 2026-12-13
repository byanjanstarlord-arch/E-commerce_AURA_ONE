import { StoreProvider } from "@/components/store-provider";
import { Storefront } from "@/components/storefront";
import { getProduct } from "@/lib/catalog";
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const product = await getProduct();
  return <StoreProvider product={product}><Storefront no3d={query.no3d !== undefined}/></StoreProvider>;
}
