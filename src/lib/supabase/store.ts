import "server-only";

import { unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { normalizeProductSearchQuery } from "@/lib/product-search";
import type { Product } from "@/lib/data";

interface ProductRow {
  id: number;
  name: string;
  sku: string | null;
  price: string | number;
  description: string;
  short_description: string;
  colors: string[];
  sizes: string[];
  status: "draft" | "published";
  product_categories: { category: { id: number; name: string; slug: string } | null }[];
  product_tags: { tag: ProductTagRow | null }[];
  product_media: {
    sort_order: number;
    media: { id: number; storage_path: string; alt_text: string } | null;
  }[];
}

interface ProductTagRow {
  id: number;
  name: string;
  slug: string;
  image_media_id: number | null;
  image_media: { storage_path: string; alt_text: string } | null;
}

type AdminTagRow = ProductTagRow;

interface ProductTag {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  imageAlt: string;
}

interface ProductSearchRow {
  id: number;
  name: string;
  price: string | number;
  product_media: {
    sort_order: number;
    media: { storage_path: string } | null;
  }[];
}

const PRODUCT_SELECT = `
  id, name, sku, price, description, short_description, colors, sizes, status,
  product_categories(category:categories(id, name, slug)),
  product_tags(tag:tags(id, name, slug, image_media_id, image_media:media_library!tags_image_media_id_fkey(storage_path, alt_text))),
  product_media(sort_order, media:media_library(id, storage_path, alt_text))
`;

function mapProduct(row: ProductRow, supabase = createSupabaseAdminClient()): Product & {
  sku: string;
  status: "draft" | "published";
  description: string;
  shortDescription: string;
  images: { id: number; src: string; alt: string }[];
  tags: ProductTag[];
  categoryTerms: { id: number; name: string; slug: string }[];
} {
  const images = [...(row.product_media || [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .flatMap(({ media }) => {
      if (!media) return [];
      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(media.storage_path);
      return [{ id: media.id, src: data.publicUrl, alt: media.alt_text }];
    });
  const categoryTerms = (row.product_categories || [])
    .flatMap(({ category }) => category ? [category] : []);
  const tags = (row.product_tags || []).flatMap(({ tag }) => {
    if (!tag) return [];
    const imageUrl = tag.image_media
      ? supabase.storage
          .from("product-images")
          .getPublicUrl(tag.image_media.storage_path).data.publicUrl
      : null;
    return [{
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      imageUrl,
      imageAlt: tag.image_media?.alt_text || tag.name,
    }];
  });

  return {
    id: String(row.id),
    name: row.name,
    sku: row.sku || "",
    price: Number(row.price),
    image: images[0]?.src || "",
    category: categoryTerms[0]?.name || "General",
    description: row.description || row.short_description || "",
    shortDescription: row.short_description || "",
    colors: row.colors || [],
    sizes: row.sizes || [],
    occasion: categoryTerms.map((category) => category.name),
    rating: 4.8,
    status: row.status,
    images,
    tags,
    categoryTerms,
  };
}

export async function getPublishedProducts() {
  return getCachedPublishedProducts();
}

const getCachedPublishedProducts = unstable_cache(
  async () => {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .returns<ProductRow[]>();

    if (error) throw new Error(`Unable to load products: ${error.message}`);
    return (data || []).map((row) => mapProduct(row, supabase));
  },
  ["published-products"],
  { revalidate: 300, tags: ["products"] }
);

const getCachedProductSearchResults = unstable_cache(
  async (term: string) => {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, name, price, product_media(sort_order, media:media_library(storage_path))")
      .eq("status", "published")
      .ilike("name", `%${term}%`)
      .order("created_at", { ascending: false })
      .limit(8)
      .returns<ProductSearchRow[]>();

    if (error) throw new Error(`Unable to search products: ${error.message}`);
    return (data || []).map((row) => {
      const firstImage = [...row.product_media]
        .sort((a, b) => a.sort_order - b.sort_order)
        .find(({ media }) => media);
      const image = firstImage?.media
        ? supabase.storage
            .from("product-images")
            .getPublicUrl(firstImage.media.storage_path).data.publicUrl
        : "";

      return {
        id: String(row.id),
        name: row.name,
        price: Number(row.price),
        image,
      };
    });
  },
  ["published-product-search"],
  { revalidate: 60, tags: ["products"] }
);

export async function searchPublishedProducts(query: string) {
  const term = normalizeProductSearchQuery(query);
  if (term.length < 2) return [];
  return getCachedProductSearchResults(term);
}

export async function getAdminStoreData() {
  const supabase = createSupabaseAdminClient();
  const [productsResult, categoriesResult, tagsResult] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .order("created_at", { ascending: false })
      .returns<ProductRow[]>(),
    supabase.from("categories").select("id, name").order("name"),
    supabase
      .from("tags")
      .select("id, name, slug, image_media_id, image_media:media_library!tags_image_media_id_fkey(storage_path, alt_text)")
      .order("name")
      .returns<AdminTagRow[]>(),
  ]);

  const error =
    productsResult.error || categoriesResult.error || tagsResult.error;
  if (error) throw new Error(`Unable to load store data: ${error.message}`);

  const products = (productsResult.data || []).map((row) => {
    const product = mapProduct(row, supabase);
    return {
      id: Number(product.id),
      name: product.name,
      sku: product.sku,
      regular_price: product.price.toFixed(2),
      description: row.description,
      short_description: row.short_description,
      status: product.status === "published" ? "publish" : "draft",
      categories: product.categoryTerms,
      tags: product.tags,
      images: product.images,
    };
  });

  const adminTags = (tagsResult.data || []).map((tag) => ({
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    imageId: tag.image_media_id,
    imageUrl: tag.image_media
      ? supabase.storage
          .from("product-images")
          .getPublicUrl(tag.image_media.storage_path).data.publicUrl
      : null,
    imageAlt: tag.image_media?.alt_text || tag.name,
  }));

  return {
    products,
    categories: categoriesResult.data || [],
    tags: adminTags,
  };
}

const getCachedPublishedProduct = unstable_cache(
  async (id: string) => {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("id", Number(id))
      .eq("status", "published")
      .maybeSingle<ProductRow>();

    if (error) throw new Error(`Unable to load product: ${error.message}`);
    return data ? mapProduct(data, supabase) : null;
  },
  ["published-product"],
  { revalidate: 300, tags: ["products"] }
);

export async function getPublishedProduct(id: string) {
  if (!/^\d+$/.test(id)) return null;
  return getCachedPublishedProduct(id);
}
