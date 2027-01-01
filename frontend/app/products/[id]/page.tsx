import Storefront from "@/components/storefront";
import { localProducts } from "@/catalog.local";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Storefront
      initialQuery=""
      initialCategory={0}
      initialProducts={localProducts}
    />
  );
}
