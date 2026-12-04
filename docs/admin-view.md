# Admin view

An owner-only area at `/admin` for studying your own past projects before an interview: what each resume line claims, what proves it, and the questions you'd get pushed on. Open it from `/account`.

## Screens

- **`/admin`**: every project, shakiest first, with how many answers are solid (last rated Good or Easy), how many are due, and how many resume claims need rewording.
- **`/admin/projects/[slug]`**: the pitch, the claims with their proof, and every question with its answer hidden until you open it.
- **`/admin/rehearse?p=<slug>`**: a mock interview with a speaking timer: the pitch, up to four hard questions (the ones you're shakiest on first), then the weakest spot. Without `p`, each question comes from a different project. Ratings are saved, so weak answers come back sooner.

## How it works

- The cards are private cards in `content/private/projects/<project>/`, tagged `project:<project>`. `src/lib/projects.ts` groups them, reads the claims table and picks rehearsal questions; `src/server/projects.ts` adds your progress.
- Anyone but the owner gets "not found". (The status code is 200, because the page has started streaming by then; none of the card text is sent.) `e2e/invites.spec.ts` checks this.
- Today never introduces a project card. Once you've rehearsed one, its reviews come due there like any other.
- Private cards are never bundled or built into an image. Production reads them from `deploy/private/` on the server; see [deploy.md](deploy.md#private-cards).

## Left out on purpose

- Scanning GitHub from inside the app. Cards are refreshed by re-running the scan in Claude Code, which can read the code; the app would need a token and a model key to do it.
- Recording or scoring your spoken answers.
- Editing cards in the browser.
