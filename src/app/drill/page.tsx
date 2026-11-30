import { PassSkeleton } from "@/components/skeletons";
import { BACK } from "@/components/page-transition";
import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DrillSession } from "@/components/drill-session";
import { ChevronLeftIcon } from "@/components/icons";
import { moduleParts } from "@/components/pass";
import { MODULES, type ModuleId } from "@/lib/content/schema";
import { getCurrentUser } from "@/lib/session";
import { cardLookup, cardsFor } from "@/server/owner";
import { seededShuffle } from "@/lib/shuffle";
import { TRPCReactProvider } from "@/trpc/client";
import { getCaller } from "@/trpc/server";

export const metadata: Metadata = { title: "Drill" };

const DRILL_SIZE = 10;

export default function DrillPage({ searchParams }: PageProps<"/drill">) {
  return (
    <div>
      <Suspense fallback={<PassSkeleton className="mt-11" />}>
        <Drill searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Drill({ searchParams }: { searchParams: PageProps<"/drill">["searchParams"] }) {
  const { m } = await searchParams;
  const user = await getCurrentUser();
  const [cardsList, getCard] = await Promise.all([cardsFor(user.id), cardLookup(user.id)]);
  const seed = randomInt(2 ** 31);
  const moduleId = typeof m === "string" && m in MODULES ? (m as ModuleId) : null;
  const starred = m === "starred";
  const caller = await getCaller();

  const cards = moduleId
    ? seededShuffle(
        cardsList.filter((c) => c.module === moduleId),
        seed,
      ).slice(0, DRILL_SIZE)
    : starred
      ? seededShuffle(
          (await caller.bookmark.list()).flatMap((id) => getCard(id) ?? []),
          seed,
        ).slice(0, DRILL_SIZE)
      : (await caller.session.missed()).map((x) => x.card);

  const back = moduleId
    ? { href: `/library#m-${moduleId}`, label: moduleParts(moduleId).name }
    : starred
      ? { href: "/library", label: "Library" }
      : { href: "/week", label: "This week" };
  return (
    <>
      <Link href={back.href} transitionTypes={BACK} className="-ml-1.5 inline-flex items-center gap-0.5 text-[0.9375rem] text-tint hover:opacity-80">
        <ChevronLeftIcon className="size-5" />
        {back.label}
      </Link>
      <h1 className="mt-2 text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">
        {moduleId ? "Drill" : starred ? "Starred" : "Missed lately"}
      </h1>
      <p className="mt-1 text-[0.9375rem] text-label-2">
        {moduleId
          ? `${cards.length} cards from ${moduleParts(moduleId).name}, shuffled.`
          : starred
            ? `${cards.length} of your starred cards, shuffled.`
            : "The cards you've missed in the last two weeks, most-missed first."}
      </p>
      <div className="mt-6">
        {cards.length === 0 ? (
          <p className="rounded-2xl bg-group px-4 py-3.5 text-[0.9375rem] text-label-2">
            {moduleId
              ? "No cards here yet."
              : starred
                ? "No starred cards yet. Tap the star on any card to add it here."
                : "Nothing missed in the last two weeks. Pick a module in the library to drill instead."}
          </p>
        ) : (
          <TRPCReactProvider>
            <DrillSession
              key={seed}
              cards={cards}
              seed={seed}
              module={moduleId ?? (starred ? "starred" : null)}
              againHref={moduleId ? `/drill?m=${moduleId}` : starred ? "/drill?m=starred" : "/drill"}
            />
          </TRPCReactProvider>
        )}
      </div>
    </>
  );
}
