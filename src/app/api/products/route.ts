import { NextResponse } from "next/server";
import { getPublishedProducts } from "@/lib/supabase/store";

export async function GET() {
  try {
    return NextResponse.json(await getPublishedProducts(), {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load products." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
