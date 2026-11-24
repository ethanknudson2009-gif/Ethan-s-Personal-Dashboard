import { describe, expect, it } from "vitest";
import { leftOver, suggestGoals } from "./goals";

describe("food goals", () => {
  it("maintain at 160 lb", () => {
    expect(suggestGoals(160, "maintain")).toEqual({ calories: 2400, protein: 145, carbs: 285, fat: 75 });
  });

  it("cut is lower and keeps more protein", () => {
    const cut = suggestGoals(160, "cut");
    const keep = suggestGoals(160, "maintain");
    expect(cut.calories).toBe(keep.calories - 400);
    expect(cut.protein).toBeGreaterThan(keep.protein);
  });

  it("bulk is higher; training most days adds more", () => {
    expect(suggestGoals(160, "bulk").calories).toBe(2700);
    expect(suggestGoals(160, "maintain", 6).calories).toBe(2550);
  });

  it("the macros add back up to about the calories", () => {
    for (const lb of [110, 140, 175, 220])
      for (const plan of ["cut", "maintain", "bulk"] as const) {
        const g = suggestGoals(lb, plan);
        const fromMacros = g.protein * 4 + g.carbs * 4 + g.fat * 9;
        expect(Math.abs(fromMacros - g.calories)).toBeLessThan(40);
      }
  });

  it("left and over", () => {
    expect(leftOver(1800, 2400)).toEqual({ left: 600, over: false, pct: 75 });
    expect(leftOver(2600, 2400)).toEqual({ left: 200, over: true, pct: 100 });
    expect(leftOver(500, null)).toBeNull();
  });
});
