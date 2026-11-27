"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ImageIcon,
  Package,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  Upload,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { productTagNames } from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase/client";

interface MediaImage {
  id: number;
  src: string;
  alt: string;
}

interface ProductTerm {
  id: number;
  name: string;
}

interface AdminTag extends ProductTerm {
  slug: string;
  imageId: number | null;
  imageUrl: string | null;
  imageAlt: string;
}

interface StoreProduct {
  id: number;
  name: string;
  sku: string;
  regular_price: string;
  description: string;
  short_description: string;
  status: "draft" | "publish" | string;
  categories: ProductTerm[];
  tags: ProductTerm[];
  images: MediaImage[];
}

interface ProductDraft {
  id: number | null;
  name: string;
  sku: string;
  price: string;
  description: string;
  shortDescription: string;
  status: "draft" | "publish";
  categoryIds: number[];
  tagIds: number[];
  images: MediaImage[];
}

interface StorefrontImages {
  logoUrl: string;
  heroUrl: string;
  atelierUrl: string;
}

interface StoreOrder {
  id: string;
  email: string;
  status: "pending" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";
  total: number;
  currency: string;
  date: string;
  shippingAddress: Record<string, string>;
  items: { name: string; quantity: number; total: number }[];
}

const emptyDraft: ProductDraft = {
  id: null,
  name: "",
  sku: "",
  price: "",
  description: "",
  shortDescription: "",
  status: "draft",
  categoryIds: [],
  tagIds: [],
  images: [],
};

const defaultImages: StorefrontImages = {
  logoUrl: "/Simplyvictoria_Black_Logo.png",
  heroUrl: "/hero.png",
  atelierUrl: "/hero.png",
};

const imageSettings: { key: keyof StorefrontImages; title: string; description: string }[] = [
  { key: "logoUrl", title: "Store logo", description: "Shown in the site navigation." },
  { key: "heroUrl", title: "Homepage hero", description: "The main image behind the homepage introduction." },
  { key: "atelierUrl", title: "Atelier image", description: "The image used in the craftsmanship section." },
];

function createDraft(product: StoreProduct): ProductDraft {
  return {
    id: product.id,
    name: product.name || "",
    sku: product.sku || "",
    price: product.regular_price || "",
    description: product.description || "",
    shortDescription: product.short_description || "",
    status: product.status === "publish" ? "publish" : "draft",
    categoryIds: product.categories?.map((category) => category.id) || [],
    tagIds: product.tags?.map((tag) => tag.id) || [],
    images: product.images || [],
  };
}

export default function AdminPage() {
  const router = useRouter();
  const tokenRef = useRef("");
  const [accessState, setAccessState] = useState<"loading" | "ready" | "denied">("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState<"products" | "tags" | "orders" | "images">("products");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [categories, setCategories] = useState<ProductTerm[]>([]);
  const [tags, setTags] = useState<AdminTag[]>([]);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [siteImages, setSiteImages] = useState<StorefrontImages>(defaultImages);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updatingOrderIds, setUpdatingOrderIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadAdminData() {
      try {
        const { data: sessionData, error: sessionError } =
          await getSupabaseClient().auth.getSession();
        if (sessionError) throw sessionError;
        const token = sessionData.session?.access_token;
        if (!token) {
          router.replace("/login?redirect=%2Fadmin");
          return;
        }
        tokenRef.current = token;

        const headers = { Authorization: `Bearer ${token}` };
        const [sessionResponse, productResponse, imageResponse, orderResponse] = await Promise.all([
          fetch("/api/admin/session", { headers }),
          fetch("/api/admin/products", { headers }),
          fetch("/api/admin/site-images", { headers }),
          fetch("/api/admin/orders", { headers }),
        ]);

        if (!sessionResponse.ok) {
          const result = await sessionResponse.json().catch(() => null);
          setError(result?.error || "Administrator access is required.");
          setAccessState("denied");
          return;
        }

        const productsResult = await productResponse.json();
        if (!productResponse.ok) throw new Error(productsResult.error || "Unable to load products.");
        const imagesResult = await imageResponse.json();
        if (!imageResponse.ok) throw new Error(imagesResult.error || "Unable to load site images.");
        const ordersResult = await orderResponse.json();
        if (!orderResponse.ok) throw new Error(ordersResult.error || "Unable to load orders.");

        setProducts(productsResult.products);
        setCategories(productsResult.categories);
        setTags(productsResult.tags);
        setSiteImages(imagesResult);
        setOrders(ordersResult);
        setAccessState("ready");
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load admin data.");
        setAccessState("denied");
      }
    }

    void loadAdminData();
  }, [router]);

  async function uploadImage(file: File) {
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/admin/media", {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenRef.current}` },
      body,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || "Image upload failed.");
    return result as MediaImage & { url: string };
  }

  async function uploadProductImages(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setNotice("");
    setUploading(true);
    try {
      const uploaded: MediaImage[] = [];
      for (const file of Array.from(files)) {
        const image = await uploadImage(file);
        uploaded.push({ id: image.id, src: image.url, alt: image.alt || file.name });
      }
      setDraft((current) => ({ ...current, images: [...current.images, ...uploaded] }));
      setNotice(`${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded to Supabase.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function uploadSiteImage(key: keyof StorefrontImages, file: File | undefined) {
    if (!file) return;
    setError("");
    setNotice("");
    setUploading(true);
    try {
      const image = await uploadImage(file);
      setSiteImages((current) => ({ ...current, [key]: image.url }));
      setNotice("Image uploaded. Save site images to publish the change.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function persistTagImage(tagId: number, imageId: number | null) {
    const response = await fetch("/api/admin/tags", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${tokenRef.current}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tagId, imageId }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || "Unable to save tag image.");
  }

  async function uploadTagImage(tag: AdminTag, file: File | undefined) {
    if (!file) return;
    setError("");
    setNotice("");
    setUploading(true);
    try {
      const image = await uploadImage(file);
      await persistTagImage(tag.id, image.id);
      setTags((current) =>
        current.map((item) =>
          item.id === tag.id
            ? {
                ...item,
                imageId: image.id,
                imageUrl: image.url,
                imageAlt: image.alt || file.name || item.name,
              }
            : item
        )
      );
      setNotice(`${tag.name} tag cover saved.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function removeTagImage(tag: AdminTag) {
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await persistTagImage(tag.id, null);
      setTags((current) =>
        current.map((item) =>
          item.id === tag.id
            ? { ...item, imageId: null, imageUrl: null, imageAlt: item.name }
            : item
        )
      );
      setNotice(`${tag.name} tag cover removed.`);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Unable to remove tag image.");
    } finally {
      setSaving(false);
    }
  }

  function updateDraft<Key extends keyof ProductDraft>(key: Key, value: ProductDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function toggleTerm(key: "categoryIds" | "tagIds", id: number) {
    setDraft((current) => {
      const values = current[key];
      return {
        ...current,
        [key]: values.includes(id) ? values.filter((value) => value !== id) : [...values, id],
      };
    });
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        draft.id ? `/api/admin/products/${draft.id}` : "/api/admin/products",
        {
          method: draft.id ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${tokenRef.current}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: draft.name,
            sku: draft.sku,
            price: draft.price,
            description: draft.description,
            shortDescription: draft.shortDescription,
            status: draft.status,
            categoryIds: draft.categoryIds,
            tagIds: draft.tagIds,
            imageIds: draft.images.map((image) => image.id),
          }),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Unable to save product.");
      const saved = result as StoreProduct;
      setProducts((current) => [saved, ...current.filter((product) => product.id !== saved.id)]);
      setDraft(createDraft(saved));
      setNotice(
        draft.id
          ? "Product changes saved."
          : saved.status === "publish"
            ? "Product published."
            : "Product created as a draft."
      );
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function saveSiteImages(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/site-images", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${tokenRef.current}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(siteImages),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Unable to save site images.");
      setNotice("Storefront images saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save site images.");
    } finally {
      setSaving(false);
    }
  }

  async function updateOrderStatus(orderId: string, status: StoreOrder["status"]) {
    setError("");
    setNotice("");
    setUpdatingOrderIds((current) => [...current, orderId]);
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${tokenRef.current}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: orderId, status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Unable to update order.");
      setOrders((current) =>
        current.map((order) => order.id === orderId ? { ...order, status } : order)
      );
      setNotice("Order status updated.");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update order.");
    } finally {
      setUpdatingOrderIds((current) => current.filter((id) => id !== orderId));
    }
  }

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.sku}`.toLowerCase().includes(search.toLowerCase())
  );

  if (accessState === "loading") {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4 text-sm text-ink-500">
        Checking administrator access...
      </div>
    );
  }

  if (accessState === "denied") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink-900">Admin access unavailable</h1>
        <p className="mt-3 text-sm text-ink-600">{error}</p>
        <Button className="mt-6" onClick={() => router.push("/account")}>Go to account</Button>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-cream-300 pb-6">
        <div>
          <p className="mb-1 text-xs font-medium tracking-[0.2em] text-gold-600 uppercase">Store management</p>
          <h1 className="font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">Admin</h1>
        </div>
        <div className="inline-flex rounded-lg border border-cream-300 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${activeTab === "products" ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-cream-100"}`}
          >
            <Package className="size-4" /> Products
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tags")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${activeTab === "tags" ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-cream-100"}`}
          >
            <Tag className="size-4" /> Tag images
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${activeTab === "orders" ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-cream-100"}`}
          >
            <Package className="size-4" /> Orders
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("images")}
            className={`inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${activeTab === "images" ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-cream-100"}`}
          >
            <ImageIcon className="size-4" /> Site images
          </button>
        </div>
      </header>

      {error && <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="mb-5 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</div>}

      {activeTab === "products" ? (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="min-w-0 border-b border-cream-300 pb-5 lg:border-r lg:border-b-0 lg:pr-5 lg:pb-0">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-ink-900">Products <span className="font-sans text-sm font-normal text-ink-500">{products.length}</span></h2>
              <Button size="sm" onClick={() => { setDraft(emptyDraft); setNotice(""); setError(""); }}>
                <Plus className="size-4" /> New
              </Button>
            </div>
            <div className="relative mb-3">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" className="pl-9" />
            </div>
            <div className="max-h-[70vh] space-y-1 overflow-y-auto">
              {filteredProducts.map((product) => (
                <button
                  type="button"
                  key={product.id}
                  onClick={() => { setDraft(createDraft(product)); setNotice(""); setError(""); }}
                  className={`flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors ${draft.id === product.id ? "bg-cream-200" : "hover:bg-cream-100"}`}
                >
                  <div className="size-12 shrink-0 overflow-hidden rounded border border-cream-300 bg-cream-100">
                    {product.images?.[0]?.src && <img src={product.images[0].src} alt="" className="size-full object-cover" />}
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink-800">{product.name}</span>
                    <span className="mt-0.5 block text-xs text-ink-500">{product.status === "publish" ? "Published" : "Draft"} · {product.regular_price ? `£${product.regular_price}` : "No price"}</span>
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <form onSubmit={saveProduct} className="min-w-0 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <p className="text-xs font-medium tracking-widest text-gold-600 uppercase">{draft.id ? `Product #${draft.id}` : "New product"}</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-ink-900">{draft.name || "Product details"}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="product-status" className="sr-only">Status</Label>
                <select id="product-status" value={draft.status} onChange={(event) => updateDraft("status", event.target.value as ProductDraft["status"])} className="h-9 rounded-md border border-cream-300 bg-white px-2 text-sm text-ink-700">
                  <option value="draft">Draft</option>
                  <option value="publish">Published</option>
                </select>
                <Button type="submit" disabled={saving || uploading} loading={saving}>
                  <Save className="size-4" /> {saving ? "Saving..." : "Save product"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-name">Product name</Label>
                <Input id="product-name" required value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-price">Price (£)</Label>
                <Input id="product-price" inputMode="decimal" required value={draft.price} onChange={(event) => updateDraft("price", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-sku">SKU</Label>
                <Input id="product-sku" value={draft.sku} onChange={(event) => updateDraft("sku", event.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-summary">Short description</Label>
                <textarea id="product-summary" rows={2} value={draft.shortDescription} onChange={(event) => updateDraft("shortDescription", event.target.value)} className="w-full rounded-md border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 outline-none focus-visible:border-gold-500 focus-visible:ring-3 focus-visible:ring-gold-500/20" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="product-description">Description</Label>
                <textarea id="product-description" rows={6} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} className="w-full rounded-md border border-cream-300 bg-white px-3 py-2 text-sm text-ink-900 outline-none focus-visible:border-gold-500 focus-visible:ring-3 focus-visible:ring-gold-500/20" />
              </div>
            </div>

            <section className="border-t border-cream-200 pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-ink-900">Product images</h3>
                  <p className="mt-1 text-xs text-ink-500">Upload a featured image and any gallery images.</p>
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-cream-300 bg-white px-3 text-sm font-medium text-ink-700 transition-colors hover:bg-cream-100">
                  {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                  {uploading ? "Uploading..." : "Upload images"}
                  <input type="file" accept="image/*" multiple disabled={uploading} className="sr-only" onChange={(event) => { void uploadProductImages(event.target.files); event.currentTarget.value = ""; }} />
                </label>
              </div>
              {draft.images.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {draft.images.map((image, index) => (
                    <div key={`${image.id}-${index}`} className="relative aspect-square overflow-hidden rounded-md border border-cream-300 bg-cream-100">
                      <img src={image.src} alt={image.alt || "Product image"} className="size-full object-cover" />
                      {index === 0 && <span className="absolute bottom-2 left-2 rounded bg-white/95 px-2 py-1 text-[10px] font-medium text-ink-800">Featured</span>}
                      <button type="button" aria-label="Remove image" onClick={() => updateDraft("images", draft.images.filter((_, imageIndex) => imageIndex !== index))} className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-white text-red-600 shadow-sm hover:bg-red-50">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-28 items-center justify-center rounded-md border border-dashed border-cream-400 bg-cream-50 text-sm text-ink-500">No product images yet</div>
              )}
            </section>

            <div className="grid gap-6 border-t border-cream-200 pt-5 sm:grid-cols-2">
              <section>
                <h3 className="mb-3 font-serif text-xl font-semibold text-ink-900">Categories</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {categories.map((category) => (
                    <label key={category.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
                      <input type="checkbox" checked={draft.categoryIds.includes(category.id)} onChange={() => toggleTerm("categoryIds", category.id)} className="size-4 accent-[var(--color-gold-600)]" />
                      {category.name}
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <h3 className="mb-3 font-serif text-xl font-semibold text-ink-900">Tags</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {tags.map((tag) => (
                    <label key={tag.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
                      <input type="checkbox" checked={draft.tagIds.includes(tag.id)} onChange={() => toggleTerm("tagIds", tag.id)} className="size-4 accent-[var(--color-gold-600)]" />
                      {tag.name}
                    </label>
                  ))}
                </div>
              </section>
            </div>
          </form>
        </div>
      ) : activeTab === "tags" ? (
        <section>
          <div className="mb-6 border-b border-cream-200 pb-4">
            <p className="text-xs font-medium tracking-widest text-gold-600 uppercase">Shop by designer</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-ink-900">Tag cover images</h2>
            <p className="mt-1 text-sm text-ink-600">Upload a dedicated image for each designer card. Without one, the storefront uses a tagged product image.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {productTagNames.map((name) => {
              const tag = tags.find((item) => item.name.toLowerCase() === name.toLowerCase());
              if (!tag) return null;
              return (
                <article key={tag.id} className="overflow-hidden rounded-lg border border-cream-300 bg-white">
                  <div className="aspect-[4/3] bg-cream-100">
                    {tag.imageUrl ? (
                      <img src={tag.imageUrl} alt={tag.imageAlt} className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-sm text-ink-500">
                        No tag cover uploaded
                      </div>
                    )}
                  </div>
                  <div className="space-y-3 p-4">
                    <h3 className="font-serif text-lg font-semibold text-ink-900">{tag.name}</h3>
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-cream-300 bg-white px-3 text-sm font-medium text-ink-700 transition-colors hover:bg-cream-100">
                        {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                        {uploading ? "Uploading..." : tag.imageUrl ? "Replace cover" : "Upload cover"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading || saving}
                          className="sr-only"
                          onChange={(event) => {
                            void uploadTagImage(tag, event.currentTarget.files?.[0]);
                            event.currentTarget.value = "";
                          }}
                        />
                      </label>
                      {tag.imageUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={saving || uploading}
                          loading={saving}
                          onClick={() => void removeTagImage(tag)}
                        >
                          <Trash2 className="size-4" /> Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : activeTab === "images" ? (
        <form onSubmit={saveSiteImages} className="max-w-5xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-cream-200 pb-4">
            <div>
              <p className="text-xs font-medium tracking-widest text-gold-600 uppercase">Shared artwork</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-ink-900">Storefront images</h2>
              <p className="mt-1 text-sm text-ink-600">Upload once to Supabase Storage, then publish the selected images across the site.</p>
            </div>
            <Button type="submit" disabled={saving || uploading} loading={saving}><Save className="size-4" /> {saving ? "Saving..." : "Save site images"}</Button>
          </div>

          <div className="divide-y divide-cream-200">
            {imageSettings.map((setting) => (
              <section key={setting.key} className="grid gap-4 py-6 sm:grid-cols-[190px_minmax(0,1fr)]">
                <div>
                  <h3 className="font-medium text-ink-900">{setting.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-500">{setting.description}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-cream-300 bg-cream-100 p-3">
                    <img src={siteImages[setting.key]} alt={`${setting.title} preview`} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="space-y-3">
                    <Input type="text" aria-label={`${setting.title} image URL`} value={siteImages[setting.key]} onChange={(event) => setSiteImages((current) => ({ ...current, [setting.key]: event.target.value }))} />
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-cream-300 bg-white px-3 text-sm font-medium text-ink-700 transition-colors hover:bg-cream-100">
                      {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                      {uploading ? "Uploading..." : "Upload replacement"}
                      <input type="file" accept="image/*" disabled={uploading || saving} className="sr-only" onChange={(event) => { void uploadSiteImage(setting.key, event.target.files?.[0]); event.currentTarget.value = ""; }} />
                    </label>
                  </div>
                </div>
              </section>
            ))}
          </div>
        </form>
      ) : (
        <section>
          <div className="mb-6 border-b border-cream-200 pb-4">
            <p className="text-xs font-medium tracking-widest text-gold-600 uppercase">Fulfilment</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-ink-900">Orders</h2>
          </div>
          {orders.length === 0 ? (
            <p className="rounded-md border border-cream-300 bg-white p-8 text-center text-sm text-ink-600">
              No orders yet.
            </p>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <article key={order.id} className="rounded-lg border border-cream-300 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-ink-900">{order.id}</h3>
                      <p className="mt-1 text-sm text-ink-600">{order.email}</p>
                      <p className="mt-1 text-xs text-ink-500">
                        {new Date(order.date).toLocaleString()} · £{order.total.toFixed(2)}
                      </p>
                    </div>
                    <select
                      aria-label={`Status for order ${order.id}`}
                      value={order.status}
                      disabled={updatingOrderIds.includes(order.id)}
                      onChange={(event) => {
                        const nextStatus = event.target.value as StoreOrder["status"];
                        void updateOrderStatus(order.id, nextStatus);
                      }}
                      className="h-9 rounded-md border border-cream-300 bg-white px-2 text-sm text-ink-700"
                    >
                      {["pending", "paid", "processing", "shipped", "delivered", "cancelled"].map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  {updatingOrderIds.includes(order.id) && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-ink-500" role="status">
                      <Loader2 className="size-3 animate-spin" /> Updating order status...
                    </p>
                  )}
                  <ul className="mt-4 space-y-1 border-t border-cream-200 pt-3 text-sm text-ink-700">
                    {order.items.map((item, index) => (
                      <li key={`${order.id}-${index}`} className="flex justify-between gap-3">
                        <span>{item.name} × {item.quantity}</span>
                        <span>£{item.total.toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs leading-relaxed text-ink-500">
                    {[
                      order.shippingAddress.address_1,
                      order.shippingAddress.city,
                      order.shippingAddress.postcode,
                    ].filter(Boolean).join(", ")}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </section>
  );
}