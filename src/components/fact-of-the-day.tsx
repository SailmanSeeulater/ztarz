import Link from "next/link";
import { allGlossary } from "@/lib/content";
import { appTimeZone } from "@/lib/srs/day";
import { dayKey } from "@/lib/streak";

/** One glossary fun fact a day, the same all day, cycling through every fact before repeating. */
export function FactOfTheDay({ now = new Date() }: { now?: Date }) {
  const facts = allGlossary().filter((t) => t.funHtml);
  if (facts.length === 0) return null;
  const day = Math.floor(Date.parse(`${dayKey(now, appTimeZone())}T00:00:00Z`) / 86_400_000);
  // A fixed stride coprime with the count walks every fact in a scrambled order.
  let stride = 7;
  while (gcd(stride, facts.length) !== 1) stride++;
  const t = facts[(day * stride) % facts.length];
  return (
    <aside className="fx-rise mt-8 rounded-2xl bg-group px-4 py-3.5" style={{ "--i": 3 } as React.CSSProperties}>
      <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold tracking-wide text-label-2 uppercase">
        <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 text-tint" fill="currentColor">
          <path d="M12 2l2.4 6.9L21 9.3l-5.3 4.2 1.9 7L12 16.6 6.4 20.5l1.9-7L3 9.3l6.6-.4z" />
        </svg>
        Fact of the day
      </p>
      <p className="mt-1.5 text-[0.9375rem]">
        <Link href={`/library/glossary#t-${t.id}`} className="font-semibold text-tint hover:opacity-80">
          {t.term}
        </Link>
        <span className="text-label-2"> · </span>
        <span className="card-md inline [&>p]:inline" data-no-gloss dangerouslySetInnerHTML={{ __html: t.funHtml! }} />
      </p>
    </aside>
  );
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
