"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { useCart } from "@/lib/cart-context";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems } = useCart();

  if (items.length === 0) {
    return (
      <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:py-32">
        <div className="pattern-dots absolute inset-0 opacity-40" />
        <div className="relative flex flex-col items-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-cream-300 bg-white shadow-sm">
            <ShoppingBag className="h-9 w-9 text-gold-600" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-ink-900 sm:text-3xl">
            Your cart is empty
          </h2>
          <p className="mt-2 max-w-sm text-ink-600">
            Looks like you haven&apos;t added anything yet. Explore our
            handcrafted collection to find your perfect piece.
          </p>
          <Link href="/shop" className="mt-8">
            <Button className="h-12 bg-gold-500 px-8 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600">
              Start Shopping <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const shipping = totalPrice > 100 ? 0 : 10;
  const tax = totalPrice * 0.08;
  const grandTotal = totalPrice + shipping + tax;

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pattern-dots absolute inset-0 opacity-30" />

      <div className="relative">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
              Your Selection
            </p>
            <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
              Shopping Cart
            </h1>
          </div>
          <span className="text-sm text-ink-500">
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </span>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Cart Items */}
          <div className="flex-1">
            <ScrollArea className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm sm:p-6 lg:max-h-[calc(100vh-280px)]">
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`}
                    className="flex flex-col gap-4 rounded-xl border border-cream-200 bg-cream-50/60 p-4 transition-colors hover:border-gold-400/40 sm:flex-row sm:items-center"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-white sm:h-20 sm:w-20">
                      {item.product.image ? (
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-gradient-to-br from-cream-100 to-gold-100" />
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-medium text-ink-900">
                          {item.product.name}
                        </h3>
                        <p className="mt-0.5 text-xs tracking-wider text-gold-600 uppercase">
                          {item.product.category}
                        </p>
                        {(item.selectedColor || item.selectedSize) && (
                          <p className="mt-1 text-xs text-ink-500">
                            {item.selectedColor && `Color: ${item.selectedColor}`}
                            {item.selectedColor && item.selectedSize && " · "}
                            {item.selectedSize && `Size: ${item.selectedSize}`}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center overflow-hidden rounded-lg border border-cream-300 bg-white">
                          <button
                            aria-label="Decrease quantity"
                            className="px-3 py-1.5 text-ink-600 transition-colors hover:bg-cream-100 hover:text-gold-600"
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity - 1)
                            }
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium text-ink-900">
                            {item.quantity}
                          </span>
                          <button
                            aria-label="Increase quantity"
                            className="px-3 py-1.5 text-ink-600 transition-colors hover:bg-cream-100 hover:text-gold-600"
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity + 1)
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="font-serif text-xl font-bold text-gold-600">
                        £{(item.product.price * item.quantity).toFixed(2)}
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id)}
                        aria-label="Remove item"
                        className="rounded-md p-2 text-ink-400 transition-colors hover:bg-red-50 hover:text-red-500"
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
          <div className="w-full lg:w-80 xl:w-96">
            <Card className="sticky top-24 border-cream-300 bg-white shadow-sm">
              <CardContent className="p-6">
                <h2 className="mb-5 font-serif text-xl font-semibold text-ink-900">
                  Order Summary
                </h2>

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

                {shipping > 0 && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-gold-200 bg-gold-50 p-3 text-xs text-gold-800">
                    <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
                    <span>
                      Add £{(100 - totalPrice).toFixed(2)} more for free
                      shipping
                    </span>
                  </div>
                )}

                <Separator className="my-5 bg-cream-300" />

                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg font-semibold text-ink-900">
                    Total
                  </span>
                  <span className="font-serif text-2xl font-bold text-gold-600">
                    £{grandTotal.toFixed(2)}
                  </span>
                </div>

                <Link href="/checkout">
                  <Button className="mt-6 h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600">
                    Proceed to Checkout
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>

                <Link href="/shop">
                  <Button
                    variant="ghost"
                    className="mt-2 w-full text-ink-600 hover:bg-cream-100 hover:text-gold-600"
                  >
                    Continue Shopping
                  </Button>
                </Link>

                <div className="mt-5 flex items-center justify-center gap-2 border-t border-cream-200 pt-5 text-[10px] tracking-widest text-ink-400 uppercase">
                  <span>Secure Checkout</span>
                  <span className="text-cream-400">·</span>
                  <span>Handcrafted in London</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}