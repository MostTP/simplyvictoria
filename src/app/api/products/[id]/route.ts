import { NextResponse } from "next/server";
import { getPublishedProduct, getPublishedProducts } from "@/lib/supabase/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await getPublishedProduct(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const relatedProducts = (await getPublishedProducts())
      .filter(
        (candidate) =>
          candidate.id !== product.id &&
          candidate.occasion.some((category) => product.occasion.includes(category))
      )
      .slice(0, 4);

    return NextResponse.json(
      { product, relatedProducts },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load product." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
