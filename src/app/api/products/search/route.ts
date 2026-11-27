import { NextResponse } from "next/server";
import { searchPublishedProducts } from "@/lib/supabase/store";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") || "";

  try {
    return NextResponse.json(await searchPublishedProducts(query), {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to search products." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
