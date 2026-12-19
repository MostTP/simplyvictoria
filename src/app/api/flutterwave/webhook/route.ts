import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  isMatchingSuccessfulTransaction,
  verifyFlutterwaveTransaction,
} from "@/lib/flutterwave";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface PaymentOrder {
  id: string;
  total: string | number;
  currency: string;
}

function isValidSignature(signature: string | null, secretHash: string) {
  if (!signature) return false;
  const received = Buffer.from(signature);
  const expected = Buffer.from(secretHash);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  const secretHash = process.env.FLUTTERWAVE_SECRET_HASH;
  if (!process.env.FLUTTERWAVE_SECRET_KEY || !secretHash) {
    return NextResponse.json({ error: "Flutterwave webhook is not configured." }, { status: 503 });
  }
  if (!isValidSignature(request.headers.get("verif-hash"), secretHash)) {
    return NextResponse.json({ error: "Invalid Flutterwave webhook signature." }, { status: 401 });
  }

  let event: {
    event?: unknown;
    data?: { id?: unknown; tx_ref?: unknown };
  };
  try {
    event = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid Flutterwave webhook payload." }, { status: 400 });
  }

  if (event.event !== "charge.completed") {
    return NextResponse.json({ received: true });
  }
  const transactionId = event.data?.id;
  const orderId = event.data?.tx_ref;
  if (
    (typeof transactionId !== "number" && typeof transactionId !== "string") ||
    typeof orderId !== "string"
  ) {
    return NextResponse.json({ error: "Flutterwave event is missing its payment reference." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, total, currency")
    .eq("id", orderId)
    .maybeSingle<PaymentOrder>();
  if (orderError) {
    return NextResponse.json({ error: "Unable to load the payment order." }, { status: 503 });
  }
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  try {
    const transaction = await verifyFlutterwaveTransaction(transactionId);
    if (!isMatchingSuccessfulTransaction(transaction, order)) {
      return NextResponse.json({ received: true });
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "paid",
        flutterwave_transaction_id: String(transactionId),
      })
      .eq("id", order.id)
      .eq("status", "pending");
    if (updateError) {
      return NextResponse.json({ error: "Unable to update the order payment status." }, { status: 503 });
    }
  } catch {
    return NextResponse.json({ error: "Unable to verify the Flutterwave transaction." }, { status: 503 });
  }

  return NextResponse.json({ received: true });
}
