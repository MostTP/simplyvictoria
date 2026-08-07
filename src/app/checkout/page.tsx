"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, Truck, ChevronRight } from "lucide-react";
import { useCart } from "@/lib/cart-context";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalPrice, clearCart } = useCart();
  const [step, setStep] = useState("shipping");

  const shipping = totalPrice > 100 ? 0 : 10;
  const tax = totalPrice * 0.08;
  const grandTotal = totalPrice + shipping + tax;

  const handlePlaceOrder = () => {
    clearCart();
    router.push("/confirmation");
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-zinc-500 sm:px-6">
        Nothing to checkout. <Button variant="link" onClick={() => router.push("/shop")}>Go shopping</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold text-white">Checkout</h1>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Forms */}
        <div className="flex-1">
          <Tabs value={step} onValueChange={setStep} className="w-full">
            <TabsList className="mb-6 grid w-full grid-cols-2 bg-zinc-900">
              <TabsTrigger value="shipping" className="data-[state=active]:bg-zinc-800">
                <Truck className="mr-2 h-4 w-4" /> Shipping
              </TabsTrigger>
              <TabsTrigger value="payment" className="data-[state=active]:bg-zinc-800">
                <CreditCard className="mr-2 h-4 w-4" /> Payment
              </TabsTrigger>
            </TabsList>

            <TabsContent value="shipping" className="mt-0">
              <Card className="border-zinc-800 bg-zinc-900">
                <CardContent className="space-y-4 p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-zinc-300">First Name</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="John" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">Last Name</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="Doe" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Email</Label>
                    <Input className="border-zinc-700 bg-zinc-950 text-white" type="email" placeholder="john@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Address</Label>
                    <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="123 Main St" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label className="text-zinc-300">City</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="New York" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">State</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="NY" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">ZIP</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="10001" />
                    </div>
                  </div>
                  <Button
                    className="mt-4 w-full bg-emerald-500 text-black hover:bg-emerald-400"
                    onClick={() => setStep("payment")}
                  >
                    Continue to Payment <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="payment" className="mt-0">
              <Card className="border-zinc-800 bg-zinc-900">
                <CardContent className="space-y-4 p-6">
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Card Number</Label>
                    <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="4242 4242 4242 4242" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-zinc-300">Expiry</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="MM/YY" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">CVC</Label>
                      <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="123" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Name on Card</Label>
                    <Input className="border-zinc-700 bg-zinc-950 text-white" placeholder="John Doe" />
                  </div>
                  <Button
                    className="mt-4 w-full bg-emerald-500 text-black hover:bg-emerald-400"
                    onClick={handlePlaceOrder}
                  >
                    Place Order
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full text-zinc-400 hover:text-white"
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
        <div className="w-full lg:w-96">
          <Card className="border-zinc-800 bg-zinc-900">
            <CardContent className="p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">Order Summary</h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3">
                    <img src={item.product.image} alt="" className="h-10 w-10 rounded object-cover" />
                    <div className="flex-1">
                      <div className="text-sm text-white">{item.product.name}</div>
                      <div className="text-xs text-zinc-500">Qty: {item.quantity}</div>
                    </div>
                    <div className="text-sm text-zinc-300">
                      ${item.product.price * item.quantity}
                    </div>
                  </div>
                ))}
              </div>
              <Separator className="my-4 bg-zinc-800" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="text-white">${totalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Shipping</span>
                  <span className="text-white">{shipping === 0 ? "Free" : `$${shipping}`}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Tax</span>
                  <span className="text-white">${tax.toFixed(2)}</span>
                </div>
              </div>
              <Separator className="my-4 bg-zinc-800" />
              <div className="flex justify-between text-lg font-bold text-white">
                <span>Total</span>
                <span className="text-emerald-400">${grandTotal.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}