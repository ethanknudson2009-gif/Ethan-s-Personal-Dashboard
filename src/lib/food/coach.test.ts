import { describe, expect, it } from "vitest";
import { foodTips, loggedStreak } from "./coach";
import type { DayTotal } from "./day";

const t = (cal: number, protein = 0) => ({ cal, protein, carbs: 0, fat: 0, fiber: 0, sugar: 0 });
const days = (...cals: (number | null)[]): DayTotal[] =>
  cals.map((c, i) => ({ date: `2026-11-${String(10 + i).padStart(2, "0")}`, cal: c ?? 0, protein: 0, logged: c !== null }));

describe("food coach", () => {
  it("asks for goals when there are none", () => {
    const tips = foodTips({ totals: t(0), goals: { calories: null, protein: null }, isToday: true, hour: 9, trend: [], missing: 0 });
    expect(tips[0].text).toMatch(/Set goals/);
  });

  it("protein behind in the afternoon, not in the morning", () => {
    const base = { totals: t(900, 30), goals: { calories: 2400, protein: 150 }, isToday: true, trend: [], missing: 0 };
    expect(foodTips({ ...base, hour: 16 }).some((x) => /Protein is behind: 120 g/.test(x.text))).toBe(true);
    expect(foodTips({ ...base, hour: 9 }).some((x) => /Protein/.test(x.text))).toBe(false);
  });

  it("goal hit, over, and missing numbers", () => {
    const tips = foodTips({ totals: t(2800, 160), goals: { calories: 2400, protein: 150 }, isToday: true, hour: 20, trend: [], missing: 2 });
    expect(tips.map((x) => x.text)).toEqual([
      "2 foods have no calories yet. Tap them to add a number.",
      "Protein goal hit (160 g). 💪",
      "400 over today. One day doesn't matter much; your weekly average does.",
    ]);
  });

  it("weekly average and streaks", () => {
    const trend = days(2600, 2700, 2650, 2600, 2700, 500);
    const tips = foodTips({ totals: t(500, 40), goals: { calories: 2400, protein: null }, isToday: true, hour: 10, trend, missing: 0 });
    expect(tips.some((x) => /about 250 over/.test(x.text))).toBe(true);
    expect(loggedStreak(trend)).toBe(6);
    expect(loggedStreak(days(2000, null, 2000, 1900, null))).toBe(2);
    expect(loggedStreak(days(null))).toBe(0);
  });
});
