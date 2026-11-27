"use client";

import { useState, useMemo, Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ProductCard } from "@/components/product-ard";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ArrowLeft, Loader2, SlidersHorizontal, Tag, X } from "lucide-react";
import {
  categories as categoryCatalog,
  productTagNames,
  type Product,
} from "@/lib/data";
import { normalizeProductSearchQuery } from "@/lib/product-search";

interface ShopProduct extends Product {
  tags: {
    id: number;
    name: string;
    slug: string;
    imageUrl: string | null;
    imageAlt: string;
  }[];
}

const priceRanges = [
  { label: "Under £50", min: 0, max: 50 },
  { label: "£50 - £100", min: 50, max: 100 },
  { label: "£100 - £200", min: 100, max: 200 },
  { label: "£200+", min: 200, max: Infinity },
];

function ShopContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const initialCategory = searchParams.get("category") || "";
  const searchTerm = normalizeProductSearchQuery(searchParams.get("search") || "");
  const requestedTag = searchParams.get("tag") || "";
  const selectedTag = productTagNames.find(
    (tag) => tag.toLowerCase() === requestedTag.toLowerCase()
  );

  useEffect(() => {
    let active = true;
    fetch("/api/products")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Failed to load products.");
        return result as ShopProduct[];
      })
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Failed to load products.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [sort, setSort] = useState("featured");

  const categories = [
    ...new Set([
      ...categoryCatalog.map((category) => category.name),
      ...products.flatMap((product) => product.occasion),
    ]),
  ];

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const togglePrice = (label: string) => {
    setSelectedPrices((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedPrices([]);
  };

  const filtered = useMemo(() => {
    let result = [...products];

    if (selectedTag) {
      result = result.filter((product) =>
        product.tags.some((tag) => tag.name.toLowerCase() === selectedTag.toLowerCase())
      );
    }

    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      result = result.filter((product) => product.name.toLowerCase().includes(query));
    }

    if (selectedCategories.length > 0) {
      result = result.filter((p) =>
        selectedCategories.some((category) => p.occasion.includes(category))
      );
    }

    if (selectedPrices.length > 0) {
      result = result.filter((p) =>
        selectedPrices.some((label) => {
          const range = priceRanges.find((r) => r.label === label);
          return range ? p.price >= range.min && p.price <= range.max : false;
        })
      );
    }

    if (sort === "price-low") result.sort((a, b) => a.price - b.price);
    if (sort === "price-high") result.sort((a, b) => b.price - a.price);

    return result;
  }, [products, selectedTag, searchTerm, selectedCategories, selectedPrices, sort]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-gold-500" />
        <p className="mt-4 text-sm text-ink-500">Loading collection...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 py-20 text-center">
        <p className="font-medium text-red-600">Failed to load products.</p>
        <p className="mt-2 text-sm text-red-500">{loadError}</p>
      </div>
    );
  }

  const hasActiveFilters =
    selectedCategories.length > 0 || selectedPrices.length > 0;

  if (!selectedTag && !initialCategory && !searchTerm) {
    return (
      <div>
        <div className="mb-8">
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
            The Collection
          </p>
          <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
            Shop by Tag
          </h1>
          <p className="mt-2 max-w-2xl text-ink-600">
            Browse the collection by designer tag.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {productTagNames.map((tagName) => {
            const taggedProducts = products.filter((product) =>
              product.tags.some((tag) => tag.name.toLowerCase() === tagName.toLowerCase())
            );
            const count = taggedProducts.length;
            const tagImage = taggedProducts[0]?.tags.find(
              (tag) => tag.name.toLowerCase() === tagName.toLowerCase()
            );
            const coverImage = tagImage?.imageUrl || taggedProducts[0]?.image;

            return (
              <Link
                key={tagName}
                href={`/shop?tag=${encodeURIComponent(tagName)}`}
                className="group scroll-reveal"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-cream-300 bg-cream-200 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-gold-400 group-hover:shadow-lg">
                  {coverImage && (
                    <img
                      src={coverImage}
                      alt={tagImage?.imageUrl ? tagImage.imageAlt : ""}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-white">
                      <Tag className="size-4 shrink-0 text-gold-300" />
                      <h2 className="font-serif text-2xl font-semibold">
                        {tagName}
                      </h2>
                    </div>
                    <span className="shrink-0 text-xs text-white/85">
                      {count} {count === 1 ? "piece" : "pieces"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8">
        {selectedTag ? (
          <Link
            href="/shop"
            className="mb-4 inline-flex items-center gap-2 text-sm text-ink-500 transition-colors hover:text-gold-700"
          >
            <ArrowLeft className="size-4" />
            All tags
          </Link>
        ) : searchTerm ? (
          <Link
            href="/shop"
            className="mb-4 inline-flex items-center gap-2 text-sm text-ink-500 transition-colors hover:text-gold-700"
          >
            <ArrowLeft className="size-4" />
            Clear search
          </Link>
        ) : (
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
            The Collection
          </p>
        )}
        <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
          {searchTerm ? "Search results" : selectedTag || "Shop by Category"}
        </h1>
        <p className="mt-2 max-w-2xl text-ink-600">
          {searchTerm
            ? `Showing products matching “${searchTerm}”.`
            : selectedTag
            ? `Pieces tagged ${selectedTag}`
            : "Browse handcrafted headpieces by category."}
        </p>
      </div>

    <div className="flex flex-col gap-8 lg:flex-row">
      {/* Sidebar Filters (desktop) */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-24 rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-900">
              <SlidersHorizontal className="h-4 w-4 text-gold-600" />
              Filters
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs font-medium text-gold-600 hover:text-gold-700"
              >
                Clear
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <div className="mb-5 flex flex-wrap gap-2">
              {selectedCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className="inline-flex items-center gap-1 rounded-full border border-gold-200 bg-gold-50 px-2.5 py-1 text-xs text-gold-700 transition-colors hover:bg-gold-100"
                >
                  {cat}
                  <X className="h-3 w-3" />
                </button>
              ))}
              {selectedPrices.map((price) => (
                <button
                  key={price}
                  onClick={() => togglePrice(price)}
                  className="inline-flex items-center gap-1 rounded-full border border-gold-200 bg-gold-50 px-2.5 py-1 text-xs text-gold-700 transition-colors hover:bg-gold-100"
                >
                  {price}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}

          <div className="mb-6">
            <h3 className="mb-3 text-xs font-medium tracking-widest text-ink-500 uppercase">
              Category
            </h3>
            <div className="space-y-2.5">
              {categories.map((cat) => (
                <label
                  key={cat}
                  className="group flex cursor-pointer items-center gap-2.5"
                >
                  <Checkbox
                    checked={selectedCategories.includes(cat)}
                    onCheckedChange={() => toggleCategory(cat)}
                    className="border-cream-400 data-[state=checked]:border-gold-500 data-[state=checked]:bg-gold-500"
                  />
                  <span className="text-sm text-ink-700 transition-colors group-hover:text-gold-700">
                    {cat}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Separator className="mb-6 bg-cream-200" />

          <div>
            <h3 className="mb-3 text-xs font-medium tracking-widest text-ink-500 uppercase">
              Price
            </h3>
            <div className="space-y-2.5">
              {priceRanges.map((range) => (
                <label
                  key={range.label}
                  className="group flex cursor-pointer items-center gap-2.5"
                >
                  <Checkbox
                    checked={selectedPrices.includes(range.label)}
                    onCheckedChange={() => togglePrice(range.label)}
                    className="border-cream-400 data-[state=checked]:border-gold-500 data-[state=checked]:bg-gold-500"
                  />
                  <span className="text-sm text-ink-700 transition-colors group-hover:text-gold-700">
                    {range.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Product Grid */}
      <div className="flex-1 min-w-0">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-ink-500">
            {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
          </span>

          <div className="flex items-center gap-3">
            {/* Mobile filter sheet */}
            <Sheet>
              <SheetTrigger className="inline-flex items-center gap-2 rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm text-ink-700 shadow-sm transition-colors hover:border-gold-400 hover:text-gold-700 lg:hidden">
                <SlidersHorizontal className="h-4 w-4 text-gold-600" />
                Filters
                {hasActiveFilters && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-white">
                    {selectedCategories.length + selectedPrices.length}
                  </span>
                )}
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="max-h-[85vh] rounded-t-3xl border-t border-cream-300 bg-cream-50 p-0 lg:hidden"
              >
                <SheetHeader className="border-b border-cream-200 p-6">
                  <SheetTitle className="flex items-center justify-between font-serif text-xl text-ink-900">
                    Filters
                    {hasActiveFilters && (
                      <button
                        onClick={clearFilters}
                        className="text-xs font-medium text-gold-600 hover:text-gold-700"
                      >
                        Clear all
                      </button>
                    )}
                  </SheetTitle>
                </SheetHeader>

                <div className="overflow-y-auto p-6">
                  <div className="mb-6">
                    <h3 className="mb-3 text-xs font-medium tracking-widest text-ink-500 uppercase">
                      Category
                    </h3>
                    <div className="space-y-3">
                      {categories.map((cat) => (
                        <label
                          key={cat}
                          className="flex cursor-pointer items-center gap-3"
                        >
                          <Checkbox
                            checked={selectedCategories.includes(cat)}
                            onCheckedChange={() => toggleCategory(cat)}
                            className="border-cream-400 data-[state=checked]:border-gold-500 data-[state=checked]:bg-gold-500"
                          />
                          <span className="text-sm text-ink-700">{cat}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Separator className="mb-6 bg-cream-200" />

                  <div>
                    <h3 className="mb-3 text-xs font-medium tracking-widest text-ink-500 uppercase">
                      Price
                    </h3>
                    <div className="space-y-3">
                      {priceRanges.map((range) => (
                        <label
                          key={range.label}
                          className="flex cursor-pointer items-center gap-3"
                        >
                          <Checkbox
                            checked={selectedPrices.includes(range.label)}
                            onCheckedChange={() => togglePrice(range.label)}
                            className="border-cream-400 data-[state=checked]:border-gold-500 data-[state=checked]:bg-gold-500"
                          />
                          <span className="text-sm text-ink-700">
                            {range.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Select value={sort} onValueChange={(v) => setSort(v ?? "featured")}>
              <SelectTrigger className="w-40 border-cream-300 bg-white text-ink-700 shadow-sm sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-cream-300 bg-white">
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="scroll-reveal"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-cream-300 bg-white py-20 text-center shadow-sm">
            <p className="font-serif text-lg text-ink-900">
              No pieces match your selection.
            </p>
            <p className="mt-1 text-sm text-ink-500">
              Try adjusting your filters.
            </p>
            <Button
              onClick={clearFilters}
              variant="outline"
              className="mt-5 border-cream-300 bg-white text-ink-700 hover:border-gold-500/60 hover:text-gold-700"
            >
              Clear all filters
            </Button>
          </div>
        )}
      </div>
    </div>
    </>
  );
}

export default function ShopPage() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pattern-dots absolute inset-0 opacity-30" />

      <div className="relative">
        <Suspense
          fallback={
            <div className="flex flex-col items-center justify-center py-32">
              <Loader2 className="h-8 w-8 animate-spin text-gold-500" />
              <p className="mt-4 text-sm text-ink-500">
                Loading collection...
              </p>
            </div>
          }
        >
          <ShopContent />
        </Suspense>
      </div>
    </div>
  );
}