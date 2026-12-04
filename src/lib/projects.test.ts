import { describe, expect, it } from "vitest";
import type { Card, CardType } from "@/lib/content/schema";
import { groupProjects, pickRehearsal, type CardProgress } from "./projects";

const card = (slug: string, file: string, type: CardType = "out-loud", html = ""): Card => ({
  id: `private/projects/${slug}/${file}`,
  title: `${slug.toUpperCase()}: ${file}`,
  module: "interview",
  type,
  source: "https://example.com",
  tags: [`project:${slug}`],
  stack: [],
  sections: html ? [{ key: "answer", heading: "Answer", html }] : [],
});
const row = (...cells: string[]) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
const claims = card(
  "a",
  "02-claims",
  "concept",
  `<table><thead><tr><th>Resume says</th><th>Verdict</th><th>Proof</th><th>Say</th></tr></thead><tbody>${row("x", "<strong>Holds</strong>", "p", "s")}${row("y", "Partly", "p", "s")}</tbody></table>`,
);
const now = new Date("2026-12-03T10:00:00Z");
const names = (cards: Card[]) => cards.map((c) => c.id.split("/").slice(2).join("/"));

describe("groupProjects", () => {
  it("groups tagged cards, names the project and reads its claims table", () => {
    const ordinary: Card = { ...card("a", "x"), id: "f1/dns", tags: ["dns"] };
    const [a, b, ...rest] = groupProjects([claims, ordinary, card("a", "01-pitch"), card("b", "01-pitch")]);
    expect(rest).toEqual([]);
    expect(a.name).toBe("A");
    expect(names(a.cards)).toEqual(["a/01-pitch", "a/02-claims"]);
    expect(a.claims.map((c) => [c.claim, c.verdict, c.holds])).toEqual([
      ["x", "Holds", true],
      ["y", "Partly", false],
    ]);
    expect(b.claims).toEqual([]);
  });
});

describe("pickRehearsal", () => {
  const files = ["01-pitch", "03-how", "04-a", "05-b", "06-c", "07-d", "08-weakest-spot"];
  const project = (slug: string) => files.map((f) => card(slug, f));

  it("asks the pitch, four hard questions, then the weakest spot, and never the claims card", () => {
    const picked = names(pickRehearsal([claims, ...project("a")], new Map(), 1, now));
    expect(picked).toHaveLength(6);
    expect(picked[0]).toBe("a/01-pitch");
    expect(picked[5]).toBe("a/08-weakest-spot");
    expect(new Set(picked).size).toBe(6);
  });

  it("prefers answers that went badly over ones that went well", () => {
    const later = new Date("2026-12-20T10:00:00Z");
    const progress = new Map<string, CardProgress>(
      project("a").map((c) => [c.id, { due: later, rating: c.id.endsWith("07-d") ? "again" : "good" }]),
    );
    expect(names(pickRehearsal(project("a"), progress, 1, now))[1]).toBe("a/07-d");
  });

  it("takes each question from a different project when there are several", () => {
    const picked = pickRehearsal(["a", "b", "c", "d", "e", "f", "g"].flatMap(project), new Map(), 1, now);
    expect(new Set(picked.map((c) => c.tags[0])).size).toBe(6);
  });

  it("copes with a project that has one question", () => {
    expect(names(pickRehearsal([card("a", "02-explain")], new Map(), 1, now))).toEqual(["a/02-explain"]);
  });
});
