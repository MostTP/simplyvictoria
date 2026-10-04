import "server-only";

import { getWordPressApiUrl, getWordPressServiceHeaders } from "@/lib/admin-api";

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

const SETTINGS_PAGE_SLUG = "simplyvictoria-storefront-images";

function parseImages(content: string | undefined): StorefrontImages {
  if (!content) return defaultStorefrontImages;
  try {
    const saved = JSON.parse(content) as Partial<StorefrontImages>;
    return {
      logoUrl: typeof saved.logoUrl === "string" ? saved.logoUrl : defaultStorefrontImages.logoUrl,
      heroUrl: typeof saved.heroUrl === "string" ? saved.heroUrl : defaultStorefrontImages.heroUrl,
      atelierUrl: typeof saved.atelierUrl === "string" ? saved.atelierUrl : defaultStorefrontImages.atelierUrl,
    };
  } catch {
    return defaultStorefrontImages;
  }
}

export async function getStorefrontImages() {
  const headers = getWordPressServiceHeaders();
  if (!headers) return defaultStorefrontImages;

  try {
    const response = await fetch(
      `${getWordPressApiUrl()}/pages?slug=${SETTINGS_PAGE_SLUG}&status=private&context=edit`,
      { headers, cache: "no-store" }
    );
    if (!response.ok) return defaultStorefrontImages;
    const pages = await response.json();
    return parseImages(pages[0]?.content?.raw || pages[0]?.content?.rendered);
  } catch {
    return defaultStorefrontImages;
  }
}

export async function saveStorefrontImages(images: StorefrontImages) {
  const headers = getWordPressServiceHeaders();
  if (!headers) throw new Error("WordPress admin credentials are not configured.");

  const pagesUrl = `${getWordPressApiUrl()}/pages?slug=${SETTINGS_PAGE_SLUG}&status=private&context=edit`;
  const existingResponse = await fetch(pagesUrl, { headers, cache: "no-store" });
  const existing = await existingResponse.json().catch(() => null);
  if (!existingResponse.ok) {
    throw new Error(existing?.message || "Unable to load the storefront image settings page.");
  }

  const page = Array.isArray(existing) ? existing[0] : null;
  const target = page
    ? `${getWordPressApiUrl()}/pages/${page.id}`
    : `${getWordPressApiUrl()}/pages`;
  const response = await fetch(target, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Storefront Image Settings",
      slug: SETTINGS_PAGE_SLUG,
      status: "private",
      content: JSON.stringify(images),
    }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.message || "Unable to save storefront image settings.");
  }
}