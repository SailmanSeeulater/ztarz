import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Card } from "./schema";

/**
 * The owner's private cards. They stay out of the bundle (and so out of the Docker image): production
 * mounts the file and sets PRIVATE_CARDS_FILE, development reads what `pnpm content` just wrote.
 */
export function readPrivateCards(): Card[] {
  // The ignore comments stop Next.js from copying the file (and the whole project) into the standalone build.
  const file = resolve(/* turbopackIgnore: true */ process.env.PRIVATE_CARDS_FILE ?? "src/generated/private-cards.json");
  try {
    const cards = JSON.parse(readFileSync(/* turbopackIgnore: true */ file, "utf8")) as Card[];
    // Anything not marked private would show up on public pages.
    return cards.filter((c) => c.id.startsWith("private/"));
  } catch (e) {
    // No file means no private cards. A broken one shouldn't take the site down for everyone else.
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error(`Couldn't read private cards from ${file}:`, e);
    return [];
  }
}
