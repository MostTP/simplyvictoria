"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, Truck, ChevronRight, Lock } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { createWooOrder } from "@/lib/woo";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalPrice, clearCart } = useCart();
  const [step, setStep] = useState("shipping");
  const [error, setError] = useState("");
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [billing, setBilling] = useState({
    first_name: "",
    last_name: "",
    address_1: "",
    city: "",
    state: "",
    postcode: "",
    email: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("card");

  const shipping = totalPrice > 100 ? 0 : 10;
  const tax = totalPrice * 0.08;
  const grandTotal = totalPrice + shipping + tax;

  const handlePlaceOrder = async () => {
    setIsPlacingOrder(true);
    setError("");

    const token = localStorage.getItem("jwt_token");
    if (!token) {
      router.push("/login");
      return;
    }

    const itemsPayload = items.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
    }));

    try {
      const result: any = await createWooOrder(
        token,
        itemsPayload,
        billing,
        billing,
        paymentMethod
      );

      if (result?.sessionUrl) {
        window.location.href = result.sessionUrl;
        return;
      }

      clearCart();
      router.push("/confirmation");
    } catch (error: unknown) {
      const message =
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: unknown }).message)
          : "Unable to place order.";
      setError(message);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6">
        <p className="text-ink-600">
          Nothing to checkout.{" "}
          <Button
            variant="link"
            onClick={() => router.push("/shop")}
            className="text-gold-600"
          >
            Go shopping
          </Button>
        </p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pattern-dots absolute inset-0 opacity-30" />

      <div className="relative">
        <div className="mb-8">
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
            Almost There
          </p>
          <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
            Checkout
          </h1>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Forms */}
          <div className="flex-1">
            <Tabs value={step} onValueChange={setStep} className="w-full">
              <TabsList className="mb-6 grid w-full grid-cols-2 rounded-xl border border-cream-300 bg-cream-50 p-1">
                <TabsTrigger
                  value="shipping"
                  className="data-[state=active]:bg-white data-[state=active]:text-gold-700 data-[state=active]:shadow-sm rounded-lg text-ink-500"
                >
                  <Truck className="mr-2 h-4 w-4" /> Shipping
                </TabsTrigger>
                <TabsTrigger
                  value="payment"
                  className="data-[state=active]:bg-white data-[state=active]:text-gold-700 data-[state=active]:shadow-sm rounded-lg text-ink-500"
                >
                  <CreditCard className="mr-2 h-4 w-4" /> Payment
                </TabsTrigger>
              </TabsList>

              {/* ── Shipping ── */}
              <TabsContent value="shipping" className="mt-0">
                <Card className="border-cream-300 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6">
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-ink-900">
                        Delivery Details
                      </h2>
                      <p className="mt-1 text-sm text-ink-500">
                        Where should we send your order?
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="text-ink-700">First Name</Label>
                        <Input
                          className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                          placeholder="John"
                          value={billing.first_name}
                          onChange={(e) =>
                            setBilling({ ...billing, first_name: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-ink-700">Last Name</Label>
                        <Input
                          className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                          placeholder="Doe"
                          value={billing.last_name}
                          onChange={(e) =>
                            setBilling({ ...billing, last_name: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-ink-700">Email</Label>
                      <Input
                        className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                        type="email"
                        placeholder="john@example.com"
                        value={billing.email}
                        onChange={(e) =>
                          setBilling({ ...billing, email: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-ink-700">Address</Label>
                      <Input
                        className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                        placeholder="123 Main St"
                        value={billing.address_1}
                        onChange={(e) =>
                          setBilling({ ...billing, address_1: e.target.value })
                        }
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label className="text-ink-700">City</Label>
                        <Input
                          className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                          placeholder="London"
                          value={billing.city}
                          onChange={(e) =>
                            setBilling({ ...billing, city: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-ink-700">State</Label>
                        <Input
                          className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                          placeholder="Greater London"
                          value={billing.state}
                          onChange={(e) =>
                            setBilling({ ...billing, state: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-ink-700">Postcode</Label>
                        <Input
                          className="border-cream-300 bg-cream-50/50 text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                          placeholder="SW1A 1AA"
                          value={billing.postcode}
                          onChange={(e) =>
                            setBilling({ ...billing, postcode: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <Button
                      className="mt-2 h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600"
                      onClick={() => setStep("payment")}
                    >
                      Continue to Payment
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── Payment ── */}
              <TabsContent value="payment" className="mt-0">
                <Card className="border-cream-300 bg-white shadow-sm">
                  <CardContent className="space-y-5 p-6">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-gold-600" />
                      <h2 className="font-serif text-lg font-semibold text-ink-900">
                        Secure Payment
                      </h2>
                    </div>

                    <div>
                      <Label className="text-ink-700">Payment Method</Label>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <label
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-all ${
                            paymentMethod === "card"
                              ? "border-gold-500 bg-gold-50 ring-2 ring-gold-500/20"
                              : "border-cream-300 bg-cream-50/50 hover:border-gold-400/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="card"
                            checked={paymentMethod === "card"}
                            onChange={() => setPaymentMethod("card")}
                            className="h-4 w-4 accent-gold-500"
                          />
                          <CreditCard className="h-4 w-4 text-ink-600" />
                          <span className="text-sm font-medium text-ink-900">
                            Credit Card
                          </span>
                        </label>

                        <label
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-all ${
                            paymentMethod === "bacs"
                              ? "border-gold-500 bg-gold-50 ring-2 ring-gold-500/20"
                              : "border-cream-300 bg-cream-50/50 hover:border-gold-400/60"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="bacs"
                            checked={paymentMethod === "bacs"}
                            onChange={() => setPaymentMethod("bacs")}
                            className="h-4 w-4 accent-gold-500"
                          />
                          <span className="text-sm font-medium text-ink-900">
                            Bank Transfer
                          </span>
                        </label>
                      </div>
                    </div>

                    {paymentMethod === "card" && (
                      <div className="space-y-4 rounded-xl border border-cream-200 bg-cream-50/50 p-4">
                        <div className="space-y-2">
                          <Label className="text-ink-700">Card Number</Label>
                          <Input
                            className="border-cream-300 bg-white text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                            placeholder="4242 4242 4242 4242"
                          />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label className="text-ink-700">Expiry</Label>
                            <Input
                              className="border-cream-300 bg-white text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                              placeholder="MM/YY"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-ink-700">CVC</Label>
                            <Input
                              className="border-cream-300 bg-white text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                              placeholder="123"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-ink-700">Name on Card</Label>
                          <Input
                            className="border-cream-300 bg-white text-ink-900 placeholder:text-ink-400 focus-visible:border-gold-500"
                            placeholder="John Doe"
                          />
                        </div>
                      </div>
                    )}

                    {paymentMethod === "bacs" && (
                      <div className="rounded-xl border border-gold-200 bg-gold-50 p-4 text-sm text-gold-900">
                        <p className="font-medium">Bank Transfer Details</p>
                        <p className="mt-1 text-gold-800">
                          You&apos;ll receive our bank details by email after placing
                          your order. Your order ships once payment clears.
                        </p>
                      </div>
                    )}

                    <Button
                      className="h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600"
                      onClick={handlePlaceOrder}
                      disabled={isPlacingOrder}
                    >
                      {isPlacingOrder ? (
                        <>
                          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          Placing order...
                        </>
                      ) : (
                        <>
                          Place Order · £{grandTotal.toFixed(2)}
                        </>
                      )}
                    </Button>

                    {error && (
                      <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                        {error}
                      </p>
                    )}

                    <Button
                      variant="ghost"
                      className="w-full text-ink-500 hover:bg-cream-100 hover:text-gold-600"
                      onClick={() => setStep("shipping")}
                    >
                      Back to Shipping
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Order Summary */}
          <div className="w-full lg:w-80 xl:w-96">
            <Card className="sticky top-24 border-cream-300 bg-white shadow-sm">
              <CardContent className="p-6">
                <h2 className="mb-5 font-serif text-xl font-semibold text-ink-900">
                  Order Summary
                </h2>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`}
                      className="flex items-center gap-3"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-50">
                        <img
                          src={item.product.image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-sm font-medium text-ink-900">
                          {item.product.name}
                        </div>
                        <div className="text-xs text-ink-500">
                          Qty: {item.quantity}
                        </div>
                      </div>
                      <div className="text-sm font-medium text-ink-900">
                        £{(item.product.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>

                <Separator className="my-5 bg-cream-300" />

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-ink-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-ink-900">
                      £{totalPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-600">
                    <span>Shipping</span>
                    <span className="font-medium text-ink-900">
                      {shipping === 0 ? (
                        <span className="text-gold-600">Free</span>
                      ) : (
                        `£${shipping.toFixed(2)}`
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-600">
                    <span>Tax (8%)</span>
                    <span className="font-medium text-ink-900">
                      £{tax.toFixed(2)}
                    </span>
                  </div>
                </div>

                <Separator className="my-5 bg-cream-300" />

                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg font-semibold text-ink-900">
                    Total
                  </span>
                  <span className="font-serif text-2xl font-bold text-gold-600">
                    £{grandTotal.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}