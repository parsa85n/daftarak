import Storefront from "@/components/storefront";
import { localProducts } from "@/catalog.local";

export default function CategoriesPage() {
  return (
    <Storefront
      initialQuery=""
      initialCategory={0}
      initialProducts={localProducts}
    />
  );
}
