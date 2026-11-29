/**
 * Your usual foods: what you log most, overall and for each meal, so the
 * add sheet can offer "your usual breakfast" with one tap.
 */
import type { FoodEntry } from "./day";
import type { Meal } from "./speech";

export type UsualFood = {
  name: string;
  serving: string | null;
  grams: number | null;
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  foodKey: string | null;
  count: number;
};

function rank(entries: FoodEntry[], limit: number): UsualFood[] {
  // Newest first, so each food keeps its latest serving and numbers.
  const sorted = [...entries].sort((a, b) => b.eatenAt.localeCompare(a.eatenAt));
  const by = new Map<string, UsualFood & { last: string }>();
  for (const e of sorted) {
    if (e.cal === null) continue;
    const k = e.name.trim().toLowerCase();
    const had = by.get(k);
    if (had) had.count++;
    else
      by.set(k, {
        name: e.name,
        serving: e.serving,
        grams: e.grams,
        cal: e.cal,
        protein: e.protein,
        carbs: e.carbs,
        fat: e.fat,
        foodKey: e.foodKey,
        count: 1,
        last: e.eatenAt,
      });
  }
  return [...by.values()]
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map((f) => ({ name: f.name, serving: f.serving, grams: f.grams, cal: f.cal, protein: f.protein, carbs: f.carbs, fat: f.fat, foodKey: f.foodKey, count: f.count }));
}

export type UsualFoods = { all: UsualFood[]; byMeal: Record<Meal, UsualFood[]> };

export function usualFoods(entries: FoodEntry[], limit = 8): UsualFoods {
  const byMeal = { breakfast: [], lunch: [], dinner: [], snack: [] } as Record<Meal, UsualFood[]>;
  for (const meal of Object.keys(byMeal) as Meal[]) byMeal[meal] = rank(entries.filter((e) => e.meal === meal), limit);
  return { all: rank(entries, limit), byMeal };
}

/** For the add sheet: this meal's usual foods first, topped up with your overall favorites. */
export function suggestionsFor(usual: UsualFoods, meal: Meal, limit = 8): UsualFood[] {
  const out = [...usual.byMeal[meal]];
  const seen = new Set(out.map((f) => f.name.toLowerCase()));
  for (const f of usual.all) {
    if (out.length >= limit) break;
    if (!seen.has(f.name.toLowerCase())) out.push(f);
  }
  return out.slice(0, limit);
}
