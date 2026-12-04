"use client";

import { StarButton } from "./star-button";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { haptic } from "@/lib/haptics";
import { playDeal } from "@/lib/sound";
import type { RatingName } from "@/lib/srs/scheduler";
import type { Slot } from "@/lib/srs/today";
import type { TodaySession as Session } from "@/server/srs";
import { useTRPC } from "@/trpc/client";
import { CardView } from "./card-view";
import { Confetti, CountUp, Ring } from "./motion";
import { Field, CardPass } from "./pass";
import { FlameIcon } from "./streak-badge";
import { Swipe, type SwipeAction } from "./swipe";
import { TYPE_LABEL } from "./type-label";
import { UpcomingStack } from "./upcoming-stack";
import { ZenToggle } from "./zen";

/** `project` is set in a rehearsal: which of your projects the question is about. */
type Item = Session["items"][number] & { again?: boolean; project?: string };
/** A mock interview on your own projects (/admin): the same session, with a timer and its own way out. */
type Rehearsal = { again: string; back: { href: string; label: string } };
type Stats = { answered: number; graded: number; correct: number; missed: number; results: ("kept" | "missed")[] };

/** Enter and exit animations for passes, keyed by transition type; only a "deal" moves them. */
const DEAL_IN = { deal: "pass-deal-in", default: "none" };
const DEAL_OUT = { deal: "pass-deal-out", default: "none" };

const SLOT_LABEL: Record<Slot, string> = {
  review: "Review",
  new: "New",
  drill: "Drill",
  "out-loud": "Out loud",
};

const RATING_LABEL: Record<RatingName, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

export function TodaySession({ items, seed, rehearsal }: { items: Item[]; seed: number; rehearsal?: Rehearsal }) {
  const trpc = useTRPC();
  const record = useMutation(trpc.review.record.mutationOptions());

  const [queue, setQueue] = useState<Item[]>(items);
  const [pos, setPos] = useState(0);
  const [turn, setTurn] = useState(0); // remounts the pass, including when a card comes back
  // Set when the card is answered; the same reviewId is reused if saving has to be retried.
  const [answer, setAnswer] = useState<{ correct: boolean | null; reviewId: string } | null>(null);
  const [stats, setStats] = useState<Stats>({ answered: 0, graded: 0, correct: 0, missed: 0, results: [] });
  const shownAt = useRef(0);
  // How sure you said you were before answering this card, if you said.
  const [confidence, setConfidence] = useState<number | undefined>(undefined);

  const item = queue[pos];
  useEffect(() => {
    shownAt.current = Date.now();
  }, [turn]);

  // A wrong auto-graded answer is always "again"; a right one can't be.
  const ratings = useMemo<RatingName[]>(() => {
    if (answer === null) return [];
    if (answer.correct === false) return ["again"];
    if (answer.correct) return ["hard", "good", "easy"];
    return ["again", "hard", "good", "easy"];
  }, [answer]);

  const rate = useCallback(
    (rating: RatingName) => {
      if (!item || !answer || record.isPending) return;
      record.mutate(
        {
          reviewId: answer.reviewId,
          cardId: item.card.id,
          rating,
          correct: answer.correct ?? undefined,
          confidence,
          durationMs: Math.min(Date.now() - shownAt.current, 3_600_000),
        },
        {
          onSuccess: (res) => {
            // "deal": the answered pass lifts away and the next one rises from the stack.
            playDeal();
            haptic(pos + 1 === queue.length && !res.requeue ? "done" : "tap");
            startTransition(() => {
              addTransitionType("deal");
              setStats((s) => ({
                answered: s.answered + 1,
                graded: s.graded + (answer.correct === null ? 0 : 1),
                correct: s.correct + (answer.correct ? 1 : 0),
                missed: s.missed + (rating === "again" ? 1 : 0),
                results: [...s.results, rating === "again" ? "missed" : "kept"],
              }));
              if (res.requeue) setQueue((q) => [...q, { ...item, preview: res.preview, again: true }]);
              setPos((p) => p + 1);
              setAnswer(null);
              setConfidence(undefined);
              setTurn((t) => t + 1);
            });
            record.reset();
          },
        },
      );
    },
    [item, answer, record, pos, queue.length, confidence],
  );

  // On a phone, the answered card can be thrown: left for Again, right for Good.
  const swipe = useMemo<{ left?: SwipeAction; right?: SwipeAction }>(() => {
    if (ratings.length === 0) return {};
    if (ratings.length === 1) {
      const go: SwipeAction = { label: "Continue", run: () => rate("again") };
      return { left: go, right: go };
    }
    return {
      left: ratings.includes("again") ? { label: "Again", tone: "bad", run: () => rate("again") } : undefined,
      right: { label: "Good", tone: "good", run: () => rate("good") },
    };
  }, [ratings, rate]);

  // 1–4 picks the rating buttons left to right (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const r = ratings[Number(e.key) - 1];
      if (r) rate(r);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ratings, rate]);

  if (queue.length === 0) {
    return (
      <EndPass title="All caught up" moon>
        Nothing is due and there are no new cards left today. Want more?{" "}
        <Link href="/drill" className="underline underline-offset-2">
          Drill what you&apos;ve missed lately
        </Link>
        , pick a module to drill in the{" "}
        <Link href="/library" className="underline underline-offset-2">
          library
        </Link>
        , or raise your daily new cards in{" "}
        <Link href="/focus" className="underline underline-offset-2">
          Focus
        </Link>
        .
      </EndPass>
    );
  }

  if (!item) return <SessionSummary stats={stats} rehearsal={rehearsal} />;

  const upcoming = queue.slice(pos + 1);

  return (
    <div>
      <div className="relative">
        {/* A failed save changes the key too, so a card swiped away comes back to be tried again. */}
        <Swipe resetKey={`${turn}-${record.isError}`} left={swipe.left} right={swipe.right}>
        <ViewTransition key={turn} enter={DEAL_IN} exit={DEAL_OUT} default="none">
          <CardPass
            className={turn === 0 ? "pass-enter" : ""}
            module={item.card.module}
            title={item.card.title}
            stack={item.card.stack}
            topRight={
              <div className="flex items-start gap-2">
                <StarButton cardId={item.card.id} className="-mt-0.5" />
                <dl>
                  <Field label="Card" align="end">
                    <span>
                      {pos + 1} / {queue.length}
                    </span>
                  </Field>
                </dl>
              </div>
            }
            fields={
              <>
                <Field label={item.project ? "Project" : "Slot"}>
                  {item.project ?? SLOT_LABEL[item.slot]}
                  {item.again && " · again"}
                </Field>
                {rehearsal ? (
                  <Field label="Speaking">
                    <SpeakingTimer key={turn} running={answer === null} />
                  </Field>
                ) : (
                  <Field label="Type">{TYPE_LABEL[item.card.type]}</Field>
                )}
              </>
            }
          >
            <CardView
              card={item.card}
              seed={seed + turn}
              confidence={confidence}
              onConfidence={setConfidence}
              onAnswered={(correct) => setAnswer({ correct, reviewId: crypto.randomUUID() })}
            />
          </CardPass>
        </ViewTransition>
        </Swipe>

        <UpcomingStack modules={upcoming.map((u) => u.card.module)} />
        <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-label-2">
          {upcoming.length === 0 ? (rehearsal ? "Last question" : "Last card today") : `${upcoming.length} more after this one`}
          <span aria-hidden>·</span>
          <ZenToggle />
        </p>
      </div>

      {answer && (
        <div className="sticky bottom-[var(--tabbar-h)] z-20 -mx-4 mt-6 border-t border-sep/70 bg-bg/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
          {record.isError && (
            <p role="alert" className="mb-2 text-sm text-bad">
              Couldn&apos;t save that answer. Try again.
            </p>
          )}
          <div
            className={`grid gap-2 ${ratings.length === 1 ? "grid-cols-1" : ratings.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}
          >
            {ratings.map((r, i) => (
              <button
                key={r}
                type="button"
                disabled={record.isPending}
                onClick={() => rate(r)}
                className={`rounded-xl px-2 py-2.5 text-[0.9375rem] transition-[opacity,transform] duration-150 active:scale-[0.97] disabled:opacity-60 ${
                  r === "good" ? "bg-tint text-tint-ink" : "bg-group text-label hover:bg-group-2"
                }`}
              >
                <span className={`font-semibold ${r === "again" && ratings.length > 1 ? "text-bad" : ""}`}>
                  {ratings.length === 1 ? "Continue" : RATING_LABEL[r]}
                </span>
                <span className={`block text-xs tabular-nums ${r === "good" ? "opacity-80" : "text-label-2"}`}>
                  {item.preview[r]} · {i + 1}
                </span>
              </button>
            ))}
          </div>
          {ratings.length > 1 && (
            <p className="mt-2 hidden text-center text-xs text-label-2 pointer-coarse:block">
              Or swipe the card: left for {ratings.includes("again") ? "Again" : "nothing"}, right for Good
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Counts up while you answer out loud, and stops when you turn the card over. */
function SpeakingTimer({ running }: { running: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return (
    <span role="timer" aria-label="Time speaking" className="tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

const MILESTONES = [7, 30, 100, 365];
const MILESTONE_KEY = "ztarz-streak-milestone";
const MILESTONE_LINE: Record<number, string> = {
  7: "A full week. That's a habit taking hold.",
  30: "Thirty days. This is just what you do now.",
  100: "One hundred days. Very few people get here.",
  365: "A whole year, every single day.",
};

/** The closing screen: how the session went, drawn in, and the streak it just fed. */
function SessionSummary({ stats, rehearsal }: { stats: Stats; rehearsal?: Rehearsal }) {
  const trpc = useTRPC();
  const { data: streak } = useQuery(trpc.session.streak.queryOptions());
  const { data: analytics } = useQuery(trpc.session.analytics.queryOptions());
  // Today beat every earlier day (and there was an earlier day to beat).
  const record =
    analytics && analytics.records.bestBeforeToday > 0 && analytics.records.today > analytics.records.bestBeforeToday
      ? analytics.records.today
      : null;
  const pct = stats.graded ? Math.round((stats.correct / stats.graded) * 100) : null;
  const kept = stats.answered - stats.missed;

  // A milestone is celebrated once: the first time a session ends on that day count.
  const milestone = useMemo(() => {
    if (!streak || !MILESTONES.includes(streak.current)) return null;
    try {
      if (Number(localStorage.getItem(MILESTONE_KEY)) >= streak.current) return null;
    } catch {
      // No storage: celebrate anyway.
    }
    return streak.current;
  }, [streak]);
  useEffect(() => {
    if (!milestone) return;
    haptic("done");
    try {
      localStorage.setItem(MILESTONE_KEY, String(milestone));
    } catch {
      // It'll celebrate again next time; no harm.
    }
  }, [milestone]);

  return (
    <ViewTransition enter={DEAL_IN} default="none">
      <section className="pass pass-enter px-5 pt-5 pb-6">
        {milestone && <Confetti />}
        <h2 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">{rehearsal ? "Rehearsal complete" : "Session complete"}</h2>
        <div className="mt-5 flex items-center gap-6">
          <Ring
            value={pct !== null ? pct / 100 : stats.answered ? kept / stats.answered : 0}
            label={pct !== null ? `${pct}% of auto-graded answers right` : `${kept} of ${stats.answered} kept`}
            size={104}
          >
            <span>
              <span className="block text-[1.5rem] leading-none font-semibold">
                {pct !== null ? <CountUp value={pct} suffix="%" duration={1100} /> : <CountUp value={kept} duration={1100} />}
              </span>
              <span className="field-label mt-1 block">{pct !== null ? "right" : "kept"}</span>
            </span>
          </Ring>
          <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3">
            <Field label="Answers">
              <CountUp value={stats.answered} />
            </Field>
            {pct !== null && (
              <Field label="Right">
                <span className="sr-only">{pct}%</span>
                <span aria-hidden>
                  {stats.correct} of {stats.graded}
                </span>
              </Field>
            )}
            <Field label="Back soon">
              <CountUp value={stats.missed} />
            </Field>
          </dl>
        </div>

        {streak && streak.current > 0 && (
          <p
            className="fx-pop mt-5 flex w-fit items-center gap-2 rounded-full bg-[var(--well)] py-1.5 pr-4 pl-3 font-semibold"
            style={{ "--i": 6 } as React.CSSProperties}
          >
            <FlameIcon className="flame-lit size-5 text-[#ff8a1f]" />
            <span className="tabular-nums">{streak.current}-day streak</span>
            {streak.current >= streak.longest && streak.current > 1 && (
              <span className="font-normal text-[var(--ink-2)]">· your best</span>
            )}
          </p>
        )}
        {milestone && <p className="fx-rise mt-3 text-[1.0625rem] font-semibold">{MILESTONE_LINE[milestone]}</p>}
        {record && (
          <p className="fx-pop mt-3 flex w-fit items-center gap-2 rounded-full bg-[var(--well)] py-1.5 pr-4 pl-3 font-semibold" style={{ "--i": 8 } as React.CSSProperties}>
            <span aria-hidden>🏆</span> New record: {record} reviews in a day
          </p>
        )}

        {rehearsal ? (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--well-strong)] pt-4">
            {/* A plain link: the server picks fresh questions. */}
            <a href={rehearsal.again} className="rounded-xl bg-[var(--ink)] px-4 py-2.5 text-[0.9375rem] font-semibold text-[var(--pass)]">
              Rehearse again
            </a>
            <Link href={rehearsal.back.href} className="rounded-xl bg-[var(--well)] px-4 py-2.5 text-[0.9375rem] font-semibold">
              {rehearsal.back.label}
            </Link>
          </div>
        ) : (
          <p className="mt-5 border-t border-[var(--well-strong)] pt-4 text-[var(--ink-2)]">
            See you tomorrow. Still warm?{" "}
            <Link href="/drill" className="underline underline-offset-2">
              Drill what you&apos;ve missed lately
            </Link>
            .
          </p>
        )}
        {stats.results.length > 0 && <ResultsBarcode results={stats.results} />}
      </section>
    </ViewTransition>
  );
}

/** The closing pass: same shape as a card, in the first pass colour. */
function EndPass({ title, moon = false, children }: { title: string; moon?: boolean; children: React.ReactNode }) {
  return (
    <ViewTransition enter={DEAL_IN} default="none">
      <section className="pass pass-enter relative isolate overflow-hidden px-5 pt-5 pb-6">
        {moon && (
          <svg
            viewBox="0 0 64 64"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            aria-hidden
            className="empty-art absolute -top-2 -right-3 -z-10 size-36 opacity-25"
          >
            <path d="M44 14a20 20 0 1 0 14 26A16 16 0 0 1 44 14z" />
            <path d="M14 14v6M11 17h6M54 52v4M52 54h4M20 50v3M18.5 51.5h3" />
          </svg>
        )}
        <h2 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.015em]">{title}</h2>
        <p className="mt-5 border-t border-[var(--well-strong)] pt-4 text-[var(--ink-2)]">{children}</p>
      </section>
    </ViewTransition>
  );
}

/**
 * Where a Wallet pass has its barcode, today's answers in order: a full bar for each card you kept,
 * a short one for each that comes back soon.
 */
function ResultsBarcode({ results }: { results: Stats["results"] }) {
  const missed = results.filter((r) => r === "missed").length;
  return (
    <figure className="mx-auto mt-6 w-fit max-w-full rounded-xl bg-[var(--ink)] px-5 pt-4 pb-3 text-[var(--pass)]">
      <div
        role="img"
        aria-label={`${results.length - missed} kept, ${missed} coming back soon, in the order you answered`}
        className="flex h-14 items-end justify-center gap-[3px]"
      >
        {results.map((r, i) => (
          <span
            key={i}
            className={`grow-y w-1 rounded-[1px] bg-current ${r === "missed" ? "h-[40%]" : "h-full"}`}
            style={{ "--i": i + 8 } as React.CSSProperties}
          />
        ))}
      </div>
      <figcaption className="mt-2 text-center text-[0.6875rem] font-semibold tracking-[0.08em] tabular-nums uppercase">
        {results.length - missed} kept · {missed} back soon
      </figcaption>
    </figure>
  );
}
