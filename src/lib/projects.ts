import type { Card } from "./content/schema";
import { seededShuffle } from "./shuffle";
import type { RatingName } from "./srs/scheduler";

// Your own past projects, as cards tagged `project:<slug>` in content/private/projects/<slug>/.

const TAG = "project:";

/** The project a card is about, or undefined for every ordinary card. */
export const projectOf = (card: Pick<Card, "tags">) => card.tags.find((t) => t.startsWith(TAG))?.slice(TAG.length);

export type Claim = { claim: string; verdict: string; proof: string; say: string; holds: boolean };
export type Project = { slug: string; name: string; cards: Card[]; claims: Claim[] };

/** Cards grouped by project. A project is named by its first card's title, up to the colon. */
export function groupProjects(cards: readonly Card[]): Project[] {
  const groups = new Map<string, Card[]>();
  for (const c of cards) {
    const slug = projectOf(c);
    if (slug) groups.set(slug, [...(groups.get(slug) ?? []), c]);
  }
  return [...groups].map(([slug, group]) => {
    const sorted = group.toSorted((a, b) => a.id.localeCompare(b.id));
    return { slug, name: sorted[0].title.split(":")[0], cards: sorted, claims: sorted.flatMap(readClaims) };
  });
}

/** The card that lists resume claims: the one with a "Verdict" column. */
export const isClaimsCard = (card: Card) => card.sections.some((s) => /<th[^>]*>Verdict<\/th>/.test(s.html));

/** The rows of a claims card's table (Resume says, Verdict, Proof, Say it like this), as HTML. */
function readClaims(card: Card): Claim[] {
  if (!isClaimsCard(card)) return [];
  return card.sections
    .flatMap((s) => [...s.html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)])
    .map((row) => [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => cell[1]))
    .filter((cells) => cells.length === 4)
    .map(([claim, v, proof, say]) => {
      const verdict = v.replace(/<[^>]+>/g, "").trim();
      return { claim, verdict, proof, say, holds: verdict.startsWith("Holds") };
    });
}

/** How the owner last did on a card. A card that isn't in the map hasn't been rehearsed. */
export type CardProgress = { due: Date; rating?: RatingName };

export const isSolid = (p: CardProgress | undefined) => p?.rating === "good" || p?.rating === "easy";

/** What needs practice most comes first: shaky answers, then unseen ones and ones that are due. */
const need = (p: CardProgress | undefined, now: Date) => (p && !isSolid(p) ? 0 : !p || p.due <= now ? 1 : 2);

const isPitch = (c: Card) => /\/01-pitch$/.test(c.id);
const isWeakSpot = (c: Card) => /-weak/.test(c.id);

/**
 * A mock interview: the pitch, up to four hard questions, then the weakest spot. With several
 * projects in `cards`, each question comes from a different one.
 */
export function pickRehearsal(
  cards: readonly Card[],
  progress: ReadonlyMap<string, CardProgress>,
  seed: number,
  now: Date,
): Card[] {
  const questions = seededShuffle(
    cards.filter((c) => c.type === "out-loud" && projectOf(c)),
    seed,
  ).sort((a, b) => need(progress.get(a.id), now) - need(progress.get(b.id), now));
  const mixed = new Set(questions.map(projectOf)).size > 1;

  const used = new Set<string | undefined>();
  const take = (n: number, matches: (c: Card) => boolean) => {
    const picked: Card[] = [];
    for (const c of questions) {
      if (picked.length === n) break;
      if (!matches(c) || (mixed && used.has(projectOf(c)))) continue;
      used.add(projectOf(c));
      picked.push(c);
    }
    return picked;
  };
  const pitch = take(1, isPitch);
  const weakSpot = take(1, isWeakSpot);
  const hard = take(4, (c) => !isPitch(c) && !isWeakSpot(c));
  return [...pitch, ...hard, ...weakSpot];
}
