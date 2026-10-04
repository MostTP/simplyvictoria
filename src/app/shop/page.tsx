"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { gql, useQuery } from "@apollo/client";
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
import { categories as categoryCatalog } from "@/lib/data";

const productTagNames = ["ASAKE", "ABEKE", "AJOKE", "AGBEKE", "ALAKE", "ABEFE", "AYANFE"];

const GET_PRODUCTS = gql`
  query GetProducts {
    products(first: 100) {
      nodes {
        databaseId
        name
        slug
        shortDescription
        description
        image { sourceUrl altText }
        galleryImages { nodes { sourceUrl altText } }
        productCategories { nodes { name slug } }
        productTags { nodes { name slug } }
        ... on SimpleProduct {
          price regularPrice salePrice onSale
          attributes { nodes { name options } }
        }
        ... on VariableProduct {
          price regularPrice salePrice onSale
          attributes { nodes { name options } }
        }
      }
    }
  }
`;

interface WcAttribute { name: string; options: string[]; }
interface WcProduct {
  databaseId: number;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: string | null;
  regularPrice: string | null;
  salePrice: string | null;
  onSale: boolean | null;
  image: { sourceUrl: string; altText: string } | null;
  galleryImages: { nodes: { sourceUrl: string; altText: string }[] };
  productCategories: { nodes: { name: string; slug: string }[] };
  productTags: { nodes: { name: string; slug: string }[] };
  attributes: { nodes: WcAttribute[] };
}

const priceRanges = [
  { label: "Under £50", min: 0, max: 50 },
  { label: "£50 - £100", min: 50, max: 100 },
  { label: "£100 - £200", min: 100, max: 200 },
  { label: "£200+", min: 200, max: Infinity },
];

function ShopContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "";
  const requestedTag = searchParams.get("tag") || "";
  const selectedTag = productTagNames.find(
    (tag) => tag.toLowerCase() === requestedTag.toLowerCase()
  );

  const { data, loading, error } = useQuery<{ products: { nodes: WcProduct[] } }>(GET_PRODUCTS);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [sort, setSort] = useState("featured");

  const rawProducts: WcProduct[] = data?.products?.nodes || [];

  const products = useMemo(() => {
    return rawProducts.map((p) => {
      const priceNum = parseFloat((p.price || "0").replace(/[^0-9.]/g, ""));
      const colorAttr = p.attributes?.nodes?.find((a) =>
        a.name.toLowerCase().includes("color")
      );
      const sizeAttr = p.attributes?.nodes?.find((a) =>
        a.name.toLowerCase().includes("size")
      );
      return {
        id: String(p.databaseId),
        name: p.name,
        price: priceNum,
        image:
          p.image?.sourceUrl ||
          "https://placehold.co/600x750/f3ede3/8a8478?text=No+Image",
        category: p.productCategories?.nodes?.[0]?.name || "General",
        description: p.shortDescription || p.description || "",
        colors: colorAttr?.options || [],
        sizes: sizeAttr?.options || [],
        occasion: p.productCategories?.nodes?.map((c) => c.name) || [],
        tags: p.productTags?.nodes?.map((tag) => tag.name) || [],
        rating: 4.8,
      };
    });
  }, [rawProducts]);

  const categories = categoryCatalog.map((category) => category.name);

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
        product.tags.some((tag) => tag.toLowerCase() === selectedTag.toLowerCase())
      );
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
  }, [products, selectedTag, selectedCategories, selectedPrices, sort]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-gold-500" />
        <p className="mt-4 text-sm text-ink-500">Loading collection...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 py-20 text-center">
        <p className="font-medium text-red-600">Failed to load products.</p>
        <p className="mt-2 text-sm text-red-500">{error.message}</p>
      </div>
    );
  }

  const hasActiveFilters =
    selectedCategories.length > 0 || selectedPrices.length > 0;

  if (!selectedTag && !initialCategory) {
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
          {productTagNames.map((tagName, index) => {
            const taggedProducts = products.filter((product) =>
              product.tags.some((tag) => tag.toLowerCase() === tagName.toLowerCase())
            );
            const count = taggedProducts.length;
            const coverImage = taggedProducts[0]?.image;

            return (
              <Link
                key={tagName}
                href={`/shop?tag=${encodeURIComponent(tagName)}`}
                className="group animate-fade-up"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-cream-300 bg-cream-200 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-gold-400 group-hover:shadow-lg">
                  {coverImage && (
                    <img
                      src={coverImage}
                      alt=""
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
        ) : (
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
            The Collection
          </p>
        )}
        <h1 className="font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
          {selectedTag || "Shop by Category"}
        </h1>
        <p className="mt-2 max-w-2xl text-ink-600">
          {selectedTag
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
            {filtered.map((p, i) => (
              <div
                key={p.id}
                className="animate-fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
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