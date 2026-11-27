import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface StorefrontImages {
  logoUrl: string;
  heroUrl: string;
  atelierUrl: string;
}

export const defaultStorefrontImages: StorefrontImages = {
  logoUrl: "/Simplyvictoria_Black_Logo.png",
  heroUrl: "/hero.png",
  atelierUrl: "/hero.png",
};

const getCachedStorefrontImages = unstable_cache(
  async () => {
  const { data, error } = await createSupabaseAdminClient()
    .from("site_settings")
    .select("value")
    .eq("key", "storefront-images")
    .maybeSingle<{ value: Partial<StorefrontImages> }>();

  if (error) throw new Error(`Unable to load storefront image settings: ${error.message}`);
  if (!data) return defaultStorefrontImages;

  return {
    logoUrl: data.value.logoUrl || defaultStorefrontImages.logoUrl,
    heroUrl: data.value.heroUrl || defaultStorefrontImages.heroUrl,
    atelierUrl: data.value.atelierUrl || defaultStorefrontImages.atelierUrl,
  };
  },
  ["storefront-images"],
  { revalidate: 3600, tags: ["storefront-images"] }
);

export async function getStorefrontImages() {
  return getCachedStorefrontImages();
}

export async function saveStorefrontImages(images: StorefrontImages) {
  const { error } = await createSupabaseAdminClient()
    .from("site_settings")
    .upsert({ key: "storefront-images", value: images });

  if (error) {
    throw new Error(`Unable to save storefront image settings: ${error.message}`);
  }

  revalidateTag("storefront-images", { expire: 0 });
}