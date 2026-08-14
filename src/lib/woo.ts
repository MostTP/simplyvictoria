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

export async function fetchUserOrders(token: string) {
  const res = await fetch("/api/orders", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.error || "Unable to load orders.");
  }

  return res.json();
}

export async function createWooOrder(
  token: string,
  items: LineItemPayload[],
  billing: ShippingDetails,
  shipping: ShippingDetails,
  paymentMethod: string
) {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ items, billing, shipping, paymentMethod }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.error || "Unable to create order.");
  }

  return res.json();
}
