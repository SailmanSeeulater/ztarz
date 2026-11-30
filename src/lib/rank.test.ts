import { describe, expect, it } from "vitest";
import { nextRank, rankFor } from "./rank";

describe("rankFor", () => {
  it("has no rank for an empty module or before a tenth is mature", () => {
    expect(rankFor({ total: 0, mature: 0 })).toBeNull();
    expect(rankFor({ total: 20, mature: 1 })).toBeNull();
  });
  it("climbs with the share of mature cards", () => {
    expect(rankFor({ total: 20, mature: 2 })?.id).toBe("bronze");
    expect(rankFor({ total: 20, mature: 7 })?.id).toBe("silver");
    expect(rankFor({ total: 20, mature: 13 })?.id).toBe("gold");
    expect(rankFor({ total: 20, mature: 18 })?.id).toBe("star");
  });
});

describe("nextRank", () => {
  it("says how many more mature cards the next rank takes", () => {
    expect(nextRank({ total: 20, mature: 0 })).toMatchObject({ rank: { id: "bronze" }, cards: 2 });
    expect(nextRank({ total: 20, mature: 13 })).toMatchObject({ rank: { id: "star" }, cards: 5 });
    expect(nextRank({ total: 20, mature: 20 })).toBeNull();
  });
});
