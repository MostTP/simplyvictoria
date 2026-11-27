#!/usr/bin/env node

import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const { loadEnvConfig } = nextEnv;

const categoryAliases = new Map([
  ["saego gele headpieces", "Saego gele"],
  ["aso oke bows", "Aso oke"],
  ["aso oke headpieces", "Aso oke"],
  ["turbans", "Turban"],
  ["custom headpieces", "Custom headpieces"],
  ["alice bands", "Knotted hairband"],
]);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }
  }

  if (quoted) throw new Error("The CSV contains an unterminated quoted field.");
  if (field || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function splitList(value) {
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

function parseProducts(csvText) {
  const [headers, ...records] = parseCsv(csvText.replace(/^\uFEFF/, ""));
  if (!headers) throw new Error("The CSV file is empty.");

  const requiredHeaders = [
    "Type",
    "SKU",
    "Name",
    "Published",
    "Visibility in catalog",
    "Short description",
    "Description",
    "Sale price",
    "Regular price",
    "Categories",
    "Tags",
    "Images",
  ];
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length) {
    throw new Error(`The CSV is missing required columns: ${missingHeaders.join(", ")}.`);
  }

  return records.map((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(`CSV row ${index + 2} has ${values.length} fields; expected ${headers.length}.`);
    }

    const row = Object.fromEntries(headers.map((header, column) => [header, values[column]]));
    if (row.Type !== "simple") {
      throw new Error(`CSV row ${index + 2} is not a simple product.`);
    }

    const name = row.Name.trim();
    const sku = row.SKU.trim();
    const price = Number(row["Sale price"] || row["Regular price"]);
    if (!name || !sku || !Number.isFinite(price) || price < 0) {
      throw new Error(`CSV row ${index + 2} needs a name, SKU, and non-negative price.`);
    }

    const sourceCategories = splitList(row.Categories);
    const categories = [...new Set(sourceCategories.flatMap((sourceCategory) => {
      const canonical = categoryAliases.get(sourceCategory.toLowerCase());
      return canonical && canonical !== sourceCategory
        ? [canonical, sourceCategory]
        : [sourceCategory];
    }))];

    return {
      name,
      sku,
      price,
      description: row.Description.trim() || row["Short description"].trim(),
      shortDescription: row["Short description"].trim(),
      status:
        row.Published.trim() === "1" &&
        row["Visibility in catalog"].trim().toLowerCase() !== "hidden"
          ? "published"
          : "draft",
      categories,
      tags: splitList(row.Tags),
      imageUrls: splitList(row.Images),
    };
  });
}

async function ensureTerms(supabase, table, names) {
  const { data, error } = await supabase.from(table).select("id, name, slug");
  if (error) throw new Error(`Unable to read ${table}: ${error.message}`);

  const byName = new Map((data || []).map((term) => [term.name, term]));
  const usedSlugs = new Set((data || []).map((term) => term.slug));

  for (const name of names) {
    if (byName.has(name)) continue;

    const baseSlug = slugify(name) || table;
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const { data: term, error: insertError } = await supabase
      .from(table)
      .insert({ name, slug })
      .select("id, name, slug")
      .single();
    if (insertError) throw new Error(`Unable to add ${table} term "${name}": ${insertError.message}`);

    byName.set(term.name, term);
    usedSlugs.add(term.slug);
  }

  return byName;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const csvPath = args.find((argument) => argument !== "--dry-run");
  if (!csvPath) {
    throw new Error("Usage: node scripts/seed-catalog.mjs <woocommerce-export.csv> [--dry-run]");
  }

  const csvText = await readFile(resolve(csvPath), "utf8");
  const products = parseProducts(csvText);
  const skus = products.map((product) => product.sku);
  if (new Set(skus).size !== skus.length) {
    throw new Error("The CSV contains duplicate SKUs; resolve them before importing.");
  }

  const categories = [...new Set(products.flatMap((product) => product.categories))];
  const tags = [...new Set(products.flatMap((product) => product.tags))];
  const imageCount = new Set(products.flatMap((product) => product.imageUrls)).size;
  console.log(
    `Validated ${products.length} products (${products.filter((product) => product.status === "published").length} published), ${categories.length} categories, ${tags.length} tags.`
  );
  console.log(`Skipping ${imageCount} unique CSV image URLs as requested.`);
  if (dryRun) return;

  loadEnvConfig(process.cwd());
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before importing.");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const categoryTerms = await ensureTerms(supabase, "categories", categories);
  const tagTerms = await ensureTerms(supabase, "tags", tags);
  const { data: existingProducts, error: productReadError } = await supabase
    .from("products")
    .select("id, sku")
    .in("sku", skus);
  if (productReadError) {
    throw new Error(`Unable to check existing product SKUs: ${productReadError.message}`);
  }

  const productIds = (existingProducts || []).map((product) => product.id);
  const mediaIdsByProduct = new Map();
  if (productIds.length) {
    const { data: productMedia, error: mediaReadError } = await supabase
      .from("product_media")
      .select("product_id, media_id, sort_order")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });
    if (mediaReadError) {
      throw new Error(`Unable to preserve existing product images: ${mediaReadError.message}`);
    }
    for (const relation of productMedia || []) {
      const mediaIds = mediaIdsByProduct.get(relation.product_id) || [];
      mediaIds.push(relation.media_id);
      mediaIdsByProduct.set(relation.product_id, mediaIds);
    }
  }

  const existingIdBySku = new Map(
    (existingProducts || []).map((product) => [product.sku, product.id])
  );

  for (const product of products) {
    const productId = existingIdBySku.get(product.sku) ?? null;
    const categoryIds = product.categories.map((name) => {
      const term = categoryTerms.get(name);
      if (!term) throw new Error(`Missing category "${name}".`);
      return term.id;
    });
    const tagIds = product.tags.map((name) => {
      const term = tagTerms.get(name);
      if (!term) throw new Error(`Missing tag "${name}".`);
      return term.id;
    });

    const { error } = await supabase.rpc("save_store_product", {
      p_id: productId,
      p_name: product.name,
      p_sku: product.sku,
      p_price: product.price,
      p_description: product.description,
      p_short_description: product.shortDescription,
      p_status: product.status,
      p_category_ids: categoryIds,
      p_tag_ids: tagIds,
      p_media_ids: productId ? mediaIdsByProduct.get(productId) || [] : [],
    });
    if (error) {
      throw new Error(`Unable to import SKU ${product.sku}: ${error.message}`);
    }

    console.log(`${productId ? "Updated" : "Imported"} ${product.name} (${product.sku}).`);
  }

  console.log(`Catalog import complete: ${products.length} products processed.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
