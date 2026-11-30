"use client";

import { useSyncExternalStore } from "react";
import { daypart, type Daypart } from "./starfield";

const LINE: Record<Daypart, string> = {
  dawn: "Good morning. Early start",
  day: "Good afternoon",
  dusk: "Good evening",
  night: "Late one tonight",
};

function Icon({ part }: { part: Daypart }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const };
  if (part === "night" || part === "dusk")
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="size-4" {...common}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4" {...common}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

const noop = () => () => {};

/** "Good evening · Sunday 29 November", by the clock on your device. Blank until it knows the time. */
export function Greeting() {
  // The minute on this device; null while rendering on the server.
  const minute = useSyncExternalStore(
    noop,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );
  if (minute === null) return <p className="h-5" aria-hidden />;
  const now = new Date(minute * 60_000);
  const h = now.getHours();
  const part = daypart(h);
  const line = part === "day" && h < 12 ? "Good morning" : LINE[part];
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(now);
  return (
    <p className="fx-rise flex h-5 items-center gap-1.5 text-[0.8125rem] font-semibold tracking-wide text-label-2 uppercase">
      <Icon part={part} />
      {line} · {date}
    </p>
  );
}
