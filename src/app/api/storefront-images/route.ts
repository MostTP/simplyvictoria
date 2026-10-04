import { NextResponse } from "next/server";
import { getStorefrontImages } from "@/lib/storefront-images";

export async function GET() {
  return NextResponse.json(await getStorefrontImages(), {
    headers: { "Cache-Control": "no-store" },
  });
}