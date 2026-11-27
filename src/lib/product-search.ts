export function normalizeProductSearchQuery(query: string) {
  return query
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[%_\\]/g, "")
    .slice(0, 80);
}
