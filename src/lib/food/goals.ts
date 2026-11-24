/**
 * Daily food goals from body weight and a plan (cut, maintain, bulk).
 *
 * Simple rules of thumb (a starting point, not medical advice):
 *   - Maintain: about 15 calories per pound for an active teen who lifts
 *     (16 if training most days).
 *   - Cut: 400 under that. Bulk: 300 over (a slow, mostly-muscle gain).
 *   - Protein: 0.9 g per pound (1 g on a cut, to keep muscle).
 *   - Fat: about 28% of calories. Carbs: whatever is left.
 * Calories are rounded to 50, grams to 5.
 */
export type FoodPlan = "cut" | "maintain" | "bulk";

export type FoodGoals = { calories: number; protein: number; carbs: number; fat: number };

export function suggestGoals(bodyWeightLb: number, plan: FoodPlan, activeDays = 4): FoodGoals {
  const perLb = activeDays >= 5 ? 16 : 15;
  const maintain = bodyWeightLb * perLb;
  const calories = round(maintain + (plan === "cut" ? -400 : plan === "bulk" ? 300 : 0), 50);
  const protein = round(bodyWeightLb * (plan === "cut" ? 1 : 0.9), 5);
  const fat = round((calories * 0.28) / 9, 5);
  const carbs = Math.max(0, round((calories - protein * 4 - fat * 9) / 4, 5));
  return { calories, protein, carbs, fat };
}

function round(n: number, to: number) {
  return Math.round(n / to) * to;
}

/** How a day is going against the goals ("1,450 left", "120 over"). */
export function leftOver(eaten: number, goal: number | null): { left: number; over: boolean; pct: number } | null {
  if (!goal) return null;
  return { left: Math.abs(goal - eaten), over: eaten > goal, pct: Math.min(100, Math.round((eaten / goal) * 100)) };
}
