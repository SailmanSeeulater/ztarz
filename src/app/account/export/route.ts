import { asc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { activity, bookmark, cardState, examAttempt, labAttempt, note, reviewLog, userPref } from "@/db/schema";
import { auth } from "@/lib/auth";

/** Everything ztarz keeps about you, as one JSON file. Yours only: it needs your session. */
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Sign in first", { status: 401 });
  const id = session.user.id;

  const [prefs, cards, reviews, notes, exams, labs, stars, log] = await Promise.all([
    db.select().from(userPref).where(eq(userPref.userId, id)),
    db.select().from(cardState).where(eq(cardState.userId, id)).orderBy(asc(cardState.cardId)),
    db
      .select({
        cardId: reviewLog.cardId,
        rating: reviewLog.rating,
        correct: reviewLog.correct,
        confidence: reviewLog.confidence,
        durationMs: reviewLog.durationMs,
        reviewedAt: reviewLog.reviewedAt,
      })
      .from(reviewLog)
      .where(eq(reviewLog.userId, id))
      .orderBy(asc(reviewLog.reviewedAt)),
    db.select().from(note).where(eq(note.userId, id)).orderBy(asc(note.createdAt)),
    db.select().from(examAttempt).where(eq(examAttempt.userId, id)).orderBy(asc(examAttempt.createdAt)),
    db.select().from(labAttempt).where(eq(labAttempt.userId, id)).orderBy(asc(labAttempt.createdAt)),
    db.select({ cardId: bookmark.cardId, createdAt: bookmark.createdAt }).from(bookmark).where(eq(bookmark.userId, id)),
    db.select().from(activity).where(eq(activity.userId, id)).orderBy(asc(activity.at)),
  ]);
  // Your own id adds nothing to your own file.
  const strip = <T extends { userId: string }>(rows: T[]) =>
    rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "userId")));

  const body = {
    exportedAt: new Date().toISOString(),
    account: { name: session.user.name, email: session.user.email, createdAt: session.user.createdAt },
    preferences: strip(prefs)[0] ?? null,
    cards: strip(cards),
    reviews,
    notes: strip(notes),
    exams: strip(exams),
    labs: strip(labs),
    starred: stars,
    activity: strip(log),
  };
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ztarz-${day}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
