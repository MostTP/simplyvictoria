import type { MetadataRoute } from "next";
import { getPublishedProducts } from "@/lib/supabase/store";

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL ||
  "https://www.simplyvictoria1.com"
).replace(/\/+$/, "");

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getPublishedProducts();

  return [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...products.map((product) => ({
      url: `${BASE_URL}/product/${product.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
