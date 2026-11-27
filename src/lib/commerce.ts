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

export interface CheckoutDraft {
  billing: ShippingDetails;
  step: "shipping" | "payment";
}

const CHECKOUT_IDEMPOTENCY_STORAGE_KEY = "checkout-idempotency-key";
const CHECKOUT_DRAFT_STORAGE_KEY = "simplyvictoria-checkout-draft";
const CHECKOUT_DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function isShippingDetails(value: unknown): value is ShippingDetails {
  if (!value || typeof value !== "object") return false;
  const address = value as Partial<ShippingDetails>;
  return (
    typeof address.first_name === "string" &&
    typeof address.last_name === "string" &&
    typeof address.address_1 === "string" &&
    typeof address.city === "string" &&
    typeof address.state === "string" &&
    typeof address.postcode === "string" &&
    typeof address.email === "string"
  );
}

export function saveCheckoutDraft(draft: CheckoutDraft) {
  localStorage.setItem(
    CHECKOUT_DRAFT_STORAGE_KEY,
    JSON.stringify({ ...draft, savedAt: Date.now() })
  );
}

export function subscribeToCheckoutDraft(listener: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CHECKOUT_DRAFT_STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}

export function getCheckoutDraftSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CHECKOUT_DRAFT_STORAGE_KEY) ?? "";
  } catch (error) {
    console.error("Unable to read saved checkout details.", error);
    return "";
  }
}

export function getServerCheckoutDraftSnapshot() {
  return null;
}

export function parseCheckoutDraft(savedDraft: string | null): CheckoutDraft | null {
  if (!savedDraft) return null;
  try {
    const parsed: unknown = JSON.parse(savedDraft);
    const now = Date.now();
    if (
      parsed &&
      typeof parsed === "object" &&
      "billing" in parsed &&
      isShippingDetails(parsed.billing) &&
      "step" in parsed &&
      (parsed.step === "shipping" || parsed.step === "payment") &&
      "savedAt" in parsed &&
      typeof parsed.savedAt === "number" &&
      now - parsed.savedAt >= 0 &&
      now - parsed.savedAt <= CHECKOUT_DRAFT_MAX_AGE_MS
    ) {
      return { billing: parsed.billing, step: parsed.step };
    }

    console.error("Saved checkout details are invalid and have been discarded.");
  } catch (error) {
    console.error("Unable to restore saved checkout details.", error);
  }

  return null;
}

export function clearCheckoutDraft() {
  try {
    localStorage.removeItem(CHECKOUT_DRAFT_STORAGE_KEY);
  } catch (error) {
    console.error("Unable to clear saved checkout details.", error);
  }
}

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
