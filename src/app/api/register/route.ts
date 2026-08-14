import { NextResponse } from "next/server";

const WP_BASE_URL =
  process.env.WP_URL ||
  process.env.NEXT_PUBLIC_WP_URL?.replace(/\/$/, "") ||
  "https://simplyvictoria1.com";
const WP_ADMIN_USER = process.env.WP_ADMIN_USER;
const WP_ADMIN_APP_PASSWORD = process.env.WP_ADMIN_APP_PASSWORD;

export async function POST(request: Request) {
  if (!WP_ADMIN_USER || !WP_ADMIN_APP_PASSWORD) {
    return NextResponse.json(
      { error: "WP admin credentials are not configured." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const { username, email, password } = body;

  if (!username || !email || !password) {
    return NextResponse.json(
      { error: "username, email, and password are required." },
      { status: 400 }
    );
  }

  const auth = Buffer.from(`${WP_ADMIN_USER}:${WP_ADMIN_APP_PASSWORD}`).toString(
    "base64"
  );

  const wpResponse = await fetch(`${WP_BASE_URL}/wp-json/wp/v2/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({ username, email, password }),
  });

  const data = await wpResponse.json().catch(() => null);

  if (!wpResponse.ok) {
    return NextResponse.json(
      { error: data?.message || "Registration failed", details: data },
      { status: wpResponse.status }
    );
  }

  return NextResponse.json(data, { status: wpResponse.status });
}
