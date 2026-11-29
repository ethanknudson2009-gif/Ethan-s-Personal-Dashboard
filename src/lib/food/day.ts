/**
 * One day of food, read the same way everywhere (the Food page, Home, Life,
 * and Claude's connector tools), so every screen shows the same numbers.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { addDays } from "@/lib/time";
import { MEALS, type Meal } from "./speech";
import type { FoodGoals, FoodPlan } from "./goals";

export type FoodEntry = {
  id: string;
  date: string;
  meal: Meal;
  name: string;
  serving: string | null;
  grams: number | null;
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  sugar: number | null;
  foodKey: string | null;
  source: string;
  photoId: string | null;
  eatenAt: string;
};

export type Totals = { cal: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number };

export type GoalSettings = {
  /** Calorie and macro goals; any of them can be empty. */
  goals: { [K in keyof FoodGoals]: number | null };
  bodyWeightLb: number | null;
  plan: FoodPlan | null;
};

export type FoodDay = {
  date: string;
  entries: FoodEntry[];
  meals: Record<Meal, FoodEntry[]>;
  totals: Totals;
  /** Things logged without a calorie number (they count as 0 until fixed). */
  missing: number;
} & GoalSettings;

export const ENTRY_COLUMNS =
  "id, on_date, meal, name, serving, grams, calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, food_key, source, photo_id, eaten_at";

type EntryRow = Pick<
  Database["public"]["Tables"]["food_entries"]["Row"],
  | "id" | "on_date" | "meal" | "name" | "serving" | "grams" | "calories" | "protein_g" | "carbs_g" | "fat_g"
  | "fiber_g" | "sugar_g" | "food_key" | "source" | "photo_id" | "eaten_at"
>;

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Number(v));

/** Old entries have no meal: guess it from when they were logged (Arizona-ish hours are fine for a guess). */
function mealOf(row: Pick<EntryRow, "meal" | "eaten_at">, timeZone: string): Meal {
  if (row.meal && (MEALS as string[]).includes(row.meal)) return row.meal as Meal;
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date(row.eaten_at)));
  if (h >= 4 && h < 11) return "breakfast";
  if (h >= 11 && h < 15) return "lunch";
  if (h >= 17 && h < 22) return "dinner";
  return "snack";
}

export function toEntry(row: EntryRow, timeZone: string): FoodEntry {
  return {
    id: row.id,
    date: row.on_date,
    meal: mealOf(row, timeZone),
    name: row.name,
    serving: row.serving,
    grams: num(row.grams),
    cal: row.calories,
    protein: num(row.protein_g),
    carbs: num(row.carbs_g),
    fat: num(row.fat_g),
    fiber: num(row.fiber_g),
    sugar: num(row.sugar_g),
    foodKey: row.food_key,
    source: row.source,
    photoId: row.photo_id,
    eatenAt: row.eaten_at,
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function sumEntries(entries: Pick<FoodEntry, "cal" | "protein" | "carbs" | "fat" | "fiber" | "sugar">[]): Totals {
  const t = { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 };
  for (const e of entries) {
    t.cal += e.cal ?? 0;
    t.protein += e.protein ?? 0;
    t.carbs += e.carbs ?? 0;
    t.fat += e.fat ?? 0;
    t.fiber += e.fiber ?? 0;
    t.sugar += e.sugar ?? 0;
  }
  return { cal: Math.round(t.cal), protein: r1(t.protein), carbs: r1(t.carbs), fat: r1(t.fat), fiber: r1(t.fiber), sugar: r1(t.sugar) };
}

export function groupMeals(entries: FoodEntry[]): Record<Meal, FoodEntry[]> {
  const meals = { breakfast: [], lunch: [], dinner: [], snack: [] } as Record<Meal, FoodEntry[]>;
  for (const e of entries) meals[e.meal].push(e);
  return meals;
}

/** `userId` is only for the admin client (Claude's connector), which skips row-level security. */
type Db = SupabaseClient<Database>;

export async function loadGoals(supabase: Db, userId?: string): Promise<GoalSettings> {
  let query = supabase.from("profiles").select("calorie_goal, protein_goal, carbs_goal, fat_goal, body_weight_lb, food_plan");
  if (userId) query = query.eq("id", userId);
  const { data } = await query.maybeSingle();
  return {
    goals: {
      calories: data?.calorie_goal ?? null,
      protein: data?.protein_goal ?? null,
      carbs: data?.carbs_goal ?? null,
      fat: data?.fat_goal ?? null,
    },
    bodyWeightLb: num(data?.body_weight_lb),
    plan: (data?.food_plan as FoodPlan | null) ?? null,
  };
}

export async function loadFoodDay(supabase: Db, date: string, timeZone: string, userId?: string): Promise<FoodDay> {
  let query = supabase.from("food_entries").select(ENTRY_COLUMNS).eq("on_date", date);
  if (userId) query = query.eq("user_id", userId);
  const [{ data }, goals] = await Promise.all([query.order("eaten_at").order("created_at"), loadGoals(supabase, userId)]);
  const entries = (data ?? []).map((r) => toEntry(r, timeZone));
  return {
    date,
    entries,
    meals: groupMeals(entries),
    totals: sumEntries(entries),
    missing: entries.filter((e) => e.cal === null).length,
    ...goals,
  };
}

export type DayTotal = { date: string; cal: number; protein: number; logged: boolean };

/** Calories and protein per day for the last `days` days ending on `end` (days with nothing logged are 0). */
export function dailyTotals(rows: { on_date: string; calories: number | null; protein_g: number | string | null }[], end: string, days: number): DayTotal[] {
  const map = new Map<string, DayTotal>();
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(end, -i);
    map.set(d, { date: d, cal: 0, protein: 0, logged: false });
  }
  for (const r of rows) {
    const t = map.get(r.on_date);
    if (!t) continue;
    t.cal += r.calories ?? 0;
    t.protein = r1(t.protein + (num(r.protein_g) ?? 0));
    t.logged = true;
  }
  return [...map.values()];
}

export async function loadFoodTrend(supabase: Db, end: string, days = 14, userId?: string): Promise<DayTotal[]> {
  let query = supabase.from("food_entries").select("on_date, calories, protein_g").gte("on_date", addDays(end, -(days - 1))).lte("on_date", end);
  if (userId) query = query.eq("user_id", userId);
  const { data } = await query;
  return dailyTotals(data ?? [], end, days);
}

/** Average over the days something was logged (skipping `skip`, usually today since it isn't over). */
export function averageLogged(days: DayTotal[], skip?: string): { cal: number; protein: number } | null {
  const logged = days.filter((d) => d.logged && d.date !== skip);
  if (!logged.length) return null;
  return {
    cal: Math.round(logged.reduce((n, d) => n + d.cal, 0) / logged.length),
    protein: Math.round(logged.reduce((n, d) => n + d.protein, 0) / logged.length),
  };
}

/** "today", "yesterday", "2 days ago" or YYYY-MM-DD → a local date (default today). */
export function dayFromWords(words: string | undefined, today: string): string | null {
  const w = (words ?? "today").trim().toLowerCase();
  if (!w || w === "today" || w === "tonight" || w === "this morning") return today;
  if (w === "yesterday" || w === "last night") return addDays(today, -1);
  const ago = /^(\d+) days? ago$/.exec(w);
  if (ago) return addDays(today, -Number(ago[1]));
  if (/^\d{4}-\d{2}-\d{2}$/.test(w) && w <= today) return w;
  return null;
}
