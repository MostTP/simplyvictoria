import { NextResponse } from "next/server";
import { getStorefrontImages } from "@/lib/storefront-images";

export async function GET() {
  return NextResponse.json(await getStorefrontImages(), {
    headers: {
      "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}