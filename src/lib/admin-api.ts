import { NextResponse } from "next/server";

function getWordPressBaseUrl() {
  return (
    process.env.WP_URL ||
    process.env.NEXT_PUBLIC_WP_URL ||
    process.env.EXT_PUBLIC_WP_URL ||
    process.env.NEXT_PUBLIC_WP_GRAPHQL_URL?.replace(/\/graphql\/?$/, "") ||
    "https://simplyvictoria1.com"
  ).replace(/\/$/, "");
}

export function getWordPressApiUrl() {
  return `${getWordPressBaseUrl()}/wp-json/wp/v2`;
}

export function getWooApiUrl() {
  return `${getWordPressBaseUrl()}/wp-json/wc/v3`;
}

export function getWordPressServiceHeaders() {
  const username = process.env.WP_ADMIN_USER;
  const appPassword = process.env.WP_ADMIN_APP_PASSWORD;
  if (!username || !appPassword) return null;

  return {
    Authorization: `Basic ${Buffer.from(`${username}:${appPassword}`).toString("base64")}`,
  };
}

export function getWooServiceHeaders() {
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  const credentials = consumerKey && consumerSecret
    ? `${consumerKey}:${consumerSecret}`
    : `${process.env.WP_ADMIN_USER || ""}:${process.env.WP_ADMIN_APP_PASSWORD || ""}`;

  if (!credentials || credentials === ":") return null;

  return {
    Authorization: `Basic ${Buffer.from(credentials).toString("base64")}`,
  };
}

export function wooRequest(path: string, init: RequestInit = {}) {
  const serviceHeaders = getWooServiceHeaders();
  if (!serviceHeaders) throw new Error("WooCommerce API credentials are not configured.");

  return fetch(`${getWooApiUrl()}${path}`, {
    ...init,
    headers: {
      ...serviceHeaders,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });
}

export async function requireStoreAdministrator(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in with an administrator account." }, { status: 401 });
  }

  try {
    const response = await fetch(`${getWordPressApiUrl()}/users/me?context=edit`, {
      headers: { Authorization: authorization },
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Your WordPress session is invalid or expired." }, { status: 401 });
    }

    const user = await response.json();
    if (!user.capabilities?.manage_options) {
      return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Unable to verify administrator access." }, { status: 503 });
  }

  return null;
}