import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");

  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const stripe = new Stripe(stripeSecret, { apiVersion: "2022-11-15" });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe webhook signature." }, { status: 400 });
  }

  const sessionEventTypes = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.expired",
  ]);
  if (!sessionEventTypes.has(event.type)) {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.order_id;
  if (!orderId) {
    return NextResponse.json({ error: "Stripe event is missing its order reference." }, { status: 400 });
  }

  const status =
    event.type === "checkout.session.expired"
      ? "cancelled"
      : session.payment_status === "paid"
        ? "paid"
        : "pending";
  const { error } = await createSupabaseAdminClient()
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .eq("stripe_session_id", session.id);

  if (error) {
    return NextResponse.json({ error: "Unable to update the order payment status." }, { status: 503 });
  }

  return NextResponse.json({ received: true });
}
