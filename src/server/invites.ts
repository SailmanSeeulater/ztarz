import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull, max, sql } from "drizzle-orm";
import { db } from "@/db";
import { invite, reviewLog, user, verification } from "@/db/schema";

export const INVITE_DAYS = 14;
export const MAX_OPEN_INVITES = 20;
/** How long a reset link you hand a friend stays good. */
export const RESET_HOURS = 24;

const token = (bytes: number) => randomBytes(bytes).toString("base64url");
/** Invite codes are 16 URL-safe characters: 96 random bits, far past guessing. */
export const INVITE_CODE = /^[A-Za-z0-9_-]{16}$/;

export type InviteStatus = "ok" | "used" | "expired" | "unknown";

export async function inviteStatus(code: string, now = new Date()): Promise<{ status: InviteStatus; note?: string }> {
  if (!INVITE_CODE.test(code)) return { status: "unknown" };
  const [row] = await db.select().from(invite).where(eq(invite.code, code));
  if (!row) return { status: "unknown" };
  if (row.usedAt) return { status: "used" };
  if (row.expiresAt <= now) return { status: "expired" };
  return { status: "ok", note: row.note };
}

/** Takes the invite for one sign-up, atomically: two people can't both use the same link. */
export async function claimInvite(code: string, now = new Date()) {
  const rows = await db
    .update(invite)
    .set({ usedAt: now })
    .where(and(eq(invite.code, code), isNull(invite.usedAt), gt(invite.expiresAt, now)))
    .returning({ code: invite.code });
  return rows.length === 1;
}

/** Hands the invite back if the account couldn't be made after all. */
export async function releaseInvite(code: string) {
  await db.update(invite).set({ usedAt: null }).where(and(eq(invite.code, code), isNull(invite.usedBy)));
}

export async function markInviteUsed(code: string, userId: string) {
  await db.update(invite).set({ usedBy: userId }).where(eq(invite.code, code));
}

export class InviteLimitError extends Error {}

export async function createInvite(ownerId: string, note: string, now = new Date()) {
  const open = await db.$count(invite, and(isNull(invite.usedAt), gt(invite.expiresAt, now)));
  if (open >= MAX_OPEN_INVITES) throw new InviteLimitError();
  const [row] = await db
    .insert(invite)
    .values({
      code: token(12),
      createdBy: ownerId,
      note: note.trim().slice(0, 60),
      expiresAt: new Date(now.getTime() + INVITE_DAYS * 86_400_000),
    })
    .returning();
  return row;
}

/** Withdraws an invite nobody has used yet. */
export async function revokeInvite(code: string) {
  await db.delete(invite).where(and(eq(invite.code, code), isNull(invite.usedAt)));
}

export async function listInvites() {
  return db
    .select({
      code: invite.code,
      note: invite.note,
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt,
      usedAt: invite.usedAt,
      usedByName: user.name,
    })
    .from(invite)
    .leftJoin(user, eq(user.id, invite.usedBy))
    .orderBy(desc(invite.createdAt))
    .limit(50);
}

/** Everyone with an account, newest first, with when they last reviewed. */
export async function listMembers() {
  const last = db
    .select({ userId: reviewLog.userId, at: max(reviewLog.reviewedAt).as("at") })
    .from(reviewLog)
    .groupBy(reviewLog.userId)
    .as("last");
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, lastReview: last.at })
    .from(user)
    .leftJoin(last, eq(last.userId, user.id))
    .orderBy(desc(user.createdAt));
}

/**
 * A one-use password reset link for a member who forgot theirs (there's no email to send it).
 * Stored the way Better Auth's own reset flow stores it, so its reset endpoint accepts it.
 */
export async function createResetToken(userId: string, now = new Date()) {
  const t = token(18);
  // Any older link for the same account stops working.
  await db.delete(verification).where(and(sql`${verification.identifier} like 'reset-password:%'`, eq(verification.value, userId)));
  await db.insert(verification).values({
    id: token(16),
    identifier: `reset-password:${t}`,
    value: userId,
    expiresAt: new Date(now.getTime() + RESET_HOURS * 3_600_000),
  });
  return t;
}
