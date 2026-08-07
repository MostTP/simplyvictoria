"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Package, Home } from "lucide-react";

export default function ConfirmationPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
        <CheckCircle className="h-10 w-10 text-emerald-500" />
      </div>
      <h1 className="text-3xl font-bold text-white">Order Confirmed!</h1>
      <p className="mt-2 text-zinc-400">Thank you for your purchase. We&apos;ve sent a confirmation email.</p>

      <Card className="mt-8 w-full border-zinc-800 bg-zinc-900">
        <CardContent className="p-6 text-left">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-zinc-500">Order Number</span>
            <span className="font-mono font-medium text-white">#ORD-7850</span>
          </div>
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-zinc-500">Estimated Delivery</span>
            <span className="text-white">Aug 12 — Aug 15</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500">Status</span>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
              Processing
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="mt-8 flex w-full gap-4">
        <Link href="/shop" className="flex-1">
          <Button variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800">
            <Package className="mr-2 h-4 w-4" /> Continue Shopping
          </Button>
        </Link>
        <Link href="/account" className="flex-1">
          <Button className="w-full bg-emerald-500 text-black hover:bg-emerald-400">
            <Home className="mr-2 h-4 w-4" /> View Orders
          </Button>
        </Link>
      </div>
    </div>
  );
}