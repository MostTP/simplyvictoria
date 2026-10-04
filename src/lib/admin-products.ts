export function productPayload(body: Record<string, unknown>) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "string" || typeof body.price === "number"
    ? String(body.price).trim()
    : "";
  if (!name || !price || !Number.isFinite(Number(price)) || Number(price) < 0) {
    throw new Error("Product name and a valid non-negative price are required.");
  }

  const ids = (value: unknown) => Array.isArray(value)
    ? value.map(Number).filter((id) => Number.isInteger(id) && id > 0)
    : [];

  return {
    name,
    regular_price: price,
    sku: typeof body.sku === "string" ? body.sku.trim() : "",
    description: typeof body.description === "string" ? body.description : "",
    short_description: typeof body.shortDescription === "string" ? body.shortDescription : "",
    status: body.status === "publish" ? "publish" : "draft",
    categories: ids(body.categoryIds).map((id) => ({ id })),
    tags: ids(body.tagIds).map((id) => ({ id })),
    images: ids(body.imageIds).map((id) => ({ id })),
  };
}