import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const baseUrl = (
  process.env.WP_URL ||
  process.env.NEXT_PUBLIC_WP_URL ||
  process.env.EXT_PUBLIC_WP_URL ||
  process.env.NEXT_PUBLIC_WP_GRAPHQL_URL?.replace(/\/graphql\/?$/, "") ||
  ""
).replace(/\/$/, "");
const username = process.env.WP_ADMIN_USER;
const appPassword = process.env.WP_ADMIN_APP_PASSWORD;
const consumerKey = process.env.WC_CONSUMER_KEY;
const consumerSecret = process.env.WC_CONSUMER_SECRET;

const categoryNames = [
  "Aso oke",
  "Knotted hairband",
  "Turban",
  "Saego gele",
  "Custom headpieces",
];
const tagNames = ["ASAKE", "ABEKE", "AJOKE", "AGBEKE", "ALAKE", "ABEFE", "AYANFE"];

if (!baseUrl || !(consumerKey && consumerSecret) && !(username && appPassword)) {
  console.error(
    "Set a WordPress URL and either WC_CONSUMER_KEY/WC_CONSUMER_SECRET or WP_ADMIN_USER/WP_ADMIN_APP_PASSWORD in .env.local."
  );
  process.exit(1);
}

const authValue = consumerKey && consumerSecret
  ? `${consumerKey}:${consumerSecret}`
  : `${username}:${appPassword}`;
const authorization = `Basic ${Buffer.from(authValue).toString("base64")}`;
const apiUrl = `${baseUrl}/wp-json/wc/v3`;

async function wooRequest(path, options = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.message || `WooCommerce request failed (${response.status})`);
  }

  return { body, totalPages: Number(response.headers.get("x-wp-totalpages") || 1) };
}

async function getAll(path) {
  const results = [];
  let page = 1;
  let totalPages = 1;

  do {
    const separator = path.includes("?") ? "&" : "?";
    const response = await wooRequest(
      `${path}${separator}per_page=100&page=${page}`
    );
    results.push(...response.body);
    totalPages = response.totalPages;
    page += 1;
  } while (page <= totalPages);

  return results;
}

async function ensureTerms(resource, names) {
  const terms = await getAll(`/products/${resource}`);
  const byName = new Map(terms.map((term) => [term.name.toLowerCase(), term]));

  for (const name of names) {
    if (byName.has(name.toLowerCase())) continue;
    const { body: created } = await wooRequest(`/products/${resource}`, {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    byName.set(created.name.toLowerCase(), created);
    const termType = resource === "categories" ? "category" : "tag";
    console.log(`Created ${termType}: ${created.name}`);
  }

  return names.map((name) => byName.get(name.toLowerCase()));
}

async function main() {
  const categories = await ensureTerms("categories", categoryNames);
  const tags = await ensureTerms("tags", tagNames);
  const products = await getAll("/products?status=any");
  const tagIds = new Set(tags.map((tag) => tag.id));
  let updated = 0;

  for (const [index, product] of products.entries()) {
    const existingTags = product.tags || [];
    if (existingTags.some((tag) => tagIds.has(tag.id))) continue;

    const tag = tags[index % tags.length];
    await wooRequest(`/products/${product.id}`, {
      method: "PUT",
      body: JSON.stringify({ tags: [...existingTags, { id: tag.id }] }),
    });
    updated += 1;
  }

  console.log(
    `Seed complete: ${categories.length} categories, ${tags.length} tags, ${updated} products tagged (${products.length} products checked).`
  );
}

main().catch((error) => {
  console.error(`WooCommerce seed failed: ${error.message}`);
  process.exitCode = 1;
});