import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const { allow, resetLimits } = await import("./rate-limit");

describe("allow", () => {
  beforeEach(() => resetLimits());

  it("lets max attempts through per window, then blocks", () => {
    const t = 1_000_000;
    expect([1, 2, 3].map(() => allow("k", 3, 60_000, t))).toEqual([true, true, true]);
    expect(allow("k", 3, 60_000, t + 1)).toBe(false);
    expect(allow("other", 3, 60_000, t + 1)).toBe(true);
  });

  it("opens again once the window has passed", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) allow("k", 2, 60_000, t);
    expect(allow("k", 2, 60_000, t + 60_000)).toBe(true);
  });
});
