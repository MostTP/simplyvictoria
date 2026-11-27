import { getSupabaseClient } from "@/lib/supabase/client";

export interface LineItemPayload {
  productId: string;
  quantity: number;
}

export interface ShippingDetails {
  first_name: string;
  last_name: string;
  address_1: string;
  city: string;
  state: string;
  postcode: string;
  email: string;
}

const CHECKOUT_IDEMPOTENCY_STORAGE_KEY = "checkout-idempotency-key";

export function clearCheckoutIdempotencyKey() {
  sessionStorage.removeItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY);
}

async function getAccessToken() {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("Sign in to continue.");
  return data.session.access_token;
}

export async function fetchUserOrders() {
  const token = await getAccessToken();
  const response = await fetch("/api/orders", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.error || "Unable to load orders.");
  }
  return result;
}

export async function createStoreOrder(
  items: LineItemPayload[],
  billing: ShippingDetails,
  shipping: ShippingDetails,
  paymentMethod: "card"
) {
  const token = await getAccessToken();
  const idempotencyKey =
    sessionStorage.getItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY) || crypto.randomUUID();
  sessionStorage.setItem(CHECKOUT_IDEMPOTENCY_STORAGE_KEY, idempotencyKey);

  const response = await fetch("/api/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({ items, billing, shipping, paymentMethod }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (
      result?.code === "IDEMPOTENCY_KEY_REUSED" ||
      result?.code === "CHECKOUT_SESSION_EXPIRED"
    ) {
      clearCheckoutIdempotencyKey();
    }
    throw new Error(result?.error || "Unable to create order.");
  }
  if (!result?.sessionUrl) {
    clearCheckoutIdempotencyKey();
  }
  return result;
}
