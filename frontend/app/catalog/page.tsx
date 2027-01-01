import Storefront from "@/components/storefront";
import { localProducts } from "@/catalog.local";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  return (
    <Storefront
      initialQuery={params.q || ""}
      initialCategory={Number(params.category) || 0}
      initialProducts={localProducts}
    />
  );
}
