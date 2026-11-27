import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";

export async function GET(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  return NextResponse.json(
    { authorized: true },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}