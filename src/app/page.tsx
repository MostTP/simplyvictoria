import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-ard";
import { ArrowRight, Sparkles } from "lucide-react";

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
        image {
          sourceUrl
          altText
        }
        productCategories {
          nodes {
            name
            slug
          }
        }
        ... on SimpleProduct {
          price
          attributes {
            nodes {
              name
              options
            }
          }
        }
        ... on VariableProduct {
          price
          attributes {
            nodes {
              name
              options
            }
          }
        }
      }
    }
    productCategories(first: 12) {
      nodes {
        databaseId
        name
        slug
        count
        image {
          sourceUrl
        }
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

interface WcCategory {
  databaseId: number;
  name: string;
  slug: string;
  count: number | null;
  image: { sourceUrl: string } | null;
}

type HomepageData = {
  products: { nodes: WcProduct[] };
  productCategories: { nodes: WcCategory[] };
};

async function fetchHomepageData() {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: GET_HOMEPAGE_DATA }),
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error("Unable to load homepage data.");
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0]?.message || "GraphQL returned an error.");
  }

  return json.data as HomepageData;
}

export default async function HomePage() {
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
        <p className="text-red-400">Unable to load products.</p>
        <p className="mt-2 text-sm text-stone-500">{errorMessage}</p>
        <Button
          className="mt-6 bg-amber-500 text-stone-950 hover:bg-amber-400"
          onClick={() => window.location.reload()}
        >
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
          "https://placehold.co/600x750/1c1917/78716c?text=No+Image",
        category: p.productCategories?.nodes?.[0]?.name || "General",
        description: p.shortDescription || p.description || "",
        colors: colorAttr?.options || [],
        sizes: sizeAttr?.options || [],
        occasion: p.productCategories?.nodes?.map((c) => c.name) || [],
        rating: 4.8,
      };
    }) || [];

  const categories =
    data?.productCategories?.nodes.map((c) => ({
      id: String(c.databaseId),
      name: c.name,
      description: c.count ? `${c.count} pieces` : "View collection",
      slug: c.slug,
    })) || [];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-stone-800">
        <div className="absolute inset-0">
          <img
            src="/hero.png"
            alt="Elegant fascinator"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/60 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-32 sm:px-6 sm:py-40">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-medium tracking-[0.3em] text-amber-400 uppercase">
              Handcrafted in London
            </p>
            <h1 className="font-serif text-5xl font-bold leading-tight text-stone-50 sm:text-7xl">
              Exquisite Headpieces for Unforgettable Moments
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-stone-400">
              From Royal Ascot to intimate weddings, discover our curated
              collection of fascinators, hatinators, and bridal headpieces —
              each one handmade to order.
            </p>
            <div className="mt-10 flex gap-4">
              <Link href="/shop">
                <Button className="bg-amber-500 px-8 text-sm font-semibold tracking-wide text-stone-950 hover:bg-amber-400">
                  Explore Collection <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/shop?category=Bridal">
                <Button
                  variant="outline"
                  className="border-stone-200 bg-white px-8 text-sm tracking-wide text-stone-700 hover:border-amber-500/50 hover:text-amber-600"
                >
                  Bridal Edit
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 flex items-end justify-between">
          <div>
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-amber-500 uppercase">
              Curated Selection
            </p>
            <h2 className="font-serif text-3xl font-semibold text-stone-50">
              Featured Pieces
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm text-amber-400 transition-colors hover:text-amber-300"
          >
            View all collections →
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200 bg-white py-20 text-center text-stone-600">
            <p className="font-serif text-lg text-stone-900">No products found.</p>
            <p className="mt-1 text-sm text-stone-500">
              Add products in your WordPress admin to see them here.
            </p>
          </div>
        )}
      </section>

      {/* Categories */}
      <section className="border-t border-stone-200 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-amber-500 uppercase">
              Shop by Occasion
            </p>
            <h2 className="font-serif text-3xl font-semibold text-stone-900">
              Find Your Perfect Moment
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/shop?category=${cat.name}`}>
                <div className="group relative overflow-hidden rounded-xl border border-stone-200 bg-white transition-colors hover:border-amber-500/50">
                  <div className="p-8 text-center">
                    <Sparkles className="mx-auto mb-4 h-8 w-8 text-amber-600 transition-colors group-hover:text-amber-700" />
                    <h3 className="font-serif text-xl font-medium text-stone-900">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-sm text-stone-500">
                      {cat.description}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Craftsmanship Banner */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="rounded-2xl border border-stone-200 bg-slate-50 p-8 sm:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-medium tracking-[0.2em] text-amber-500 uppercase">
                Our Atelier
              </p>
              <h2 className="font-serif text-3xl font-semibold text-stone-900">
                Bespoke Craftsmanship
              </h2>
              <p className="mt-4 leading-relaxed text-stone-600">
                Every Victoria piece begins with premium sinamay, ethically
                sourced feathers, and hand-dyed silk flowers. Our milliners
                spend up to twelve hours on each headpiece, ensuring every
                stitch, curl, and crystal is placed with intention.
              </p>
              <div className="mt-8 flex gap-8 text-center">
                <div>
                  <div className="font-serif text-3xl font-bold text-amber-400">
                    12+
                  </div>
                  <div className="text-xs tracking-widest text-stone-500 uppercase">
                    Hours per piece
                  </div>
                </div>
                <div>
                  <div className="font-serif text-3xl font-bold text-amber-400">
                    100%
                  </div>
                  <div className="text-xs tracking-widest text-stone-500 uppercase">
                    Handmade
                  </div>
                </div>
                <div>
                  <div className="font-serif text-3xl font-bold text-amber-400">
                    48h
                  </div>
                  <div className="text-xs tracking-widest text-stone-500 uppercase">
                    Express delivery
                  </div>
                </div>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl">
              <img
                src="https://images.unsplash.com/photo-1558171813-4c088753af8f?w=800&q=80"
                alt="Millinery workshop"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}