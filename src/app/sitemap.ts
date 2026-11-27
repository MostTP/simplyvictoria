import type { MetadataRoute } from "next";

const WP_BASE_URL =
  process.env.NEXT_PUBLIC_WP_URL?.replace(/\/+$/, "") ||
  "https://simplyvictoria1.com";
const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_WP_GRAPHQL_URL || `${WP_BASE_URL}/graphql`;
const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_WP_URL ||
  "https://simplyvictoria1.com"
).replace(/\/+$/, "");

const GET_PRODUCT_IDS = `
  query GetSitemapProducts($after: String) {
    products(first: 100, after: $after) {
      nodes { databaseId }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

type ProductsResponse = {
  data?: {
    products?: {
      nodes: { databaseId: number }[];
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  errors?: { message?: string }[];
};

async function getProductIds() {
  const productIds: number[] = [];
  let after: string | null = null;

  while (true) {
    const response = await fetch(GRAPHQL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: GET_PRODUCT_IDS, variables: { after } }),
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      throw new Error(`Unable to load sitemap products: ${response.status}`);
    }

    const result = (await response.json()) as ProductsResponse;
    if (result.errors?.length) {
      throw new Error(
        result.errors[0]?.message || "Unable to load sitemap products."
      );
    }

    const products = result.data?.products;
    if (!products) {
      throw new Error("The product service returned no sitemap data.");
    }

    productIds.push(...products.nodes.map((product) => product.databaseId));

    if (!products.pageInfo.hasNextPage) {
      return productIds;
    }

    if (!products.pageInfo.endCursor || products.pageInfo.endCursor === after) {
      throw new Error("The product service returned an invalid sitemap cursor.");
    }
    after = products.pageInfo.endCursor;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productIds = await getProductIds();

  return [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...productIds.map((id) => ({
      url: `${BASE_URL}/product/${id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
