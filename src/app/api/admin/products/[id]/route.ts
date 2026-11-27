import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import { saveStoreProduct } from "@/lib/admin-products";

export async function PUT(
  request: Request,
  context: RouteContext<"/api/admin/products/[id]">
) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid product id." }, { status: 400 });
  }

  try {
    const body = await request.json();
    return NextResponse.json(await saveStoreProduct(body, Number(id)));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update product." },
      { status: 400 }
    );
  }
}