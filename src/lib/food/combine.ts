/**
 * "Save this meal as one food": adds up a meal's foods so the whole thing
 * (say, your usual Chipotle order) can be logged again with one tap.
 */
import type { FoodEntry } from "./day";

export type CombinedFood = {
  name: string;
  serving: string;
  grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A short default name: "Eggs + Toast", or "Eggs, Toast + 2 more" for bigger meals. */
export function comboName(names: string[]): string {
  const clean = names.map((n) => n.trim()).filter(Boolean);
  if (clean.length === 0) return "My meal";
  const all = clean.join(" + ");
  if (all.length <= 40) return all;
  const two = `${clean[0]}, ${clean[1] ?? ""}`.replace(/, $/, "");
  const more = clean.length - 2;
  const short = more > 0 ? `${two} + ${more} more` : two;
  return short.length <= 60 ? short : `${clean[0].slice(0, 45)} + ${clean.length - 1} more`;
}

/** Null when there's nothing to save or a food has no calories yet (fix those first). */
export function combineMeal(entries: FoodEntry[]): CombinedFood | null {
  if (entries.length === 0 || entries.some((e) => e.cal === null)) return null;
  const sum = (pick: (e: FoodEntry) => number | null) => entries.reduce((n, e) => n + (pick(e) ?? 0), 0);
  const knownGrams = entries.every((e) => e.grams !== null);
  return {
    name: comboName(entries.map((e) => e.name)),
    serving: "1 meal",
    grams: knownGrams ? Math.round(sum((e) => e.grams)) : null,
    calories: Math.round(sum((e) => e.cal)),
    protein: r1(sum((e) => e.protein)),
    carbs: r1(sum((e) => e.carbs)),
    fat: r1(sum((e) => e.fat)),
  };
}
