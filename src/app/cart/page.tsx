"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/lib/cart-context";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-32 text-center sm:px-6">
        <ShoppingBag className="mb-4 h-16 w-16 text-zinc-700" />
        <h2 className="text-2xl font-semibold text-white">Your cart is empty</h2>
        <p className="mt-2 text-zinc-500">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/shop" className="mt-6">
          <Button className="bg-emerald-500 text-black hover:bg-emerald-400">
            Start Shopping <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    );
  }

  const shipping = totalPrice > 100 ? 0 : 10;
  const tax = totalPrice * 0.08;
  const grandTotal = totalPrice + shipping + tax;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold text-white">Shopping Cart ({totalItems})</h1>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Cart Items */}
        <div className="flex-1">
          <ScrollArea className="h-[calc(100vh-300px)] rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="h-20 w-20 rounded-md object-cover"
                  />
                  <div className="flex-1">
                    <h3 className="font-medium text-white">{item.product.name}</h3>
                    <p className="text-sm text-zinc-500">
                      {item.selectedColor && `Color: ${item.selectedColor}`}
                      {item.selectedSize && ` • Size: ${item.selectedSize}`}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        className="rounded border border-zinc-700 px-2 py-1 text-zinc-400 hover:text-white"
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-sm text-white">{item.quantity}</span>
                      <button
                        className="rounded border border-zinc-700 px-2 py-1 text-zinc-400 hover:text-white"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-white">
                      ${item.product.price * item.quantity}
                    </div>
                    <button
                      onClick={() => removeItem(item.product.id)}
                      className="mt-1 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Summary Sidebar */}
        <div className="w-full lg:w-80">
          <Card className="border-zinc-800 bg-zinc-900">
            <CardContent className="p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="text-white">${totalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Shipping</span>
                  <span className="text-white">{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Tax (8%)</span>
                  <span className="text-white">${tax.toFixed(2)}</span>
                </div>
              </div>
              <Separator className="my-4 bg-zinc-800" />
              <div className="flex justify-between text-lg font-bold text-white">
                <span>Total</span>
                <span className="text-emerald-400">${grandTotal.toFixed(2)}</span>
              </div>
              <Link href="/checkout">
                <Button className="mt-6 w-full bg-emerald-500 text-black hover:bg-emerald-400">
                  Proceed to Checkout
                </Button>
              </Link>
              <Link href="/shop">
                <Button variant="ghost" className="mt-2 w-full text-zinc-400 hover:text-white">
                  Continue Shopping
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}