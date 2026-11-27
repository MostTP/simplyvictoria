import "server-only";

import { revalidateTag } from "next/cache";
import { getAdminStoreData } from "@/lib/supabase/store";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export function productPayload(body: Record<string, unknown>) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "string" || typeof body.price === "number"
    ? String(body.price).trim()
    : "";
  if (!name || !price || !Number.isFinite(Number(price)) || Number(price) < 0) {
    throw new Error("Product name and a valid non-negative price are required.");
  }

  const ids = (value: unknown) => Array.isArray(value)
    ? value.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];

  return {
    name,
    regular_price: price,
    sku: typeof body.sku === "string" ? body.sku.trim() : "",
    description: typeof body.description === "string" ? body.description : "",
    short_description: typeof body.shortDescription === "string" ? body.shortDescription : "",
    status: body.status === "publish" ? "publish" : "draft",
    categories: ids(body.categoryIds).map((id) => ({ id })),
    tags: ids(body.tagIds).map((id) => ({ id })),
    images: ids(body.imageIds).map((id) => ({ id })),
  };
}

export async function saveStoreProduct(
  body: Record<string, unknown>,
  productId: number | null
) {
  const payload = productPayload(body);
  const { data, error } = await createSupabaseAdminClient().rpc(
    "save_store_product",
    {
      p_id: productId,
      p_name: payload.name,
      p_sku: payload.sku,
      p_price: Number(payload.regular_price),
      p_description: payload.description,
      p_short_description: payload.short_description,
      p_status: payload.status === "publish" ? "published" : "draft",
      p_category_ids: payload.categories.map(({ id }) => id),
      p_tag_ids: payload.tags.map(({ id }) => id),
      p_media_ids: payload.images.map(({ id }) => id),
    }
  );

  if (error) throw new Error(`Unable to save product: ${error.message}`);
  revalidateTag("products", { expire: 0 });

  const saved = (await getAdminStoreData()).products.find(
    (product) => product.id === Number(data)
  );
  if (!saved) throw new Error("The saved product could not be loaded.");
  return saved;
}