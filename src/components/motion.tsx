"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { prefersReducedMotion } from "@/lib/haptics";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A number that counts up from zero when it appears. The real value is what's rendered on the
 * server and what screen readers get; the counting is decoration.
 */
export function CountUp({
  value,
  suffix = "",
  duration = 800,
  delay = 0,
}: {
  value: number;
  suffix?: string;
  duration?: number;
  delay?: number;
}) {
  const [shown, setShown] = useState(value);

  useIsoLayoutEffect(() => {
    if (value === 0 || prefersReducedMotion()) return;
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      // Ease-out: fast at first, settling on the final digits.
      setShown(Math.round(value * (1 - Math.pow(1 - t, 4))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    setShown(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, delay]);

  const text = (n: number) => `${n.toLocaleString("en-US")}${suffix}`;
  return (
    <span className="tabular-nums">
      <span aria-hidden>{text(shown)}</span>
      <span className="sr-only">{text(value)}</span>
    </span>
  );
}

/**
 * A ring that fills to `value` (0–1) as it appears, with anything you like in the middle.
 * Colours come from the surface it sits on: --ink on a pass, the label colour elsewhere.
 */
export function Ring({
  value,
  size = 96,
  stroke = 8,
  label,
  live = false,
  className = "",
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label: string;
  /** A ring that keeps changing (a timer): it glides between values instead of filling once. */
  live?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div role={live ? undefined : "img"} aria-label={live ? undefined : label} aria-hidden={live || undefined} className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} opacity={0.18} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className={live ? "ring-live" : "ring-fill"}
          style={{ "--ring-c": c } as React.CSSProperties}
        />
      </svg>
      <div aria-hidden className="absolute inset-0 grid place-items-center text-center">
        {children}
      </div>
    </div>
  );
}

/** A number in [0, 1) that looks random but depends only on its inputs. */
const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const CONFETTI = ["var(--tint)", "var(--good)", "#ff8a1f", "#ffd23f", "var(--pass-2)", "#ff6b9d"];

/** A one-off burst of paper from the top of the screen. Decoration only; hidden under reduced motion. */
export function Confetti({ pieces = 44 }: { pieces?: number }) {
  // Scattered but deterministic: the same burst every time, which nobody will notice.
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: scatter(i, 1) * 100,
        drift: (scatter(i, 2) - 0.5) * 30,
        spin: 360 + scatter(i, 3) * 720,
        delay: scatter(i, 4) * 350,
        dur: 1700 + scatter(i, 5) * 1300,
        w: 6 + scatter(i, 6) * 5,
        color: CONFETTI[i % CONFETTI.length],
        round: i % 4 === 0,
      })),
    [pieces],
  );
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGone(true), 3600);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div aria-hidden className="confetti pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          style={
            {
              left: `${b.left}%`,
              width: b.w,
              height: b.round ? b.w : b.w * 1.7,
              background: b.color,
              borderRadius: b.round ? "50%" : 2,
              animationDelay: `${b.delay}ms`,
              animationDuration: `${b.dur}ms`,
              "--drift": `${b.drift}vw`,
              "--spin": `${b.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
