import { describe, expect, it } from "vitest";
import { weekReport } from "./week";
import type { DayTotal } from "./day";

const d = (date: string, cal: number, protein: number): DayTotal => ({ date, cal, protein, logged: cal > 0 });
const days = [
  d("2026-11-22", 2400, 160), // on goal
  d("2026-11-23", 0, 0), // nothing
  d("2026-11-24", 3000, 120), // over
  d("2026-11-25", 1800, 150), // under
  d("2026-11-26", 2300, 170), // on goal
  d("2026-11-27", 2500, 155), // on goal
  d("2026-11-28", 2200, 140), // on goal
  d("2026-11-29", 600, 40), // today, not counted
];
const goals = { calories: 2400, protein: 150 };

describe("weekly food check-in", () => {
  it("averages and goal days leave today out", () => {
    const r = weekReport({ days, today: "2026-11-29", goals, top: [] });
    expect(r).toContain("Last 7 full days (2026-11-22 to 2026-11-28)");
    expect(r).toContain("Logged on 6 of 7 days.");
    expect(r).toContain("Average on logged days: 2,367 cal (goal 2,400, -33), 149g protein (goal 150g).");
    expect(r).toContain("Calories: 4 day(s) on goal (±10%), 1 over, 1 under.");
    expect(r).toContain("Protein goal hit on 4 of 6 logged day(s).");
    expect(r).toContain("Sun 2026-11-29: 600 cal, 40g P (today, so far)");
    expect(r).toContain("Mon 2026-11-23: nothing logged");
  });

  it("lists the foods eaten most", () => {
    const top = [{ name: "Eggs", serving: "2 large", grams: null, cal: 140, protein: 12, carbs: 1, fat: 10, foodKey: null, count: 5 }];
    expect(weekReport({ days, today: "2026-11-29", goals, top })).toContain("Eats most: Eggs (5×).");
  });

  it("works without goals", () => {
    const r = weekReport({ days, today: "2026-11-29", goals: { calories: null, protein: null }, top: [] });
    expect(r).toContain("Average on logged days: 2,367 cal, 149g protein.");
    expect(r).not.toContain("on goal");
  });

  it("says so when nothing is logged", () => {
    const empty = days.map((x) => ({ ...x, cal: 0, protein: 0, logged: false }));
    expect(weekReport({ days: empty, today: "2026-11-29", goals, top: [] })).toContain("Nothing logged yet");
  });
});
