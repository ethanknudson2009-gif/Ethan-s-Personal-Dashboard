import { describe, expect, it } from "vitest";
import { suggestionsFor, usualFoods } from "./usual";
import type { FoodEntry } from "./day";

let n = 0;
const e = (meal: FoodEntry["meal"], name: string, cal: number | null, day: number, serving = "1 serving"): FoodEntry => ({
  id: String(++n),
  date: `2026-11-${String(day).padStart(2, "0")}`,
  meal,
  name,
  serving,
  grams: null,
  cal,
  protein: 10,
  carbs: 0,
  fat: 0,
  fiber: null,
  sugar: null,
  foodKey: null,
  source: "voice",
  photoId: null,
  eatenAt: `2026-11-${String(day).padStart(2, "0")}T15:00:00Z`,
});

const log = [
  e("breakfast", "Eggs", 140, 20, "2 large"),
  e("breakfast", "eggs", 210, 22, "3 large"),
  e("breakfast", "Toast", 80, 22),
  e("breakfast", "Eggs", 140, 23, "2 large"),
  e("lunch", "Chipotle Burrito Bowl", 655, 21),
  e("lunch", "Chipotle Burrito Bowl", 655, 23),
  e("snack", "Protein shake", 120, 20),
  e("snack", "Protein shake", 120, 21),
  e("snack", "Protein shake", 120, 22),
  e("snack", "Mystery", null, 23),
];

describe("usual foods", () => {
  it("counts the same food however it was typed, keeping the latest numbers", () => {
    const u = usualFoods(log);
    expect(u.byMeal.breakfast.map((f) => [f.name, f.count, f.serving])).toEqual([
      ["Eggs", 3, "2 large"],
      ["Toast", 1, "1 serving"],
    ]);
  });

  it("overall favorites, most logged first, skipping foods without calories", () => {
    expect(usualFoods(log).all.map((f) => f.name)).toEqual(["Eggs", "Protein shake", "Chipotle Burrito Bowl", "Toast"]);
  });

  it("a meal's suggestions start with that meal, then fill up with favorites", () => {
    const u = usualFoods(log);
    expect(suggestionsFor(u, "lunch", 3).map((f) => f.name)).toEqual(["Chipotle Burrito Bowl", "Eggs", "Protein shake"]);
    expect(suggestionsFor(u, "dinner", 2).map((f) => f.name)).toEqual(["Eggs", "Protein shake"]);
  });
});
