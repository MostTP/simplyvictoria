import { NextResponse } from "next/server";
import { requireRequestUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface OrderRow {
  id: string;
  status: string;
  total: string | number;
  created_at: string;
  order_items: { quantity: number }[];
}

export async function GET(request: Request) {
  const { user, response } = await requireRequestUser(request);
  if (response) return response;
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to view your orders." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("id, status, total, created_at, order_items(quantity)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .returns<OrderRow[]>();

  if (error) {
    return NextResponse.json(
      { error: "Unable to load your orders." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(
    (data || []).map((order) => ({
      id: order.id,
      date: order.created_at,
      status: order.status,
      total: Number(order.total),
      items: order.order_items.reduce((count, item) => count + item.quantity, 0),
    })),
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
