/** Food's colors and meal names, shared by every food screen. */
import type { Meal } from "@/lib/food/speech";

/** Warm orange: the Food area's color everywhere (same as the Life food card). */
export const FOOD_COLOR = "#ffb547";

/** Macros: three different hues so the bars never look alike; each is always labeled too
 * (checked for colorblind separation on the dark surface with the dataviz palette validator). */
export const MACRO_COLOR = { protein: "#5b8cff", carbs: "#14a58e", fat: "#9a6ae6" } as const;

export const MEAL_ORDER: Meal[] = ["breakfast", "lunch", "dinner", "snack"];
export const MEAL_LABEL: Record<Meal, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snacks" };
export const MEAL_EMOJI: Record<Meal, string> = { breakfast: "🍳", lunch: "🥪", dinner: "🍝", snack: "🍎" };
