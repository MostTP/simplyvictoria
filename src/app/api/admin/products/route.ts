import { NextResponse } from "next/server";
import { requireStoreAdministrator, wooRequest } from "@/lib/admin-api";
import { productPayload } from "@/lib/admin-products";

async function getAll(path: string) {
  const items: unknown[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await wooRequest(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || "Unable to load WooCommerce data.");
    if (!Array.isArray(body)) throw new Error("WooCommerce returned an invalid list response.");
    items.push(...body);
    totalPages = Number(response.headers.get("x-wp-totalpages") || 1);
    page += 1;
  } while (page <= totalPages);

  return items;
}

export async function GET(request: Request) {
  const denied = await requireStoreAdministrator(request);
  if (denied) return denied;

  try {
    const [products, categories, tags] = await Promise.all([
      getAll("/products?status=any"),
      getAll("/products/categories"),
      getAll("/products/tags"),
    ]);
    return NextResponse.json({ products, categories, tags });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load store data." },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  const denied = await requireStoreAdministrator(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const payload = productPayload(body);
    const response = await wooRequest("/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      return NextResponse.json(
        { error: result?.message || "WooCommerce could not create the product." },
        { status: response.status }
      );
    }
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create product." },
      { status: 400 }
    );
  }
}