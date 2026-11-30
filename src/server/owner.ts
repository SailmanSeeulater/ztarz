import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { allCards, getCard, isPrivate, publicCards } from "@/lib/content";

// Roles only change through a migration or a script, so a short-lived copy is plenty.
const TTL_MS = 60_000;
let owners: { ids: Promise<Set<string>>; at: number } | null = null;

async function ownerIds() {
  if (!owners || Date.now() - owners.at > TTL_MS) {
    const ids = db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.role, "owner"))
      .then((rows) => new Set(rows.map((r) => r.id)));
    owners = { ids, at: Date.now() };
    ids.catch(() => (owners = null));
  }
  return owners.ids;
}

/** Whether this account is the owner's: private cards and invites are theirs alone. */
export async function isOwner(userId: string) {
  return (await ownerIds()).has(userId);
}

/** Test hook and for after changing a role in the same process. */
export function forgetOwners() {
  owners = null;
}

/** The cards this account may study: everything for the owner, public cards for everyone else. */
export async function cardsFor(userId: string) {
  return (await isOwner(userId)) ? allCards() : publicCards();
}

/** A card lookup that hides private cards from anyone but the owner. */
export async function cardLookup(userId: string) {
  const owner = await isOwner(userId);
  return (id: string) => (owner || !isPrivate(id) ? getCard(id) : undefined);
}
