import Storefront from "@/components/storefront";
import { localProducts } from "@/catalog.local";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  return (
    <Storefront
      initialQuery={params.q || ""}
      initialCategory={0}
      initialProducts={localProducts}
    />
  );
}
