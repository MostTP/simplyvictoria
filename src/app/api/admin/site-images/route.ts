import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import {
  getStorefrontImages,
  saveStorefrontImages,
  type StorefrontImages,
} from "@/lib/storefront-images";

function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  try {
    return NextResponse.json(await getStorefrontImages(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load storefront images." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}

export async function PUT(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  try {
    const body = await request.json();
    const images: StorefrontImages = {
      logoUrl: body.logoUrl,
      heroUrl: body.heroUrl,
      atelierUrl: body.atelierUrl,
    };
    if (!Object.values(images).every(isSafeImageUrl)) {
      return NextResponse.json({ error: "Each storefront image must use a valid image URL." }, { status: 400 });
    }

    await saveStorefrontImages(images);
    return NextResponse.json({ saved: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save storefront images." },
      { status: 502 }
    );
  }
}