"use client";
import Link from "next/link";
import { Product } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-context";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  return (
    <Card
      size="sm"
      className="group overflow-hidden border-stone-200 bg-white pt-0 transition-all duration-300 hover:border-amber-300/70"
    >
      <Link href={`/product/${product.id}`} className="block">
        <img
          src={product.image}
          alt={product.name}
          className="aspect-[4/5] w-full bg-slate-100 object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </Link>
      <CardContent className="p-3">
        <div className="mb-1 text-[10px] font-medium tracking-widest text-stone-500 uppercase">
          {product.category}
        </div>
        <Link href={`/product/${product.id}`}>
          <h3 className="font-serif text-base font-medium leading-snug text-stone-900 transition-colors group-hover:text-amber-600">
            {product.name}
          </h3>
        </Link>
        <div className="mb-2 mt-1 font-serif text-lg font-semibold text-amber-400">
          £{product.price}
        </div>
        <Button
          size="sm"
          className="h-8 w-full bg-amber-500 px-8 py-5 text-[12px] text-stone-950 hover:bg-amber-400"
          onClick={() => addItem({ product, quantity: 1 })}
        >
          <ShoppingBag className="mr-1.5 h-3 w-3" />
          Add to Bag
        </Button>
      </CardContent>
    </Card>
  );
}