"use client";

import { useEffect, useState } from "react";

/** Deterministic scatter, so the server and the browser draw the same sky. */
const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// Three layers of stars as box-shadows on one pixel each: a few hundred stars, three elements.
function layer(count: number, salt: number) {
  return Array.from({ length: count }, (_, i) => {
    const x = Math.round(scatter(i, salt) * 2000);
    const y = Math.round(scatter(i, salt + 1) * 2000);
    return `${x}px ${y}px currentColor`;
  }).join(",");
}
const SMALL = layer(180, 1);
const MEDIUM = layer(60, 3);
const LARGE = layer(18, 5);

export type Daypart = "dawn" | "day" | "dusk" | "night";
export function daypart(hour: number): Daypart {
  if (hour >= 5 && hour < 9) return "dawn";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "dusk";
  return "night";
}

/**
 * The page's sky: slowly twinkling stars on dark themes, and a glow at the top whose colour
 * follows the time of day where you are (warm at dawn, the theme's tint by day, violet at dusk,
 * deep blue at night). Fixed behind everything, never takes clicks, still under reduced motion.
 */
export function Starfield() {
  const [part, setPart] = useState<Daypart | null>(null);
  useEffect(() => {
    const update = () => setPart(daypart(new Date().getHours()));
    update();
    const t = setInterval(update, 10 * 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div aria-hidden className="starfield" data-daypart={part ?? "day"}>
      <div className="starfield-glow" />
      <div className="starfield-stars">
        <span className="star-layer star-s" style={{ boxShadow: SMALL }} />
        <span className="star-layer star-m" style={{ boxShadow: MEDIUM }} />
        <span className="star-layer star-l" style={{ boxShadow: LARGE }} />
      </div>
    </div>
  );
}
