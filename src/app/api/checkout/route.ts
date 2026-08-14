import { NextResponse } from "next/server";
import Stripe from "stripe";

const WP_BASE_URL =
  process.env.WP_URL ||
  process.env.NEXT_PUBLIC_WP_URL?.replace(/\/$/, "") ||
  "https://simplyvictoria1.com";
const WP_API_URL = `${WP_BASE_URL}/wp-json`;
const WC_API_URL = `${WP_BASE_URL}/wp-json/wc/v3`;
const WC_CONSUMER_KEY = process.env.WC_CONSUMER_KEY;
const WC_CONSUMER_SECRET = process.env.WC_CONSUMER_SECRET;

function getWooAuthHeader() {
  if (!WC_CONSUMER_KEY || !WC_CONSUMER_SECRET) return null;
  return `Basic ${Buffer.from(`${WC_CONSUMER_KEY}:${WC_CONSUMER_SECRET}`).toString(
    "base64"
  )}`;
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return NextResponse.json({ error: "Missing auth token." }, { status: 401 });
  }

  const userRes = await fetch(`${WP_API_URL}/wp/v2/users/me`, {
    headers: { Authorization: authHeader },
  });

  if (!userRes.ok) {
    return NextResponse.json({ error: "Invalid auth token." }, { status: 401 });
  }

  const user = await userRes.json();
  if (!user?.id) {
    return NextResponse.json({ error: "Unable to resolve current user." }, { status: 401 });
  }

  const wooAuth = getWooAuthHeader();
  if (!wooAuth) {
    return NextResponse.json(
      { error: "WooCommerce credentials are not configured." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const { items, billing, shipping, paymentMethod } = body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Cart items are required." }, { status: 400 });
  }

  const line_items = items.map((item: any) => ({
    product_id: Number(item.productId),
    quantity: Number(item.quantity || 1),
  }));

  const orderPayload: any = {
    payment_method: paymentMethod || "bacs",
    payment_method_title: paymentMethod === "card" ? "Credit Card" : "Direct Bank Transfer",
    set_paid: paymentMethod === "card" ? true : false,
    billing,
    shipping,
    customer_id: user.id,
    line_items,
  };

  const orderRes = await fetch(`${WC_API_URL}/orders`, {
    method: "POST",
    headers: {
      Authorization: wooAuth,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orderPayload),
  });

  const orderData = await orderRes.json().catch(() => null);
  if (!orderRes.ok) {
    return NextResponse.json(
      { error: orderData?.message || "Failed to create order.", details: orderData },
      { status: orderRes.status }
    );
  }

  // If customer chose card payment, create a Stripe Checkout session
  if (paymentMethod === "card") {
    const stripeSecret = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecret) {
      return NextResponse.json({ error: "Stripe secret key not configured." }, { status: 500 });
    }

    const stripe = new Stripe(stripeSecret, { apiVersion: "2022-11-15" });

    const currency = (orderData?.currency || "GBP").toLowerCase();
    const totalAmount = Math.round(Number(orderData?.total || 0) * 100);

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: currency,
              product_data: { name: `Order ${orderData.id}` },
              unit_amount: totalAmount,
            },
            quantity: 1,
          },
        ],
        metadata: { woo_order_id: String(orderData.id) },
        success_url:
          (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000") +
          "/confirmation?session_id={CHECKOUT_SESSION_ID}",
        cancel_url: (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000") + "/checkout",
      });

      return NextResponse.json({ order: orderData, sessionUrl: session.url }, { status: 200 });
    } catch (err) {
      return NextResponse.json({ error: "Failed to create Stripe session.", details: String(err) }, { status: 500 });
    }
  }

  return NextResponse.json(orderData, { status: orderRes.status });
}
