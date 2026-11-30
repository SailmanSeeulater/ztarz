import Link from "next/link";
import { MODULE_GROUPS, type ModuleId } from "@/lib/content/schema";
import { rankFor } from "@/lib/rank";
import type { ModuleProgress } from "@/server/srs";
import { moduleParts } from "./pass";

const scatter = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const W = 1000;
const COLS = 6;
const CELL_W = W / COLS;
const CELL_H = 135;

type Star = { x: number; y: number; r: number; state: "mature" | "started" | "dim" };

/**
 * One module as a constellation: its cards are stars around the cell's centre, the first dozen
 * joined into a figure. Mature cards shine, started ones glow faintly, the rest are barely there.
 */
function constellation(id: ModuleId, p: ModuleProgress, cx: number, cy: number) {
  const seed = hash(id);
  const n = Math.max(p.total, 1);
  const stars: Star[] = [];
  // A rough spiral, jittered per module, so each figure has its own shape.
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const angle = (seed % 360) * (Math.PI / 180) + i * 2.399; // golden angle
    const radius = 10 + Math.sqrt(t) * 46 + (scatter(seed + i, 1) - 0.5) * 12;
    stars.push({
      x: cx + Math.cos(angle) * radius * 1.35,
      y: cy + Math.sin(angle) * radius * 0.85,
      r: i < p.mature ? 3.4 : i < p.started ? 2.5 : 1.7,
      state: i < p.mature ? "mature" : i < p.started ? "started" : "dim",
    });
  }
  // The figure: the first dozen stars by angle around the centre, joined in order.
  const figure = stars
    .slice(0, Math.min(12, stars.length))
    .toSorted((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  return { stars, figure };
}

/** The curriculum as a night sky: one constellation per module, brightening as you master it. */
export function SkyMap({ progress }: { progress: Record<string, ModuleProgress> }) {
  const empty: ModuleProgress = { total: 0, started: 0, mature: 0, due: 0 };
  // Groups in order, each starting on a new row.
  const cells: { id: ModuleId; col: number; row: number }[] = [];
  let row = 0;
  for (const g of MODULE_GROUPS) {
    g.modules.forEach((id: ModuleId, i: number) => cells.push({ id, col: i % COLS, row: row + Math.floor(i / COLS) }));
    row += Math.ceil(g.modules.length / COLS);
  }
  const H = row * CELL_H + 20;
  const totals = Object.values(progress).reduce((a, p) => ({ mature: a.mature + p.mature, total: a.total + p.total }), {
    mature: 0,
    total: 0,
  });

  return (
    <figure className="sky relative mt-6 overflow-hidden rounded-2xl">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`Night sky of the curriculum: ${totals.mature} of ${totals.total} cards mature`}
      >
        <defs>
          <radialGradient id="sky-glow">
            <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {cells.map(({ id, col, row: r }, ci) => {
          const p = progress[id] ?? empty;
          const cx = col * CELL_W + CELL_W / 2;
          const cy = r * CELL_H + CELL_H / 2 + 4;
          const { stars, figure } = constellation(id, p, cx, cy - 8);
          const rank = rankFor(p);
          const { code, name } = moduleParts(id);
          return (
            <Link key={id} href={`/library#m-${id}`} className="sky-constellation" style={{ "--i": ci } as React.CSSProperties}>
              <title>{`${name}: ${p.mature} of ${p.total} mature${rank ? ` · ${rank.label}` : ""}`}</title>
              <rect x={cx - CELL_W / 2} y={cy - CELL_H / 2} width={CELL_W} height={CELL_H} fill="transparent" />
              {figure.length > 1 && (
                <polyline
                  points={figure.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ")}
                  className="sky-line"
                  opacity={p.started ? 0.4 : 0.18}
                />
              )}
              {stars.map((s, i) => (
                <g key={i}>
                  {s.state === "mature" && <circle cx={s.x} cy={s.y} r={s.r * 3.2} fill="url(#sky-glow)" opacity={0.35} />}
                  <circle
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    className={`sky-star sky-${s.state}`}
                    style={{ "--d": `${(i % 7) * 0.6}s` } as React.CSSProperties}
                  />
                </g>
              ))}
              <text x={cx} y={cy + CELL_H / 2 - 14} textAnchor="middle" className="sky-label">
                {code}
                {rank && <tspan className="sky-rank">{` ${rank.icon}`}</tspan>}
              </text>
            </Link>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 text-[0.75rem] text-white/70">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-white shadow-[0_0_6px_white]" /> mature
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-white/60" /> started
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1 rounded-full bg-white/25" /> not yet
          </span>
        </span>
        <span className="tabular-nums">
          {totals.mature} of {totals.total} stars lit
        </span>
      </figcaption>
    </figure>
  );
}
