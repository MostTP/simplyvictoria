import { NextResponse } from "next/server";
import {
  isMatchingSuccessfulTransaction,
  verifyFlutterwaveTransaction,
} from "@/lib/flutterwave";
import { requireRequestUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface PaymentOrder {
  id: string;
  status: string;
  total: string | number;
  currency: string;
  flutterwave_transaction_id: string | null;
}

export async function POST(request: Request) {
  const { user, response } = await requireRequestUser(request);
  if (response) return response;
  if (!user) {
    return NextResponse.json({ error: "Sign in to verify your payment." }, { status: 401 });
  }

  let body: { orderId?: unknown; transactionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });
  }
  if (
    typeof body.orderId !== "string" ||
    typeof body.transactionId !== "string" ||
    !/^\d+$/.test(body.transactionId)
  ) {
    return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, status, total, currency, flutterwave_transaction_id")
    .eq("id", body.orderId)
    .eq("user_id", user.id)
    .maybeSingle<PaymentOrder>();

  if (orderError) {
    return NextResponse.json({ error: "Unable to load the order for verification." }, { status: 503 });
  }
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (
    ["paid", "processing", "shipped", "delivered"].includes(order.status) &&
    order.flutterwave_transaction_id === body.transactionId
  ) {
    return NextResponse.json({ verified: true });
  }

  try {
    const transaction = await verifyFlutterwaveTransaction(body.transactionId);
    if (!isMatchingSuccessfulTransaction(transaction, order)) {
      return NextResponse.json({ verified: false });
    }

    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update({
        status: "paid",
        flutterwave_transaction_id: body.transactionId,
      })
      .eq("id", order.id)
      .eq("user_id", user.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle<{ id: string }>();

    if (updateError) {
      return NextResponse.json({ error: "Unable to update the verified payment." }, { status: 503 });
    }
    if (!updatedOrder) {
      const { data: currentOrder, error: currentOrderError } = await supabase
        .from("orders")
        .select("status, flutterwave_transaction_id")
        .eq("id", order.id)
        .eq("user_id", user.id)
        .maybeSingle<{ status: string; flutterwave_transaction_id: string | null }>();
      if (currentOrderError) {
        return NextResponse.json({ error: "Unable to confirm the order payment status." }, { status: 503 });
      }
      if (
        !currentOrder ||
        currentOrder.flutterwave_transaction_id !== body.transactionId
      ) {
        return NextResponse.json(
          { error: "This order can no longer be updated with that payment." },
          { status: 409 }
        );
      }
    }
    return NextResponse.json({ verified: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to verify the payment." },
      { status: 502 }
    );
  }
}
