import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-ard";
import { ArrowRight, Sparkles, Truck, Shield, Heart } from "lucide-react";
import { categories } from "@/lib/data";
import { getStorefrontImages } from "@/lib/storefront-images";

const WP_BASE_URL =
  process.env.NEXT_PUBLIC_WP_URL?.replace(/\/$/, "") || "https://simplyvictoria1.com";
const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_WP_GRAPHQL_URL || `${WP_BASE_URL}/graphql`;

const GET_HOMEPAGE_DATA = `
  query GetHomepageData {
    products(first: 4) {
      nodes {
        databaseId
        name
        slug
        shortDescription
        description
        image { sourceUrl altText }
        productCategories { nodes { name slug } }
        ... on SimpleProduct { price attributes { nodes { name options } } }
        ... on VariableProduct { price attributes { nodes { name options } } }
      }
    }
  }
`;

export const revalidate = 60;

interface WcProduct {
  databaseId: number;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: string | null;
  image: { sourceUrl: string; altText: string } | null;
  productCategories: { nodes: { name: string; slug: string }[] };
  attributes: { nodes: { name: string; options: string[] }[] };
}
type HomepageData = {
  products: { nodes: WcProduct[] };
};

async function fetchHomepageData() {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: GET_HOMEPAGE_DATA }),
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error("Unable to load homepage data.");
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0]?.message || "GraphQL error");
  return json.data as HomepageData;
}

export default async function HomePage() {
  const siteImages = await getStorefrontImages();
  let data: HomepageData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await fetchHomepageData();
  } catch (error: unknown) {
    errorMessage =
      error && typeof error === "object" && "message" in error
        ? String((error as { message?: unknown }).message)
        : "Unable to load products.";
  }

  if (errorMessage) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="text-red-600">Unable to load products.</p>
        <p className="mt-2 text-sm text-ink-500">{errorMessage}</p>
        <Button className="mt-6 bg-gold-500 text-white hover:bg-gold-600">
          Retry
        </Button>
      </div>
    );
  }

  const products =
    data?.products?.nodes.map((p) => {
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
        rating: 4.8,
      };
    }) || [];

  return (
    <div className="relative">
      {/* ───────────── Hero ───────────── */}
      <section className="relative min-h-[85vh] overflow-hidden border-b border-cream-300">
        <div className="absolute inset-0">
          <img
            src={siteImages.heroUrl}
            alt="Elegant fascinator collection"
            className="h-full w-full object-cover"
          />
          {/* Light overlay so text stays readable but image visible */}
          <div className="absolute inset-0 bg-gradient-to-br from-cream-100/95 via-cream-100/80 to-cream-100/40" />
          <div className="absolute inset-0 pattern-grid opacity-30" />
        </div>

        {/* Soft gold glows */}
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-gold-300/20 blur-3xl" />
        <div className="absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-gold-300/20 blur-3xl" />

        <div className="relative z-10 mx-auto flex min-h-[85vh] max-w-7xl items-center px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-white/70 px-4 py-1.5 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              <span className="text-xs font-medium tracking-[0.2em] text-gold-700 uppercase">
                Handcrafted in London
              </span>
            </div>

            <h1 className="animate-fade-up stagger-1 text-balance font-serif text-4xl font-bold leading-[1.1] text-ink-900 sm:text-5xl lg:text-7xl">
              Exquisite Headpieces for{" "}
              <span className="bg-gradient-to-r from-gold-500 to-gold-700 bg-clip-text text-transparent">
                Unforgettable
              </span>{" "}
              Moments
            </h1>

            <p className="animate-fade-up stagger-2 mt-6 max-w-xl text-pretty text-base leading-relaxed text-ink-700 sm:text-lg">
              From Royal Ascot to intimate weddings, discover our curated
              collection of fascinators, hatinators, and bridal headpieces —
              each one handmade to order.
            </p>

            <div className="animate-fade-up stagger-3 mt-10 flex flex-col gap-4 sm:flex-row">
              <Link href="/shop">
                <Button className="group h-14 w-full bg-gold-500 px-8 text-sm font-semibold tracking-wide text-white shadow-lg shadow-gold-500/20 transition-all hover:bg-gold-600 hover:shadow-gold-500/30 sm:w-auto">
                  Explore Collection
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/shop?category=Custom%20headpieces">
                <Button
                  variant="outline"
                  className="h-14 w-full border-ink-300 bg-white/80 px-8 text-sm tracking-wide text-ink-800 backdrop-blur-sm transition-all hover:border-gold-500/60 hover:bg-white hover:text-gold-700 sm:w-auto"
                >
                  Custom Headpieces
                </Button>
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="animate-fade-up stagger-4 mt-12 flex flex-wrap gap-6">
              {[
                { icon: Truck, label: "Free UK Shipping" },
                { icon: Shield, label: "Handmade to Order" },
                { icon: Heart, label: "Loved by 2,000+" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-xs text-ink-600"
                >
                  <item.icon className="h-4 w-4 text-gold-600" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Featured Products ───────────── */}
      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="pattern-dots absolute inset-0 opacity-40" />

        <div className="relative mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
              Curated Selection
            </p>
            <h2 className="text-balance font-serif text-3xl font-semibold text-ink-900 sm:text-4xl lg:text-5xl">
              Featured Pieces
            </h2>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-1 text-sm text-gold-600 transition-colors hover:text-gold-700"
          >
            View all collections
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {products.map((p, i) => (
              <div
                key={p.id}
                className="animate-fade-up"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-cream-300 bg-white py-20 text-center">
            <p className="font-serif text-lg text-ink-900">No products found.</p>
            <p className="mt-1 text-sm text-ink-500">
              Add products in your WordPress admin to see them here.
            </p>
          </div>
        )}
      </section>

      {/* ───────────── Categories ───────────── */}
      <section className="relative border-y border-cream-300 bg-cream-200/60 py-20 lg:py-28">
        <div className="pattern-diagonal absolute inset-0 opacity-50" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
              Shop by Occasion
            </p>
            <h2 className="text-balance font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
              Find Your Perfect Moment
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat, i) => (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="animate-fade-up group"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="relative overflow-hidden rounded-2xl border border-cream-300 bg-white p-8 text-center shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/60 hover:shadow-xl hover:shadow-gold-500/10">
                  <div className="glow-gold absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                  <div className="relative">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-gold-400/40 bg-gold-50 transition-all duration-500 group-hover:scale-110 group-hover:border-gold-500 group-hover:bg-gold-100">
                      <Sparkles className="h-6 w-6 text-gold-600 transition-colors group-hover:text-gold-700" />
                    </div>
                    <h3 className="font-serif text-xl font-medium text-ink-900 transition-colors group-hover:text-gold-700">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-sm text-ink-500">{cat.description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Craftsmanship ───────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="relative overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-sm">
          <div className="pattern-grid absolute inset-0 opacity-40" />

          <div className="relative grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
            <div>
              <p className="mb-2 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
                Our Atelier
              </p>
              <h2 className="text-balance font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
                Bespoke Craftsmanship
              </h2>
              <p className="mt-4 leading-relaxed text-ink-600">
                Every Victoria piece begins with premium materials, ethically
                sourced feathers, and hand-dyed silk flowers. Our milliners
                spend up to twelve hours on each headpiece, ensuring every
                stitch, curl, and crystal is placed with intention.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4">
                {[
                  { value: "12+", label: "Hours per piece" },
                  { value: "100%", label: "Handmade" },
                  { value: "48h", label: "Express delivery" },
                ].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="font-serif text-3xl font-bold text-gold-600 sm:text-4xl">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[10px] tracking-widest text-ink-500 uppercase">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-cream-300">
              <img
                src={siteImages.atelierUrl}
                alt="Millinery workshop"
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}