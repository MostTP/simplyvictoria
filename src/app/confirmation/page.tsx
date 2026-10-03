"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Package, Home, Mail, Truck } from "lucide-react";

export default function ConfirmationPage() {
  return (
    <div className="relative mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:py-24">
      <div className="pattern-dots absolute inset-0 opacity-30" />

      <div className="relative">
        <div className="animate-fade-up mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-gold-400/30" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-gold-300 bg-gold-50">
              <CheckCircle className="h-10 w-10 text-gold-600" />
            </div>
          </div>
        </div>

        <h1 className="animate-fade-up stagger-1 font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
          Order Confirmed
        </h1>
        <p className="animate-fade-up stagger-2 mt-3 text-ink-600">
          Thank you for your purchase. We&apos;ve sent a confirmation email to
          your inbox.
        </p>

        <Card className="animate-fade-up stagger-3 mt-10 border-cream-300 bg-white text-left shadow-sm">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-cream-200 pb-4">
              <Package className="h-4 w-4 text-gold-600" />
              <span className="font-serif text-lg font-semibold text-ink-900">
                Order Details
              </span>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Order Number</span>
                <span className="font-mono font-medium text-ink-900">
                  #ORD-7850
                </span>
              </div>

              <Separator className="bg-cream-200" />

              <div className="flex items-center justify-between">
                <span className="text-ink-500">Estimated Delivery</span>
                <span className="font-medium text-ink-900">
                  Aug 12 — Aug 15
                </span>
              </div>

              <Separator className="bg-cream-200" />

              <div className="flex items-center justify-between">
                <span className="text-ink-500">Status</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-3 py-1 text-xs font-medium text-gold-700 ring-1 ring-gold-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
                  Processing
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-2 rounded-lg border border-cream-200 bg-cream-50 p-3 text-xs text-ink-600">
              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
              <span>
                A confirmation email is on its way. Track updates from your
                account page.
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="animate-fade-up stagger-4 mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/shop" className="flex-1">
            <Button
              variant="outline"
              className="h-12 w-full border-cream-300 bg-white text-ink-800 hover:border-gold-500/60 hover:bg-cream-50 hover:text-gold-700"
            >
              <Package className="mr-2 h-4 w-4" /> Continue Shopping
            </Button>
          </Link>
          <Link href="/account" className="flex-1">
            <Button className="h-12 w-full bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600">
              <Home className="mr-2 h-4 w-4" /> View Orders
            </Button>
          </Link>
        </div>

        <div className="animate-fade-up stagger-5 mt-10 flex flex-wrap justify-center gap-6 text-xs text-ink-500">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-gold-600" /> Free UK Shipping
          </span>
          <span className="flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5 text-gold-600" /> Packaged with care
          </span>
        </div>
      </div>
    </div>
  );
}