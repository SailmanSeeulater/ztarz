import { buildSearchIndex, termHints } from "@/lib/search-index";

// Public content only, the same for everyone: built once at build time and served as a file.
export function GET() {
  return Response.json({ items: buildSearchIndex(), terms: termHints() });
}
