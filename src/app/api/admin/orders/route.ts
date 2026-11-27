import { NextResponse } from "next/server";
import { requireStoreAdministrator } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const orderStatuses = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

interface OrderRow {
  id: string;
  customer_email: string;
  status: (typeof orderStatuses)[number];
  total: string | number;
  currency: string;
  created_at: string;
  shipping_address: Record<string, string>;
  order_items: {
    product_name: string;
    quantity: number;
    line_total: string | number;
  }[];
}

export async function GET(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .select("id, customer_email, status, total, currency, created_at, shipping_address, order_items(product_name, quantity, line_total)")
    .order("created_at", { ascending: false })
    .returns<OrderRow[]>();

  if (error) {
    return NextResponse.json(
      { error: "Unable to load orders." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(
    (data || []).map((order) => ({
      id: order.id,
      email: order.customer_email,
      status: order.status,
      total: Number(order.total),
      currency: order.currency,
      date: order.created_at,
      shippingAddress: order.shipping_address,
      items: order.order_items.map((item) => ({
        name: item.product_name,
        quantity: item.quantity,
        total: Number(item.line_total),
      })),
    })),
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(request: Request) {
  const { response } = await requireStoreAdministrator(request);
  if (response) return response;

  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("id" in body) ||
    typeof body.id !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(body.id) ||
    !("status" in body) ||
    typeof body.status !== "string" ||
    !orderStatuses.includes(body.status as (typeof orderStatuses)[number])
  ) {
    return NextResponse.json({ error: "Provide a valid order and status." }, { status: 400 });
  }

  const { data, error } = await createSupabaseAdminClient()
    .from("orders")
    .update({ status: body.status })
    .eq("id", body.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Unable to update order status." }, { status: 503 });
  }
  if (!data) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ updated: true });
}
