"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ProductCard } from "@/components/product-ard";
import { useCart } from "@/lib/cart-context";
import { Truck, Shield, ArrowLeft, ShoppingBag } from "lucide-react";


const GET_PRODUCT = gql`
  query GetProduct($id: ID!) {
    product(id: $id, idType: DATABASE_ID) {
      databaseId
      name
      slug
      description
      shortDescription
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
      related(first: 4) {
        nodes {
          databaseId
          name
          slug
          image {
            sourceUrl
          }
          ... on SimpleProduct {
            price
          }
          ... on VariableProduct {
            price
          }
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
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-40 sm:px-6">
        <p className="text-stone-500">Loading product...</p>
      </div>
    );
  }

  if (error || !data?.product) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-40 text-center sm:px-6">
        <p className="font-serif text-xl text-stone-300">Product not found</p>
        <p className="mt-2 text-sm text-stone-500">
          {error?.message || "This product may have been removed."}
        </p>
        <Link href="/shop" className="mt-6">
          <Button className="bg-amber-500 text-stone-950 hover:bg-amber-400">
            Back to Collection
          </Button>
        </Link>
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
    "https://placehold.co/600x750/1c1917/78716c?text=No+Image";

  const relatedProducts =
    product.related?.nodes?.map((p: any) => ({
      id: String(p.databaseId),
      name: p.name,
      price: parseFloat((p.price || "0").replace(/[^0-9.]/g, "")),
      image:
        p.image?.sourceUrl ||
        "https://placehold.co/600x750/1c1917/78716c?text=No+Image",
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
        colors: colors,
        sizes: sizes,
        occasion: product.productCategories?.nodes?.map((c) => c.name) || [],
        rating: 4.8,
      },
      quantity,
      selectedColor,
      selectedSize,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link
        href="/shop"
        className="mb-6 inline-flex items-center text-sm text-stone-500 hover:text-white"
      >
        <ArrowLeft className="mr-1 h-4 w-4" /> Back to collection
      </Link>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Images Column */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-stone-800 bg-stone-900">
            <img
              src={currentImage}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Gallery Thumbnails */}
          {allImages.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
              {allImages.map((src, idx) => (
                <button
                  key={idx}
                  onClick={() => setMainImage(src)}
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    currentImage === src
                      ? "border-amber-500 ring-2 ring-amber-500/20"
                      : "border-stone-700 opacity-70 hover:opacity-100"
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

        {/* Info */}
        <div className="flex flex-col">
          <Badge
            variant="secondary"
            className="mb-3 w-fit border-stone-700 bg-stone-800 text-stone-300"
          >
            {product.productCategories?.nodes?.[0]?.name || "General"}
          </Badge>
          <h1 className="font-serif text-3xl font-bold text-white">
            {product.name}
          </h1>

          <div className="mt-4 font-serif text-3xl font-bold text-amber-400">
            £{priceNum}
          </div>

          <div
            className="mt-6 leading-relaxed text-stone-400"
            dangerouslySetInnerHTML={{
              __html: product.description || product.shortDescription || "",
            }}
          />

          {/* Colors */}
          {colors.length > 0 && (
            <div className="mt-6">
              <span className="text-sm font-medium text-stone-300">Color</span>
              <div className="mt-2 flex gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                      selectedColor === color
                        ? "border-amber-500 bg-amber-500/10 text-amber-400"
                        : "border-stone-700 bg-stone-900 text-stone-400 hover:border-stone-600"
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
            <div className="mt-6">
              <span className="text-sm font-medium text-stone-300">Size</span>
              <div className="mt-2 flex gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                      selectedSize === size
                        ? "border-amber-500 bg-amber-500/10 text-amber-400"
                        : "border-stone-700 bg-stone-900 text-stone-400 hover:border-stone-600"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Separator className="my-8 bg-stone-800" />

          {/* Quantity + Add to Cart */}
          <div className="flex items-center gap-4">
            <div className="flex items-center rounded-lg border border-stone-700 bg-stone-900">
              <button
                className="px-4 py-2 text-stone-400 hover:text-white"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                -
              </button>
              <span className="w-10 text-center text-white">{quantity}</span>
              <button
                className="px-4 py-2 text-stone-400 hover:text-white"
                onClick={() => setQuantity((q) => q + 1)}
              >
                +
              </button>
            </div>
            <Button
              className="flex-1 bg-amber-500 text-stone-950 hover:bg-amber-400"
              onClick={handleAddToCart}
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              Add to Bag
            </Button>
          </div>

          <div className="mt-6 flex gap-6 text-sm text-stone-500">
            <span className="flex items-center gap-1">
              <Truck className="h-4 w-4" /> Free shipping
            </span>
            <span className="flex items-center gap-1">
              <Shield className="h-4 w-4" /> Handmade to order
            </span>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-20">
          <h2 className="mb-8 font-serif text-2xl font-semibold text-stone-50">
            Related Pieces
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}