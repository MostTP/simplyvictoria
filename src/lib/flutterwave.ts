import "server-only";

interface FlutterwaveResponse<T> {
  status: string;
  data: T;
}

export interface FlutterwaveTransaction {
  id: number | string;
  tx_ref: string;
  status: string;
  amount: number;
  currency: string;
}

function getSecretKey() {
  const secretKey = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secretKey) throw new Error("Flutterwave is not configured for payments.");
  return secretKey;
}

export async function initializeFlutterwavePayment(input: {
  orderId: string;
  email: string;
  amount: number;
  baseUrl: string;
}) {
  const response = await fetch("https://api.flutterwave.com/v3/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": input.orderId,
    },
    body: JSON.stringify({
      tx_ref: input.orderId,
      amount: input.amount,
      currency: "GBP",
      redirect_url: `${input.baseUrl}/confirmation?order_id=${encodeURIComponent(input.orderId)}`,
      customer: { email: input.email },
      meta: { order_id: input.orderId },
      customizations: {
        title: "Simply Victoria",
        description: `Payment for order ${input.orderId}`,
      },
    }),
    cache: "no-store",
  });
  const result = (await response.json().catch(() => null)) as
    | FlutterwaveResponse<{ link?: unknown }>
    | null;
  if (!response.ok || result?.status !== "success" || typeof result.data?.link !== "string") {
    throw new Error("Flutterwave could not start the payment. Please try again.");
  }
  return result.data.link;
}

export async function verifyFlutterwaveTransaction(transactionId: number | string) {
  const response = await fetch(
    `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(String(transactionId))}/verify`,
    {
      headers: { Authorization: `Bearer ${getSecretKey()}` },
      cache: "no-store",
    }
  );
  const result = (await response.json().catch(() => null)) as
    | FlutterwaveResponse<Partial<FlutterwaveTransaction>>
    | null;
  if (!response.ok || result?.status !== "success" || !result.data) {
    throw new Error("Flutterwave could not verify the payment.");
  }
  return result.data;
}

export function isMatchingSuccessfulTransaction(
  transaction: Partial<FlutterwaveTransaction>,
  order: { id: string; total: number | string; currency: string }
) {
  return (
    transaction.status === "successful" &&
    transaction.tx_ref === order.id &&
    transaction.currency === order.currency &&
    Number.isFinite(Number(transaction.amount)) &&
    Number(transaction.amount) === Number(order.total)
  );
}
