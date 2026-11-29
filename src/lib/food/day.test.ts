import { describe, expect, it } from "vitest";
import { averageLogged, dailyTotals, dayFromWords, groupMeals, sumEntries, toEntry } from "./day";

const row = (over: Partial<Parameters<typeof toEntry>[0]> = {}) => ({
  id: "1",
  on_date: "2026-11-24",
  meal: null,
  name: "Eggs",
  serving: "2 large",
  grams: 100,
  calories: 143,
  protein_g: 12.6,
  carbs_g: 0.7,
  fat_g: 9.5,
  fiber_g: null,
  sugar_g: null,
  food_key: "egg",
  source: "voice",
  photo_id: null,
  eaten_at: "2026-11-24T15:00:00Z", // 8 am in Phoenix
  ...over,
});

describe("food day", () => {
  it("old entries without a meal get one from the time they were logged", () => {
    expect(toEntry(row(), "America/Phoenix").meal).toBe("breakfast");
    expect(toEntry(row({ eaten_at: "2026-11-24T20:00:00Z" }), "America/Phoenix").meal).toBe("lunch");
    expect(toEntry(row({ eaten_at: "2026-11-25T02:00:00Z" }), "America/Phoenix").meal).toBe("dinner");
    expect(toEntry(row({ eaten_at: "2026-11-25T07:00:00Z" }), "America/Phoenix").meal).toBe("snack");
    expect(toEntry(row({ meal: "dinner" }), "America/Phoenix").meal).toBe("dinner");
  });

  it("adds up macros, and empty numbers count as 0", () => {
    const a = toEntry(row(), "America/Phoenix");
    const b = toEntry(row({ id: "2", calories: null, protein_g: 30.05, meal: "lunch" }), "America/Phoenix");
    expect(sumEntries([a, b])).toEqual({ cal: 143, protein: 42.7, carbs: 1.4, fat: 19, fiber: 0, sugar: 0 });
    const meals = groupMeals([a, b]);
    expect(meals.breakfast).toHaveLength(1);
    expect(meals.lunch).toHaveLength(1);
    expect(meals.dinner).toHaveLength(0);
  });

  it("daily totals fill in empty days and average only logged ones", () => {
    const days = dailyTotals(
      [
        { on_date: "2026-11-22", calories: 2000, protein_g: 100 },
        { on_date: "2026-11-24", calories: 500, protein_g: "30.5" },
        { on_date: "2026-11-24", calories: 700, protein_g: null },
        { on_date: "2026-11-01", calories: 9999, protein_g: 1 },
      ],
      "2026-11-24",
      3,
    );
    expect(days).toEqual([
      { date: "2026-11-22", cal: 2000, protein: 100, logged: true },
      { date: "2026-11-23", cal: 0, protein: 0, logged: false },
      { date: "2026-11-24", cal: 1200, protein: 30.5, logged: true },
    ]);
    expect(averageLogged(days, "2026-11-24")).toEqual({ cal: 2000, protein: 100 });
    expect(averageLogged(days)).toEqual({ cal: 1600, protein: 65 });
    expect(averageLogged(days.slice(1, 2))).toBeNull();
  });

  it("day words for Claude", () => {
    const today = "2026-11-29";
    expect(dayFromWords(undefined, today)).toBe(today);
    expect(dayFromWords("Yesterday", today)).toBe("2026-11-28");
    expect(dayFromWords("last night", today)).toBe("2026-11-28");
    expect(dayFromWords("3 days ago", today)).toBe("2026-11-26");
    expect(dayFromWords("2026-11-20", today)).toBe("2026-11-20");
    expect(dayFromWords("2026-12-20", today)).toBeNull();
    expect(dayFromWords("next week", today)).toBeNull();
  });
});
