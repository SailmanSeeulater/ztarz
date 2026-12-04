import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { cardState, reviewLog } from "@/db/schema";
import { groupProjects, isSolid, pickRehearsal, type CardProgress } from "@/lib/projects";
import { startOfTomorrow } from "@/lib/srs/day";
import { fromStored, getScheduler, previewIntervals } from "@/lib/srs/scheduler";
import { cardsFor } from "./owner";

/** The account's projects and how each card is going. Only the owner has any: `cardsFor` hides private cards. */
async function loadProjects(userId: string) {
  const projects = groupProjects(await cardsFor(userId));
  const ids = projects.flatMap((p) => p.cards.map((c) => c.id));
  if (ids.length === 0) return { projects, states: new Map(), progress: new Map<string, CardProgress>() };

  const [states, ratings] = await Promise.all([
    db
      .select({ cardId: cardState.cardId, due: cardState.due, lastReview: cardState.lastReview, memory: cardState.memory })
      .from(cardState)
      .where(and(eq(cardState.userId, userId), inArray(cardState.cardId, ids))),
    db
      .selectDistinctOn([reviewLog.cardId], { cardId: reviewLog.cardId, rating: reviewLog.rating })
      .from(reviewLog)
      .where(and(eq(reviewLog.userId, userId), inArray(reviewLog.cardId, ids)))
      .orderBy(reviewLog.cardId, desc(reviewLog.reviewedAt)),
  ]);
  const latest = new Map(ratings.map((r) => [r.cardId, r.rating]));
  return {
    projects,
    states: new Map(states.map((s) => [s.cardId, s])),
    progress: new Map<string, CardProgress>(states.map((s) => [s.cardId, { due: s.due, rating: latest.get(s.cardId) }])),
  };
}

/** Every project, shakiest first. */
export async function listProjects(userId: string, now = new Date()) {
  const { projects, progress } = await loadProjects(userId);
  const dueBy = startOfTomorrow(now);
  return projects
    .map((p) => ({
      ...p,
      solid: p.cards.filter((c) => isSolid(progress.get(c.id))).length,
      due: p.cards.filter((c) => (progress.get(c.id)?.due ?? dueBy) < dueBy).length,
      shakyClaims: p.claims.filter((c) => !c.holds).length,
    }))
    .sort((a, b) => a.solid / a.cards.length - b.solid / b.cards.length || b.shakyClaims - a.shakyClaims || a.name.localeCompare(b.name));
}

/** A mock interview on one project, or on all of them when `slug` is null. */
export async function getRehearsal(userId: string, slug: string | null, now = new Date()) {
  const { projects, states, progress } = await loadProjects(userId);
  const chosen = projects.filter((p) => slug === null || p.slug === slug);
  const seed = randomInt(2 ** 31);
  const scheduler = await getScheduler();
  const items = pickRehearsal(
    chosen.flatMap((p) => p.cards),
    progress,
    seed,
    now,
  ).map((card) => {
    const row = states.get(card.id);
    const prev = row ? fromStored(row) : null;
    return {
      card,
      slot: "out-loud" as const,
      project: chosen.find((p) => p.cards.includes(card))!.name,
      preview: previewIntervals(scheduler, { cardId: card.id, prev, now }),
    };
  });
  return { items, seed, name: slug === null ? null : (chosen[0]?.name ?? null) };
}
