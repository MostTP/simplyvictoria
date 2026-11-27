import { createHash } from "node:crypto";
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

interface CheckoutOrder {
  id: string;
  customer_email: string;
  status: string;
  shipping_total: string | number;
  stripe_session_id: string | null;
  checkout_request_hash: string | null;
}

interface OrderLineRow {
  product_name: string;
  unit_price: string | number;
  quantity: number;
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

function getCheckoutRequestHash(
  quantities: Map<string, number>,
  billing: Address,
  shipping: Address
) {
  const normalizeAddress = (address: Address) => ({
    first_name: address.first_name,
    last_name: address.last_name,
    address_1: address.address_1,
    city: address.city,
    state: address.state,
    postcode: address.postcode,
    email: address.email,
  });

  const request = {
    items: [...quantities.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([productId, quantity]) => ({ productId, quantity })),
    billing: normalizeAddress(billing),
    shipping: normalizeAddress(shipping),
    paymentMethod: "card",
  };

  return createHash("sha256").update(JSON.stringify(request)).digest("hex");
}

async function findCheckoutOrder(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  idempotencyKey: string
) {
  return supabase
    .from("orders")
    .select("id, customer_email, status, shipping_total, stripe_session_id, checkout_request_hash")
    .eq("user_id", userId)
    .eq("checkout_idempotency_key", idempotencyKey)
    .maybeSingle<CheckoutOrder>();
}

async function createOrReturnCheckoutSession(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  stripe: Stripe,
  order: CheckoutOrder,
  userId: string,
  baseUrl: string
) {
  if (order.stripe_session_id) {
    try {
      const session = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      if (session.status === "expired") {
        return NextResponse.json(
          {
            error: "This checkout session expired. Place the order again to start a new session.",
            code: "CHECKOUT_SESSION_EXPIRED",
          },
          { status: 409 }
        );
      }
      if (session.status === "complete") {
        return NextResponse.json({ orderId: order.id, sessionUrl: null });
      }
      if (session.url) {
        return NextResponse.json({ orderId: order.id, sessionUrl: session.url });
      }
      return NextResponse.json(
        { error: "The existing Stripe checkout session has no URL." },
        { status: 502 }
      );
    } catch {
      return NextResponse.json(
        { error: "Unable to retrieve the existing Stripe checkout session." },
        { status: 502 }
      );
    }
  }

  const { data: orderItems, error: orderItemsError } = await supabase
    .from("order_items")
    .select("product_name, unit_price, quantity")
    .eq("order_id", order.id)
    .returns<OrderLineRow[]>();

  if (orderItemsError) {
    return NextResponse.json(
      { error: "Unable to retrieve the existing order items." },
      { status: 503 }
    );
  }
  if (!orderItems?.length) {
    return NextResponse.json(
      {
        error: "This checkout is still being prepared. Retry in a moment.",
        code: "CHECKOUT_IN_PROGRESS",
      },
      { status: 409 }
    );
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = orderItems.map((item) => ({
    price_data: {
      currency: "gbp",
      product_data: { name: item.product_name },
      unit_amount: Math.round(Number(item.unit_price) * 100),
    },
    quantity: item.quantity,
  }));
  const shippingTotal = Number(order.shipping_total);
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

  try {
    const session = await stripe.checkout.sessions.create(
      {
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: order.customer_email,
        client_reference_id: userId,
        metadata: { order_id: order.id },
        payment_intent_data: { metadata: { order_id: order.id } },
        line_items: lineItems,
        success_url: `${baseUrl}/confirmation?order_id=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/checkout`,
      },
      { idempotencyKey: `checkout-${order.id}` }
    );

    const { error: updateError } = await supabase
      .from("orders")
      .update({ stripe_session_id: session.id })
      .eq("id", order.id);
    if (updateError || !session.url) {
      return NextResponse.json(
        { error: updateError?.message || "Stripe did not return a checkout URL." },
        { status: 502 }
      );
    }

    return NextResponse.json({ orderId: order.id, sessionUrl: session.url });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start secure checkout." },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  const { user, response } = await requireRequestUser(request);
  if (response) return response;
  if (!user) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (!idempotencyKey || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    return NextResponse.json(
      { error: "A valid Idempotency-Key UUID header is required." },
      { status: 400 }
    );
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
    !isAddress(body.shipping)
  ) {
    return NextResponse.json(
      { error: "Provide valid items and delivery details." },
      { status: 400 }
    );
  }

  if (body.paymentMethod !== "card") {
    return NextResponse.json(
      { error: "Card payment is the only available payment method." },
      { status: 400 }
    );
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    return NextResponse.json(
      { error: "Stripe is not configured for card payments." },
      { status: 503 }
    );
  }
  const stripe = new Stripe(stripeSecret, { apiVersion: "2022-11-15" });
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
  const billing = body.billing as Address;
  const shipping = body.shipping as Address;

  const lines = body.items as CartLine[];
  const quantities = new Map<string, number>();
  for (const item of lines) {
    quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
  }
  const requestHash = getCheckoutRequestHash(quantities, billing, shipping);
  const supabase = createSupabaseAdminClient();
  const { data: existingOrder, error: existingOrderError } = await findCheckoutOrder(
    supabase,
    user.id,
    idempotencyKey
  );
  if (existingOrderError) {
    return NextResponse.json(
      { error: "Unable to check for an existing checkout." },
      { status: 503 }
    );
  }
  if (existingOrder) {
    if (existingOrder.checkout_request_hash !== requestHash) {
      return NextResponse.json(
        {
          error: "This idempotency key was already used for a different checkout.",
          code: "IDEMPOTENCY_KEY_REUSED",
        },
        { status: 409 }
      );
    }
    return createOrReturnCheckoutSession(
      supabase,
      stripe,
      existingOrder,
      user.id,
      baseUrl
    );
  }

  const productIds = [...quantities.keys()].map(Number);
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
  const taxTotal = 0;
  const total = Math.round((subtotal + shippingTotal) * 100) / 100;
  const email = user.email || body.billing.email;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      checkout_idempotency_key: idempotencyKey,
      checkout_request_hash: requestHash,
      customer_email: email,
      status: "pending",
      payment_method: "card",
      currency: "GBP",
      subtotal,
      shipping_total: shippingTotal,
      tax_total: taxTotal,
      total,
      billing_address: body.billing,
      shipping_address: body.shipping,
    })
    .select("id, customer_email, status, shipping_total, stripe_session_id, checkout_request_hash")
    .single();

  if (orderError?.code === "23505") {
    const { data: concurrentOrder, error: concurrentOrderError } = await findCheckoutOrder(
      supabase,
      user.id,
      idempotencyKey
    );
    if (concurrentOrderError || !concurrentOrder) {
      return NextResponse.json(
        { error: "Unable to resolve the existing checkout." },
        { status: 503 }
      );
    }
    if (concurrentOrder.checkout_request_hash !== requestHash) {
      return NextResponse.json(
        {
          error: "This idempotency key was already used for a different checkout.",
          code: "IDEMPOTENCY_KEY_REUSED",
        },
        { status: 409 }
      );
    }
    return createOrReturnCheckoutSession(
      supabase,
      stripe,
      concurrentOrder,
      user.id,
      baseUrl
    );
  }
  if (orderError || !order) {
    return NextResponse.json({ error: "Unable to save your order." }, { status: 503 });
  }

  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(orderLines.map((item) => ({ ...item, order_id: order.id })));

  if (itemsError) {
    const { error: deleteError } = await supabase.from("orders").delete().eq("id", order.id);
    if (deleteError) {
      return NextResponse.json(
        { error: "Unable to save order items or clean up the incomplete order." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Unable to save your order items." }, { status: 503 });
  }

  return createOrReturnCheckoutSession(supabase, stripe, order, user.id, baseUrl);
}
