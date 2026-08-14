"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { ProductCard } from "@/components/product-ard";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
import { SlidersHorizontal, Loader2 } from "lucide-react";

const GET_PRODUCTS = gql`
  query GetProducts {
    products(first: 100) {
      nodes {
        databaseId
        name
        slug
        shortDescription
        description
        image {
          sourceUrl
          altText
        }
        galleryImages {
          nodes {
            sourceUrl
            altText
          }
        }
        productCategories {
          nodes {
            name
            slug
          }
        }
        ... on SimpleProduct {
          price
          regularPrice
          salePrice
          onSale
          attributes {
            nodes {
              name
              options
            }
          }
        }
        ... on VariableProduct {
          price
          regularPrice
          salePrice
          onSale
          attributes {
            nodes {
              name
              options
            }
          }
        }
      }
    }
  }
`;

interface WcAttribute {
  name: string;
  options: string[];
}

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
        image: p.image?.sourceUrl || "https://placehold.co/600x750/1c1917/78716c?text=No+Image",
        category: p.productCategories?.nodes?.[0]?.name || "General",
        description: p.shortDescription || p.description || "",
        colors: colorAttr?.options || [],
        sizes: sizeAttr?.options || [],
        occasion: p.productCategories?.nodes?.map((c) => c.name) || [],
        rating: 4.8,
      };
    });
  }, [rawProducts]);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))],
    [products]
  );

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

  const filtered = useMemo(() => {
    let result = [...products];

    if (selectedCategories.length > 0) {
      result = result.filter((p) => selectedCategories.includes(p.category));
    }

    if (selectedPrices.length > 0) {
      result = result.filter((p) =>
        selectedPrices.some((label) => {
          const range = priceRanges.find((r) => r.label === label);
          return range ? p.price >= range.min && p.price <= range.max : false;
        })
      );
    }

    if (sort === "price-low")
      result = result.sort((a, b) => a.price - b.price);
    if (sort === "price-high")
      result = result.sort((a, b) => b.price - a.price);

    return result;
  }, [products, selectedCategories, selectedPrices, sort]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        <p className="mt-4 text-sm text-stone-500">Loading collection...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-red-400">Failed to load products.</p>
        <p className="mt-2 text-sm text-stone-500">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      {/* Sidebar Filters (hidden on mobile) */}
      <aside className="hidden lg:block w-full shrink-0 lg:w-64">
        <div className="rounded-xl border border-stone-800 bg-stone-900 p-5">
          <div className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold text-stone-100">
            <SlidersHorizontal className="h-4 w-4 text-amber-500" />
            Filters
          </div>

          <div className="mb-6">
            <h3 className="mb-3 text-xs font-medium tracking-widest text-stone-500 uppercase">
              Category
            </h3>
            <div className="space-y-2">
              {categories.map((cat) => (
                <div key={cat} className="flex items-center gap-2">
                  <Checkbox
                    id={`cat-${cat}`}
                    checked={selectedCategories.includes(cat)}
                    onCheckedChange={() => toggleCategory(cat)}
                    className="border-stone-600 data-[state=checked]:border-amber-500 data-[state=checked]:bg-amber-500"
                  />
                  <Label htmlFor={`cat-${cat}`} className="text-sm text-stone-300">
                    {cat}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <Separator className="mb-6 bg-stone-800" />

          <div>
            <h3 className="mb-3 text-xs font-medium tracking-widest text-stone-500 uppercase">
              Price
            </h3>
            <div className="space-y-2">
              {priceRanges.map((range) => (
                <div key={range.label} className="flex items-center gap-2">
                  <Checkbox
                    id={`price-${range.label}`}
                    checked={selectedPrices.includes(range.label)}
                    onCheckedChange={() => togglePrice(range.label)}
                    className="border-stone-600 data-[state=checked]:border-amber-500 data-[state=checked]:bg-amber-500"
                  />
                  <Label htmlFor={`price-${range.label}`} className="text-sm text-stone-300">
                    {range.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Product Grid */}
      <div className="flex-1">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm text-stone-500">
            {filtered.length} piece{filtered.length !== 1 ? "s" : ""}
          </span>

          <div className="flex items-center gap-3">
            {/* Mobile: Filter sheet trigger */}
            <Sheet>
              <SheetTrigger className="lg:hidden inline-flex items-center gap-2 rounded-md border border-stone-800 bg-stone-900 px-3 py-2 text-sm text-stone-300">
                <SlidersHorizontal className="h-4 w-4 text-amber-500" />
                Filters
              </SheetTrigger>
              <SheetContent side="right" className="w-full max-w-md border-stone-800 bg-stone-900">
                <SheetHeader>
                  <SheetTitle className="font-serif text-lg text-stone-100">Filters</SheetTitle>
                </SheetHeader>

                <div className="p-5">
                  <div className="mb-6">
                    <h3 className="mb-3 text-xs font-medium tracking-widest text-stone-500 uppercase">
                      Category
                    </h3>
                    <div className="space-y-2">
                      {categories.map((cat) => (
                        <div key={cat} className="flex items-center gap-2">
                          <Checkbox
                            id={`mobile-cat-${cat}`}
                            checked={selectedCategories.includes(cat)}
                            onCheckedChange={() => toggleCategory(cat)}
                            className="border-stone-600 data-[state=checked]:border-amber-500 data-[state=checked]:bg-amber-500"
                          />
                          <Label htmlFor={`mobile-cat-${cat}`} className="text-sm text-stone-300">
                            {cat}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator className="mb-6 bg-stone-800" />

                  <div>
                    <h3 className="mb-3 text-xs font-medium tracking-widest text-stone-500 uppercase">
                      Price
                    </h3>
                    <div className="space-y-2">
                      {priceRanges.map((range) => (
                        <div key={range.label} className="flex items-center gap-2">
                          <Checkbox
                            id={`mobile-price-${range.label}`}
                            checked={selectedPrices.includes(range.label)}
                            onCheckedChange={() => togglePrice(range.label)}
                            className="border-stone-600 data-[state=checked]:border-amber-500 data-[state=checked]:bg-amber-500"
                          />
                          <Label htmlFor={`mobile-price-${range.label}`} className="text-sm text-stone-300">
                            {range.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Select value={sort} onValueChange={(v) => setSort(v ?? "featured")}>
              <SelectTrigger className="w-44 border-stone-800 bg-stone-900 text-stone-300">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-stone-800 bg-stone-900">
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-stone-800 bg-stone-900 py-20 text-center text-stone-500">
            <p className="font-serif text-lg">No pieces match your selection.</p>
            <p className="mt-1 text-sm">Try adjusting your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <p className="mb-1 text-xs font-medium tracking-[0.2em] text-amber-500 uppercase">
          The Collection
        </p>
        <h1 className="font-serif text-3xl font-bold text-stone-50">
          Shop Fascinators
        </h1>
        <p className="mt-1 text-stone-500">
          Handcrafted headpieces for weddings, race days, and elegant occasions
        </p>
      </div>

      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
            <p className="mt-4 text-sm text-stone-500">Loading collection...</p>
          </div>
        }
      >
        <ShopContent />
      </Suspense>
    </div>
  );
}