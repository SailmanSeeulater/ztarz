import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bookmark } from "@/db/schema";
import { cardLookup } from "../owner";
import { protectedProcedure, router } from "../trpc";

export const MAX_BOOKMARKS = 500;

export const bookmarkRouter = router({
  /** The ids of your starred cards, newest first. */
  list: protectedProcedure.query(async ({ ctx }) => {
    const rows = await db
      .select({ cardId: bookmark.cardId })
      .from(bookmark)
      .where(eq(bookmark.userId, ctx.userId))
      .orderBy(desc(bookmark.createdAt));
    return rows.map((r) => r.cardId);
  }),

  set: protectedProcedure
    .input(z.object({ cardId: z.string().min(1).max(200), starred: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      if (!(await cardLookup(ctx.userId))(input.cardId)) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown card" });
      if (input.starred) {
        const existing = await db.$count(bookmark, eq(bookmark.userId, ctx.userId));
        if (existing >= MAX_BOOKMARKS) throw new TRPCError({ code: "BAD_REQUEST", message: "Too many starred cards" });
        await db.insert(bookmark).values({ userId: ctx.userId, cardId: input.cardId }).onConflictDoNothing();
      } else {
        await db.delete(bookmark).where(and(eq(bookmark.userId, ctx.userId), eq(bookmark.cardId, input.cardId)));
      }
      return { starred: input.starred };
    }),
});
