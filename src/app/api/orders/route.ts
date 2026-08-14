import { NextResponse } from "next/server";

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

export async function GET(request: Request) {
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

  const ordersRes = await fetch(`${WC_API_URL}/orders?customer=${user.id}`, {
    headers: {
      Authorization: wooAuth,
      "Content-Type": "application/json",
    },
  });

  const ordersData = await ordersRes.json().catch(() => null);
  if (!ordersRes.ok) {
    return NextResponse.json(
      { error: ordersData?.message || "Failed to load orders.", details: ordersData },
      { status: ordersRes.status }
    );
  }

  const simplified = Array.isArray(ordersData)
    ? ordersData.map((order: any) => ({
        id: order.number || String(order.id),
        date: order.date_created || order.date_created_gmt || new Date().toISOString(),
        status: order.status,
        total: Number(order.total) || 0,
        items: (order.line_items || []).reduce(
          (sum: number, item: any) => sum + (item.quantity || 0),
          0
        ),
      }))
    : [];

  return NextResponse.json(simplified);
}
