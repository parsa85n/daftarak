import Storefront from "@/components/storefront";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  return <Storefront initialQuery={params.q || ""} initialCategory={Number(params.category) || 0} />;
}
