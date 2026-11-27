"use client";
import Link from "next/link";
import { Product } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, Star } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useState } from "react";

export function ProductCard({ product }: { product: Product }) {
  const { addItem, isReady } = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAdding(true);
    addItem({ product, quantity: 1 });
    setTimeout(() => setIsAdding(false), 600);
  };

  return (
    <Card className="group relative overflow-hidden border-cream-300 bg-white p-0 shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/60 hover:shadow-xl hover:shadow-gold-500/10">
      <Link href={`/product/${product.id}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-cream-200">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-cream-200 to-gold-50 p-6 text-center">
              <ShoppingBag className="size-8 text-gold-500/70" />
              <span className="font-serif text-sm text-ink-500">
                Photo coming soon
              </span>
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          {/* Rating badge */}
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
            <span className="text-xs font-medium text-ink-800">
              {product.rating}
            </span>
          </div>

          {/* Quick add button */}
          <div className="absolute bottom-3 left-3 right-3 translate-y-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Button
              size="sm"
              onClick={handleAddToCart}
              disabled={!isReady || isAdding}
              className="w-full bg-gold-500 text-white shadow-lg hover:bg-gold-600 disabled:opacity-70"
            >
              <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
              {isAdding ? "Added!" : "Quick Add"}
            </Button>
          </div>
        </div>
      </Link>

      <CardContent className="p-4">
        <div className="mb-1.5 text-[10px] font-medium tracking-[0.15em] text-gold-600 uppercase">
          {product.category}
        </div>

        <Link href={`/product/${product.id}`}>
          <h3 className="line-clamp-2 font-serif text-lg font-medium leading-snug text-ink-900 transition-colors group-hover:text-gold-700">
            {product.name}
          </h3>
        </Link>

        <div className="mt-3 flex items-center justify-between">
          <span className="font-serif text-xl font-bold text-gold-600">
            £{product.price}
          </span>

          {/* Color swatches */}
          {product.colors && product.colors.length > 0 && (
            <div className="flex -space-x-1.5">
              {product.colors.slice(0, 3).map((color, i) => (
                <span
                  key={i}
                  className="h-4 w-4 rounded-full border-2 border-white shadow-sm ring-1 ring-cream-300"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              {product.colors.length > 3 && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-cream-300 text-[8px] font-bold text-ink-600 ring-1 ring-cream-300">
                  +{product.colors.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}