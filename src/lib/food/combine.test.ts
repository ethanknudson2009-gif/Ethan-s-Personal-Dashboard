import { describe, expect, it } from "vitest";
import { combineMeal, comboName } from "./combine";
import type { FoodEntry } from "./day";

const e = (name: string, cal: number | null, protein: number, grams: number | null = 100): FoodEntry => ({
  id: name,
  date: "2026-11-29",
  meal: "lunch",
  name,
  serving: "1 serving",
  grams,
  cal,
  protein,
  carbs: 10.04,
  fat: 2,
  fiber: null,
  sugar: null,
  foodKey: null,
  source: "library",
  photoId: null,
  eatenAt: "2026-11-29T19:00:00Z",
});

describe("save a meal as one food", () => {
  it("adds up every number", () => {
    expect(combineMeal([e("Chipotle Burrito Bowl", 655, 40), e("Coke", 140, 0)])).toEqual({
      name: "Chipotle Burrito Bowl + Coke",
      serving: "1 meal",
      grams: 200,
      calories: 795,
      protein: 40,
      carbs: 20.1,
      fat: 4,
    });
  });

  it("grams are left blank when any food has none", () => {
    expect(combineMeal([e("Eggs", 140, 12), e("Toast", 80, 3, null)])?.grams).toBeNull();
  });

  it("nothing to save when empty or a food still needs calories", () => {
    expect(combineMeal([])).toBeNull();
    expect(combineMeal([e("Eggs", 140, 12), e("Mystery", null, 0)])).toBeNull();
  });

  it("names stay short", () => {
    expect(comboName(["Eggs", "Toast"])).toBe("Eggs + Toast");
    expect(comboName(["Scrambled eggs", "Sourdough toast", "Orange juice", "Bacon"])).toBe("Scrambled eggs, Sourdough toast + 2 more");
    expect(comboName([])).toBe("My meal");
    const long = comboName(["A".repeat(80), "B".repeat(80), "C"]);
    expect(long.length).toBeLessThanOrEqual(60);
  });
});
