/** A module's rank, from the share of its cards that are mature (scheduled 21+ days out). */
export type Rank = { id: "bronze" | "silver" | "gold" | "star"; label: string; icon: string; at: number };

export const RANKS: readonly Rank[] = [
  { id: "bronze", label: "Bronze", icon: "◆", at: 0.1 },
  { id: "silver", label: "Silver", icon: "◆◆", at: 0.35 },
  { id: "gold", label: "Gold", icon: "◆◆◆", at: 0.65 },
  { id: "star", label: "North star", icon: "★", at: 0.9 },
];

/** Null until a tenth of the module is mature; a module with no cards has no rank. */
export function rankFor({ total, mature }: { total: number; mature: number }): Rank | null {
  if (total === 0) return null;
  const share = mature / total;
  return RANKS.toReversed().find((r) => share >= r.at) ?? null;
}

/** The next rank and how many more mature cards it takes, or null at the top. */
export function nextRank({ total, mature }: { total: number; mature: number }) {
  if (total === 0) return null;
  const next = RANKS.find((r) => mature / total < r.at);
  return next ? { rank: next, cards: Math.ceil(next.at * total) - mature } : null;
}
