import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import { getAdminStoreData } from "@/lib/supabase/store";
import { saveStoreProduct } from "@/lib/admin-products";

export async function GET(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  try {
    return NextResponse.json(await getAdminStoreData(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load store data." },
      { status: 502, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}

export async function POST(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  try {
    const body = await request.json();
    return NextResponse.json(await saveStoreProduct(body, null), { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create product." },
      { status: 400 }
    );
  }
}