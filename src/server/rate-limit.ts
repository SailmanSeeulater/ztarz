import "server-only";
import { headers } from "next/headers";

/**
 * A small in-memory limiter for the auth Server Actions. They call Better Auth's API directly,
 * which skips its HTTP rate limiting, so guessing passwords or invite codes is capped here.
 * One app process serves the site, so memory is the right store.
 */
const hits = new Map<string, { n: number; resetAt: number }>();

export function allow(key: string, max: number, windowMs: number, now = Date.now()) {
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { n: 1, resetAt: now + windowMs });
    return true;
  }
  entry.n++;
  return entry.n <= max;
}

export function resetLimits() {
  hits.clear();
}

/** The visitor's address as nginx saw it (it overwrites X-Real-IP), or "local" in development. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
