import { moduleParts } from "@/components/pass";
import { allGlossary, allSolutions, publicCards } from "./content";
import { GLOSSARY_CATEGORIES } from "./content/schema";
import type { SearchItem } from "./search";

/** Everything public worth finding: glossary terms, cards and solutions. */
export function buildSearchIndex(): SearchItem[] {
  return [
    ...allGlossary().map((t) => ({
      kind: "term" as const,
      href: `/library/glossary#t-${t.id}`,
      title: t.term,
      context: t.aka ?? GLOSSARY_CATEGORIES[t.category],
      extra: GLOSSARY_CATEGORIES[t.category],
    })),
    ...publicCards().map((c) => ({
      kind: "card" as const,
      href: `/cards/${c.id}`,
      title: c.title,
      context: moduleParts(c.module).name,
      extra: [...c.tags, ...c.stack.map((l) => l.title)].join(" "),
    })),
    ...allSolutions().map((sol) => ({
      kind: "solution" as const,
      href: `/library/solutions/${sol.id}`,
      title: `${sol.number}. ${sol.title}`,
      context: sol.patterns.join(" · "),
      extra: `leetcode ${sol.difficulty} ${sol.structures.join(" ")}`,
    })),
  ];
}

/** A glossary term as the hover cards need it: plain text, no HTML. */
export type TermHint = { id: string; term: string; aka?: string; short: string };

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

export function termHints(): TermHint[] {
  return allGlossary().map((t) => ({ id: t.id, term: t.term, aka: t.aka, short: text(t.shortHtml) }));
}
