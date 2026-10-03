"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { gql, useQuery } from "@apollo/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ProductCard } from "@/components/product-ard";
import { useCart } from "@/lib/cart-context";
import {
  Truck,
  Shield,
  ArrowLeft,
  ShoppingBag,
  Star,
  Minus,
  Plus,
} from "lucide-react";

const GET_PRODUCT = gql`
  query GetProduct($id: ID!) {
    product(id: $id, idType: DATABASE_ID) {
      databaseId
      name
      slug
      description
      shortDescription
      image { sourceUrl altText }
      galleryImages { nodes { sourceUrl altText } }
      productCategories { nodes { name slug } }
      related(first: 4) {
        nodes {
          databaseId
          name
          slug
          image { sourceUrl }
          ... on SimpleProduct { price }
          ... on VariableProduct { price }
        }
      }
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
`;

interface WcProduct {
  databaseId: number;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: string | null;
  image: { sourceUrl: string; altText: string } | null;
  galleryImages: { nodes: { sourceUrl: string; altText: string }[] };
  productCategories: { nodes: { name: string; slug: string }[] };
  attributes: { nodes: { name: string; options: string[] }[] };
  related: { nodes: any[] };
}

export default function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCart();

  const { data, loading, error } = useQuery<{ product: WcProduct | null }>(
    GET_PRODUCT,
    {
      variables: { id: String(id) },
      skip: !id,
    }
  );

  const [selectedColor, setSelectedColor] = useState<string | undefined>();
  const [selectedSize, setSelectedSize] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-40">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cream-300 border-t-gold-500" />
      </div>
    );
  }

  if (error || !data?.product) {
    return (
      <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-32 text-center sm:px-6">
        <div className="pattern-dots absolute inset-0 opacity-30" />
        <div className="relative">
          <p className="font-serif text-2xl text-ink-900">
            Product not found
          </p>
          <p className="mt-2 text-sm text-ink-500">
            {error?.message || "This product may have been removed."}
          </p>
          <Link href="/shop" className="mt-8 inline-block">
            <Button className="bg-gold-500 text-white hover:bg-gold-600">
              Back to Collection
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const product = data.product;
  const priceNum = parseFloat((product.price || "0").replace(/[^0-9.]/g, ""));
  const colorAttr = product.attributes?.nodes?.find((a) =>
    a.name.toLowerCase().includes("color")
  );
  const sizeAttr = product.attributes?.nodes?.find((a) =>
    a.name.toLowerCase().includes("size")
  );

  const colors = colorAttr?.options || [];
  const sizes = sizeAttr?.options || [];

  const allImages = [
    product.image?.sourceUrl,
    ...(product.galleryImages?.nodes?.map((g) => g.sourceUrl) || []),
  ].filter(Boolean) as string[];

  const currentImage =
    mainImage ||
    allImages[0] ||
    "https://placehold.co/600x750/f3ede3/8a8478?text=No+Image";

  const relatedProducts =
    product.related?.nodes?.map((p: any) => ({
      id: String(p.databaseId),
      name: p.name,
      price: parseFloat((p.price || "0").replace(/[^0-9.]/g, "")),
      image:
        p.image?.sourceUrl ||
        "https://placehold.co/600x750/f3ede3/8a8478?text=No+Image",
      category: "General",
      description: "",
      colors: [],
      sizes: [],
      occasion: [],
      rating: 4.8,
    })) || [];

  const handleAddToCart = () => {
    addItem({
      product: {
        id: String(product.databaseId),
        name: product.name,
        price: priceNum,
        image: product.image?.sourceUrl || "",
        category: product.productCategories?.nodes?.[0]?.name || "General",
        description: product.shortDescription || product.description || "",
        colors,
        sizes,
        occasion: product.productCategories?.nodes?.map((c) => c.name) || [],
        rating: 4.8,
      },
      quantity,
      selectedColor,
      selectedSize,
    });
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pattern-dots absolute inset-0 opacity-20" />

      <div className="relative">
        <Link
          href="/shop"
          className="group mb-6 inline-flex items-center text-sm text-ink-500 transition-colors hover:text-gold-600"
        >
          <ArrowLeft className="mr-1 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to collection
        </Link>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Images Column */}
          <div>
            <div className="relative overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-sm">
              <img
                src={currentImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              {priceNum > 150 && (
                <Badge className="absolute left-4 top-4 bg-gold-500 text-white">
                  Premium
                </Badge>
              )}
            </div>

            {allImages.length > 1 && (
              <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {allImages.map((src, idx) => (
                  <button
                    key={idx}
                    onClick={() => setMainImage(src)}
                    className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-all ${
                      currentImage === src
                        ? "border-gold-500 ring-2 ring-gold-500/20"
                        : "border-cream-300 opacity-70 hover:border-gold-400 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${product.name} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="bg-gold-50 text-gold-700 ring-1 ring-gold-200">
                {product.productCategories?.nodes?.[0]?.name || "General"}
              </Badge>
              <div className="flex items-center gap-1 text-sm text-ink-500">
                <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                <span className="font-medium text-ink-700">4.8</span>
                <span>· 124 reviews</span>
              </div>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-ink-900 sm:text-4xl lg:text-5xl">
              {product.name}
            </h1>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-serif text-4xl font-bold text-gold-600">
                £{priceNum}
              </span>
              <span className="text-sm text-ink-500">incl. VAT</span>
            </div>

            <div
              className="mt-6 prose prose-sm max-w-none text-ink-600 prose-headings:font-serif prose-headings:text-ink-900 prose-strong:text-ink-900"
              dangerouslySetInnerHTML={{
                __html:
                  product.description || product.shortDescription || "",
              }}
            />

            <Separator className="my-8 bg-cream-200" />

            {/* Colors */}
            {colors.length > 0 && (
              <div className="mb-6">
                <div className="mb-3 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-ink-900">
                    Color
                  </span>
                  {selectedColor && (
                    <span className="text-xs text-ink-500">
                      {selectedColor}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`rounded-lg border px-4 py-2 text-sm transition-all ${
                        selectedColor === color
                          ? "border-gold-500 bg-gold-50 text-gold-700 ring-2 ring-gold-500/20"
                          : "border-cream-300 bg-white text-ink-600 hover:border-gold-400 hover:text-gold-700"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {sizes.length > 0 && (
              <div className="mb-6">
                <div className="mb-3 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-ink-900">
                    Size
                  </span>
                  {selectedSize && (
                    <span className="text-xs text-ink-500">
                      {selectedSize}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[3rem] rounded-lg border px-4 py-2 text-sm transition-all ${
                        selectedSize === size
                          ? "border-gold-500 bg-gold-50 text-gold-700 ring-2 ring-gold-500/20"
                          : "border-cream-300 bg-white text-ink-600 hover:border-gold-400 hover:text-gold-700"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <div className="inline-flex items-center overflow-hidden rounded-lg border border-cream-300 bg-white shadow-sm">
                <button
                  aria-label="Decrease quantity"
                  className="px-4 py-3 text-ink-500 transition-colors hover:bg-cream-100 hover:text-gold-600"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center font-medium text-ink-900">
                  {quantity}
                </span>
                <button
                  aria-label="Increase quantity"
                  className="px-4 py-3 text-ink-500 transition-colors hover:bg-cream-100 hover:text-gold-600"
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                className="h-12 flex-1 bg-gold-500 text-sm font-semibold text-white shadow-lg shadow-gold-500/20 hover:bg-gold-600"
                onClick={handleAddToCart}
              >
                <ShoppingBag className="mr-2 h-4 w-4" />
                Add to Bag · £{(priceNum * quantity).toFixed(2)}
              </Button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg border border-cream-200 bg-cream-50/60 p-3 text-xs text-ink-600">
                <Truck className="h-4 w-4 shrink-0 text-gold-600" />
                Free UK shipping on orders over £100
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-cream-200 bg-cream-50/60 p-3 text-xs text-ink-600">
                <Shield className="h-4 w-4 shrink-0 text-gold-600" />
                Handmade to order in London
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-20">
            <div className="mb-8">
              <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">
                You may also like
              </p>
              <h2 className="font-serif text-2xl font-semibold text-ink-900 sm:text-3xl">
                Related Pieces
              </h2>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}