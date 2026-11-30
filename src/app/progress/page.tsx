import { ProgressSkeleton } from "@/components/skeletons";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { CountUp } from "@/components/motion";
import { Field, moduleParts } from "@/components/pass";
import { ProgressTabs } from "@/components/progress-tabs";
import { TYPE_LABEL } from "@/components/type-label";
import type { Analytics, Tally } from "@/lib/analytics";
import { PASS_MARK } from "@/lib/exam";
import { getCurrentUser } from "@/lib/session";
import { getCaller } from "@/trpc/server";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <div>
      <h1 className="text-[2.125rem] leading-tight font-bold tracking-[-0.02em]">Progress</h1>
      <ProgressTabs active="overview" />
      <Suspense fallback={<ProgressSkeleton />}>
        <Overview />
      </Suspense>
    </div>
  );
}

const pct = (t: Tally) => Math.round((t.kept / t.reviews) * 100);
const hours = (ms: number) => {
  const m = Math.round(ms / 60_000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
};
// Keys are calendar days with no timezone, so format them as UTC.
const shortDate = (key: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`));

async function Overview() {
  await getCurrentUser();
  const caller = await getCaller();
  const [a, streak, exams] = await Promise.all([caller.session.analytics(), caller.session.streak(), caller.exam.history()]);
  const t = a.totals;

  return (
    <div className="fx-rise mt-6 space-y-9">
      <section className="pass px-5 pt-4 pb-5" data-hue="3">
        <p className="text-[0.9375rem] font-semibold">All time</p>
        <dl className="mt-5 grid grid-cols-2 gap-x-7 gap-y-4 sm:grid-cols-4">
          <Field label="Reviews">
            <CountUp value={t.reviews} />
          </Field>
          <Field label="Kept">{t.reviews ? <CountUp value={pct(t)} suffix="%" /> : "–"}</Field>
          <Field label="Time studied">{hours(t.timeMs)}</Field>
          <Field label="Days practised">
            <CountUp value={t.daysPractised} />
          </Field>
          <Field label="Streak">
            <CountUp value={streak.current} /> {streak.current === 1 ? "day" : "days"}
          </Field>
          <Field label="Best streak">
            <CountUp value={streak.longest} />
          </Field>
          <Field label="Cards started">
            <CountUp value={t.started} /> of {t.cards}
          </Field>
          <Field label="Mature">
            <CountUp value={t.mature} />
          </Field>
        </dl>
        <div className="mt-5 border-t border-[var(--well-strong)] pt-4">
          <Heatmap a={a} />
        </div>
      </section>

      <Records a={a} longestStreak={streak.longest} bestExam={exams.length ? Math.max(...exams.map((e) => Math.round((e.correct / e.total) * 100))) : null} />

      {a.calibration.length > 0 && (
        <section>
          <Head title="How sure vs how right">From the &ldquo;How sure?&rdquo; chips</Head>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {a.calibration.map((c) => {
              const p = Math.round((c.right / c.answers) * 100);
              return (
                <li key={c.level} className="rounded-2xl bg-group px-4 py-3">
                  <p className="text-[0.8125rem] text-label-2">When {["guessing", "unsure", "sure"][c.level]}</p>
                  <p className="mt-0.5 text-[1.25rem] font-semibold tabular-nums">
                    <CountUp value={p} suffix="%" /> <span className="text-[0.8125rem] font-normal text-label-2">right</span>
                  </p>
                  <p className="text-[0.75rem] text-label-2 tabular-nums">{c.answers} answers</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 px-1 text-[0.8125rem] text-label-2">{calibrationLine(a.calibration)}</p>
        </section>
      )}

      <section>
        <Head title="Retention by week">Share of reviews you kept</Head>
        <div className="mt-3 rounded-2xl bg-group px-4 pt-4 pb-3">
          <ol className="grid items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${a.retention.length}, minmax(0, 1fr))` }} aria-label="Retention for each of the last weeks, oldest first">
            {a.retention.map((w, i) => (
              <li key={w.start} className="flex flex-col items-center gap-1.5" title={`Week of ${shortDate(w.start)}: ${w.reviews ? `${pct(w)}% of ${w.reviews}` : "no reviews"}`}>
                <span className="text-[0.625rem] font-semibold text-label-2 tabular-nums">{w.reviews ? pct(w) : ""}</span>
                <span className="flex h-20 w-full items-end">
                  <span
                    className={`grow-y w-full rounded-[0.3rem] ${w.reviews ? (w.kept / w.reviews >= 0.85 ? "bg-good" : "bg-tint") : "bg-sep"}`}
                    style={{ height: w.reviews ? `${Math.max(6, pct(w))}%` : "3px", "--i": i } as React.CSSProperties}
                  />
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 flex justify-between text-[0.6875rem] text-label-2">
            <span>{shortDate(a.retention[0].start)}</span>
            <span>this week</span>
          </p>
        </div>
      </section>

      <section>
        <Head title="By module">Weakest first · at least 5 reviews</Head>
        {a.byModule.length === 0 ? (
          <Empty>Review a few more cards and your accuracy per module shows up here.</Empty>
        ) : (
          <ul className="mt-3 overflow-hidden rounded-2xl bg-group">
            {a.byModule.map((m, i) => (
              <li key={m.module} className="flex items-center gap-3 border-b border-sep px-4 py-2.5 last:border-b-0">
                <span className="w-40 shrink-0 truncate text-[0.9375rem]">{moduleParts(m.module).name}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sep">
                  <span
                    className={`grow-x block h-full rounded-full ${pct(m) >= 85 ? "bg-good" : pct(m) >= 70 ? "bg-tint" : "bg-bad"}`}
                    style={{ width: `${pct(m)}%`, "--i": i } as React.CSSProperties}
                  />
                </span>
                <span className="w-24 shrink-0 text-right text-[0.8125rem] text-label-2 tabular-nums">
                  {pct(m)}% of {m.reviews}
                </span>
                <Link href={`/drill?m=${m.module}`} prefetch={false} className="shrink-0 text-[0.8125rem] font-medium text-tint hover:opacity-80">
                  Drill
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {a.byType.length > 0 && (
        <section>
          <Head title="By question type" />
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {a.byType.map((ty) => (
              <li key={ty.type} className="rounded-2xl bg-group px-4 py-3">
                <p className="text-[0.8125rem] text-label-2">{TYPE_LABEL[ty.type]}</p>
                <p className="mt-0.5 text-[1.25rem] font-semibold tabular-nums">
                  <CountUp value={pct(ty)} suffix="%" />
                </p>
                <p className="text-[0.75rem] text-label-2 tabular-nums">{ty.reviews} reviews</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <Head title="Coming due">{a.overdue > 0 ? `${a.overdue} due now` : "Nothing due right now"}</Head>
        <div className="mt-3 rounded-2xl bg-group px-4 pt-4 pb-3">
          <ol className="grid items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${a.forecast.length}, minmax(0, 1fr))` }} aria-label={`Cards due each day for the next ${a.forecast.length} days: ${a.forecast.map((f) => f.count).join(", ")}`}>
            {a.forecast.map((f, i) => {
              const max = Math.max(1, ...a.forecast.map((x) => x.count));
              return (
                <li key={f.day} className="flex flex-col items-center gap-1.5" title={`${shortDate(f.day)}: ${f.count}`}>
                  <span className="text-[0.625rem] font-semibold text-label-2 tabular-nums">{f.count || ""}</span>
                  <span className="flex h-14 w-full items-end">
                    <span
                      className={`grow-y w-full rounded-[0.3rem] ${f.count ? "bg-tint" : "bg-sep"}`}
                      style={{ height: f.count ? `${Math.max(10, (f.count / max) * 100)}%` : "3px", "--i": i } as React.CSSProperties}
                    />
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 flex justify-between text-[0.6875rem] text-label-2">
            <span>tomorrow</span>
            <span>{shortDate(a.forecast.at(-1)!.day)}</span>
          </p>
        </div>
      </section>

      <section>
        <Head title="Exams">
          <Link href="/exams" className="text-tint hover:opacity-80">
            Take one ›
          </Link>
        </Head>
        {exams.length === 0 ? (
          <Empty>No exams yet. A timed paper is the honest check on what the reviews say.</Empty>
        ) : (
          <ul className="mt-3 overflow-hidden rounded-2xl bg-group">
            {exams.slice(0, 5).map((e) => {
              const p = Math.round((e.correct / e.total) * 100);
              return (
                <li key={e.id} className="group/row">
                  <Link href={`/exams/${e.id}`} className="flex items-center gap-3 pl-4 transition-colors hover:bg-group-2">
                    <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-sep py-2.5 pr-3 group-last/row:border-b-0">
                      <span className={`w-12 shrink-0 font-semibold tabular-nums ${p >= PASS_MARK * 100 ? "text-good" : "text-bad"}`}>{p}%</span>
                      <span className="min-w-0 flex-1 truncate text-[0.9375rem]">{e.scopeLabel}</span>
                      <span className="shrink-0 text-[0.8125rem] text-label-2 tabular-nums">
                        {e.correct}/{e.total}
                      </span>
                      <ChevronRightIcon className="size-4 shrink-0 text-label-2" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function calibrationLine(c: Analytics["calibration"]) {
  const sure = c.find((x) => x.level === 2);
  const guess = c.find((x) => x.level === 0);
  if (sure && sure.answers >= 5 && sure.right / sure.answers < 0.8)
    return "You're often wrong when sure: those are the misconceptions worth a second look.";
  if (guess && guess.answers >= 5 && guess.right / guess.answers > 0.7)
    return "Your guesses are mostly right: you know more than you think.";
  return "Well calibrated people are right about as often as they feel they are.";
}

/** Personal bests, as a row of small trophies. */
function Records({ a, longestStreak, bestExam }: { a: Analytics; longestStreak: number; bestExam: number | null }) {
  const r = a.records;
  const items: { label: string; value: React.ReactNode; note?: string }[] = [
    { label: "Longest streak", value: <>{longestStreak} {longestStreak === 1 ? "day" : "days"}</> },
    { label: "Best day", value: r.bestDay ? `${r.bestDay.count} reviews` : "–", note: r.bestDay ? shortDate(r.bestDay.day) : undefined },
    { label: "Right in a row", value: r.longestRun ? `${r.longestRun}` : "–", note: "auto-graded" },
    {
      label: "Best week kept",
      value: r.bestWeek ? `${Math.round((r.bestWeek.kept / r.bestWeek.reviews) * 100)}%` : "–",
      note: r.bestWeek ? `week of ${shortDate(r.bestWeek.start)}` : "20+ reviews",
    },
    { label: "Best exam", value: bestExam === null ? "–" : `${bestExam}%` },
  ];
  return (
    <section>
      <Head title="Personal records" />
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((it, i) => (
          <li key={it.label} className="fx-pop rounded-2xl bg-group px-4 py-3" style={{ "--i": i } as React.CSSProperties}>
            <p className="flex items-center gap-1.5 text-[0.8125rem] text-label-2">
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 text-[#ffd23f]" fill="currentColor">
                <path d="M7 3h10v3a5 5 0 0 1-10 0zM5 4H3v2a3 3 0 0 0 3 3M19 4h2v2a3 3 0 0 1-3 3M10 13h4v3h-4zM8 20h8v-2H8z" />
              </svg>
              {it.label}
            </p>
            <p className="mt-0.5 text-[1.125rem] font-semibold tabular-nums">{it.value}</p>
            {it.note && <p className="text-[0.75rem] text-label-2">{it.note}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Head({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-1">
      <h2 className="text-[1.25rem] font-bold tracking-[-0.01em]">{title}</h2>
      {children && <p className="text-[0.8125rem] text-label-2">{children}</p>}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 rounded-2xl bg-group px-4 py-3.5 text-[0.9375rem] text-label-2">{children}</p>;
}

/** The tracker: one square per day, darker for more reviews, weeks as columns from Sunday down. */
function Heatmap({ a }: { a: Analytics }) {
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(1, a.busiest)) * 4)));
  const OPACITY = ["", "opacity-30", "opacity-50", "opacity-75", "opacity-100"];
  const practised = a.heatmap.flat().filter((d) => d.count > 0).length;
  return (
    <figure>
      <div
        role="img"
        aria-label={`Practice over the last ${a.heatmap.length} weeks: reviews on ${practised} days`}
        className="grid grid-flow-col grid-rows-7 gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${a.heatmap.length}, minmax(0, 1fr))` }}
      >
        {a.heatmap.flatMap((week, w) =>
          week.map((d) => (
          <span
            key={d.day}
            title={d.future ? undefined : `${shortDate(d.day)}: ${d.count} ${d.count === 1 ? "review" : "reviews"}`}
            style={{ "--i": w } as React.CSSProperties}
            className={`aspect-square rounded-[3px] ${d.future ? "opacity-0" : d.count ? `cell-in bg-[var(--ink)] ${OPACITY[level(d.count)]}` : "cell-in bg-[var(--well-strong)]"}`}
          />
          )),
        )}
      </div>
      <figcaption className="mt-2 flex items-center justify-between text-[0.6875rem] text-[var(--ink-2)]">
        <span>{shortDate(a.heatmap[0][0].day)}</span>
        <span className="flex items-center gap-1">
          less
          {[1, 2, 3, 4].map((l) => (
            <span key={l} className={`size-2.5 rounded-[2px] bg-[var(--ink)] ${OPACITY[l]}`} />
          ))}
          more
        </span>
        <span>today</span>
      </figcaption>
    </figure>
  );
}
