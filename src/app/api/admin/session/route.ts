import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/admin-api";

export async function GET(request: Request) {
  const denied = await requireStoreAdministrator(request);
  if (denied) return denied;

  return NextResponse.json({ authorized: true });
}