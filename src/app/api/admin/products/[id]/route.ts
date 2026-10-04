import { NextResponse } from "next/server";
import { requireStoreAdministrator, wooRequest } from "@/lib/admin-api";
import { productPayload } from "@/lib/admin-products";

export async function PUT(
  request: Request,
  context: RouteContext<"/api/admin/products/[id]">
) {
  const denied = await requireStoreAdministrator(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid product id." }, { status: 400 });
  }

  try {
    const payload = productPayload(await request.json());
    const response = await wooRequest(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        { error: result?.message || "WooCommerce could not update the product." },
        { status: response.status }
      );
    }
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update product." },
      { status: 400 }
    );
  }
}