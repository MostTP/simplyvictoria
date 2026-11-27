import { NextResponse } from "next/server";
import { requireRequestUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface OrderDetail {
  id: string;
  status: string;
  total: string | number;
  currency: string;
  created_at: string;
  order_items: {
    product_name: string;
    quantity: number;
    line_total: string | number;
  }[];
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireRequestUser(request);
  if (response) return response;
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to view your order." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { id } = await context.params;
  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("id, status, total, currency, created_at, order_items(product_name, quantity, line_total)")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle<OrderDetail>();

  if (error) {
    return NextResponse.json(
      { error: "Unable to load order details." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Order not found." },
      { status: 404, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(
    {
      id: data.id,
      status: data.status,
      total: Number(data.total),
      currency: data.currency,
      date: data.created_at,
      items: data.order_items.map((item) => ({
        name: item.product_name,
        quantity: item.quantity,
        total: Number(item.line_total),
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
