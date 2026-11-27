import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireRequestUser } from "@/lib/supabase/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface Address {
  first_name: string;
  last_name: string;
  address_1: string;
  city: string;
  state: string;
  postcode: string;
  email: string;
}

interface CartLine {
  productId: string;
  quantity: number;
}

interface ProductRow {
  id: number;
  name: string;
  price: string | number;
  status: string;
  product_media: {
    sort_order: number;
    media: { storage_path: string } | null;
  }[];
}

function isAddress(value: unknown): value is Address {
  if (!value || typeof value !== "object") return false;
  const address = value as Partial<Address>;
  return (
    typeof address.first_name === "string" &&
    Boolean(address.first_name.trim()) &&
    typeof address.last_name === "string" &&
    Boolean(address.last_name.trim()) &&
    typeof address.address_1 === "string" &&
    Boolean(address.address_1.trim()) &&
    typeof address.city === "string" &&
    Boolean(address.city.trim()) &&
    typeof address.postcode === "string" &&
    Boolean(address.postcode.trim()) &&
    typeof address.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)
  );
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CartLine>;
  return (
    typeof item.productId === "string" &&
    /^\d+$/.test(item.productId) &&
    Number.isInteger(item.quantity) &&
    Number(item.quantity) > 0 &&
    Number(item.quantity) <= 99
  );
}

export async function POST(request: Request) {
  const { user, response } = await requireRequestUser(request);
  if (response) return response;
  if (!user) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }

  let body: {
    items?: unknown;
    billing?: unknown;
    shipping?: unknown;
    paymentMethod?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    !body.items.every(isCartLine) ||
    !isAddress(body.billing) ||
    !isAddress(body.shipping) ||
    (body.paymentMethod !== "card" && body.paymentMethod !== "bacs")
  ) {
    return NextResponse.json(
      { error: "Provide valid items, delivery details, and a payment method." },
      { status: 400 }
    );
  }

  const lines = body.items as CartLine[];
  const quantities = new Map<string, number>();
  for (const item of lines) {
    quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
  }
  const productIds = [...quantities.keys()].map(Number);
  const supabase = createSupabaseAdminClient();
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, name, price, status, product_media(sort_order, media:media_library(storage_path))")
    .in("id", productIds)
    .eq("status", "published")
    .returns<ProductRow[]>();

  if (productsError) {
    return NextResponse.json({ error: "Unable to verify product prices." }, { status: 503 });
  }
  if (!products || products.length !== productIds.length) {
    return NextResponse.json(
      { error: "One or more products are unavailable. Refresh your cart and try again." },
      { status: 400 }
    );
  }

  const productsById = new Map(products.map((product) => [String(product.id), product]));
  const orderLines = [...quantities].map(([id, quantity]) => {
    const product = productsById.get(id);
    if (!product) throw new Error("Unable to resolve a cart product.");
    const unitPrice = Number(product.price);
    const imagePath = [...product.product_media]
      .sort((a, b) => a.sort_order - b.sort_order)[0]?.media?.storage_path;
    const imageUrl = imagePath
      ? supabase.storage.from("product-images").getPublicUrl(imagePath).data.publicUrl
      : "";
    return {
      product_id: product.id,
      product_name: product.name,
      product_image_url: imageUrl,
      unit_price: unitPrice,
      quantity,
      line_total: Math.round(unitPrice * quantity * 100) / 100,
    };
  });

  const subtotal = Math.round(
    orderLines.reduce((sum, item) => sum + item.line_total, 0) * 100
  ) / 100;
  const shippingTotal = subtotal > 100 ? 0 : 10;
  const taxTotal = Math.round(subtotal * 0.08 * 100) / 100;
  const total = Math.round((subtotal + shippingTotal + taxTotal) * 100) / 100;
  const email = user.email || body.billing.email;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      customer_email: email,
      status: "pending",
      payment_method: body.paymentMethod,
      currency: "GBP",
      subtotal,
      shipping_total: shippingTotal,
      tax_total: taxTotal,
      total,
      billing_address: body.billing,
      shipping_address: body.shipping,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Unable to save your order." }, { status: 503 });
  }

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(orderLines.map((item) => ({ ...item, order_id: order.id })));

  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return NextResponse.json({ error: "Unable to save your order items." }, { status: 503 });
  }

  if (body.paymentMethod === "bacs") {
    return NextResponse.json({ orderId: order.id }, { status: 201 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return NextResponse.json({ error: "Stripe is not configured for card payments." }, { status: 503 });
  }

  try {
    const stripe = new Stripe(stripeSecret, { apiVersion: "2022-11-15" });
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = orderLines.map((item) => ({
      price_data: {
        currency: "gbp",
        product_data: { name: item.product_name },
        unit_amount: Math.round(item.unit_price * 100),
      },
      quantity: item.quantity,
    }));

    if (shippingTotal > 0) {
      lineItems.push({
        price_data: {
          currency: "gbp",
          product_data: { name: "Shipping" },
          unit_amount: Math.round(shippingTotal * 100),
        },
        quantity: 1,
      });
    }
    if (taxTotal > 0) {
      lineItems.push({
        price_data: {
          currency: "gbp",
          product_data: { name: "Tax" },
          unit_amount: Math.round(taxTotal * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email,
      client_reference_id: user.id,
      metadata: { order_id: order.id },
      payment_intent_data: { metadata: { order_id: order.id } },
      line_items: lineItems,
      success_url: `${baseUrl}/confirmation?order_id=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout`,
    });

    const { error: updateError } = await supabase
      .from("orders")
      .update({ stripe_session_id: session.id })
      .eq("id", order.id);
    if (updateError || !session.url) {
      throw new Error(updateError?.message || "Stripe did not return a checkout URL.");
    }

    return NextResponse.json({ orderId: order.id, sessionUrl: session.url }, { status: 201 });
  } catch (error) {
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start secure checkout." },
      { status: 502 }
    );
  }
}
