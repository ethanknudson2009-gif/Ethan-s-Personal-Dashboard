/**
 * Finding a food anywhere we know about: foods you saved yourself first, then
 * our library (restaurants and everyday foods), then 13,000+ USDA foods.
 * Server-side only (it reads the database).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Food } from "./library";
import { FOOD_BY_KEY } from "./library";
import { foodWords, searchFoods } from "./match";
import { priced, type ReadMeal } from "./speech";
import { usdaToFood, type UsdaRow } from "./usda";

export type Origin = "mine" | "library" | "usda" | "off";

/** A food small enough to send to the phone: no alias lists. */
export type FoodChoice = Omit<Food, "aliases" | "brandNames"> & { origin: Origin };

export const choice = (f: Food, origin: Origin): FoodChoice => ({
  key: f.key,
  name: f.name,
  brand: f.brand,
  serving: f.serving,
  grams: f.grams,
  cal: f.cal,
  protein: f.protein,
  carbs: f.carbs,
  fat: f.fat,
  units: f.units,
  kind: f.kind,
  origin,
});

type MyFoodRow = Database["public"]["Tables"]["my_foods"]["Row"];

export function myFoodToFood(r: Pick<MyFoodRow, "id" | "name" | "aliases" | "serving" | "grams" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "brand">): Food {
  // No weight saved: treat one serving as 100 "units" so ×2, ×½ still work.
  const grams = r.grams ? Number(r.grams) : 100;
  return {
    key: `mine:${r.id}`,
    name: r.name,
    brand: r.brand,
    brandNames: [],
    aliases: r.aliases ?? [],
    serving: r.serving,
    grams,
    cal: r.calories,
    protein: Number(r.protein_g),
    carbs: Number(r.carbs_g),
    fat: Number(r.fat_g),
    units: {},
    kind: "meal",
  };
}

const MY_FOOD_COLUMNS = "id, name, aliases, serving, grams, calories, protein_g, carbs_g, fat_g, brand";

export async function searchUsda(supabase: SupabaseClient<Database>, q: string, limit = 12): Promise<Food[]> {
  if (!foodWords(q).length) return [];
  const { data } = await supabase.rpc("search_usda", { q, lim: limit });
  return ((data ?? []) as UsdaRow[]).map(usdaToFood);
}

/**
 * `userId`: only needed with the admin client (Claude's connector), which skips
 * row-level security, so we filter to that one person ourselves.
 */
type Db = SupabaseClient<Database>;

/** Saved foods whose name or nickname contains every word typed. */
async function searchMine(supabase: Db, q: string, userId?: string): Promise<Food[]> {
  const words = foodWords(q);
  if (!words.length) return [];
  let query = supabase.from("my_foods").select(MY_FOOD_COLUMNS);
  if (userId) query = query.eq("user_id", userId);
  const { data } = await query.order("name").limit(300);
  return (data ?? [])
    .map(myFoodToFood)
    .filter((f) => {
      const hay = foodWords([f.name, ...f.aliases, f.brand ?? ""].join(" ")).join(" ");
      return words.every((w) => hay.includes(w));
    })
    .slice(0, 6);
}

export async function searchEverything(supabase: Db, q: string, limit = 24, userId?: string): Promise<FoodChoice[]> {
  const [mine, usda] = await Promise.all([searchMine(supabase, q, userId), searchUsda(supabase, q, 12)]);
  const library = searchFoods(q, 14);
  const seen = new Set<string>();
  const out: FoodChoice[] = [];
  const add = (f: Food, origin: Origin) => {
    const k = f.name.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(choice(f, origin));
  };
  mine.forEach((f) => add(f, "mine"));
  library.forEach((f) => add(f, "library"));
  usda.forEach((f) => add(f, "usda"));
  return out.slice(0, limit);
}

/** Finds a food by its key: "mine:<id>", "usda:<id>" or a library key. */
export async function foodByKey(supabase: Db, key: string, userId?: string): Promise<Food | null> {
  if (key.startsWith("mine:")) {
    let query = supabase.from("my_foods").select(MY_FOOD_COLUMNS).eq("id", key.slice(5));
    if (userId) query = query.eq("user_id", userId);
    const { data } = await query.maybeSingle();
    return data ? myFoodToFood(data) : null;
  }
  if (key.startsWith("usda:")) {
    const id = Number(key.slice(5));
    if (!Number.isInteger(id)) return null;
    const { data } = await supabase.from("usda_foods").select("id, source, name, category, kcal, protein, carbs, fat, portions").eq("id", id).maybeSingle();
    return data ? usdaToFood(data as UsdaRow) : null;
  }
  return FOOD_BY_KEY.get(key) ?? null;
}

/**
 * After reading a sentence: anything our library didn't know gets one more
 * try in your saved foods and the USDA list, so fewer items need a number.
 */
export async function fillUnknowns(supabase: Db, read: ReadMeal, userId?: string): Promise<ReadMeal> {
  if (!read.unknown) return read;
  const items = await Promise.all(
    read.items.map(async (item) => {
      if (item.food || item.cal !== null) return item;
      const [mine] = await searchMine(supabase, item.name, userId);
      const found = mine ?? (await searchUsda(supabase, item.name, 1))[0];
      return found ? priced({ ...item, food: found, name: found.name, exact: false }, item.qty !== 1) : item;
    }),
  );
  const total = { cal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const i of items) {
    total.cal += i.cal ?? 0;
    total.protein += i.protein ?? 0;
    total.carbs += i.carbs ?? 0;
    total.fat += i.fat ?? 0;
  }
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return {
    ...read,
    items,
    total: { cal: total.cal, protein: read.saidProtein ?? r1(total.protein), carbs: r1(total.carbs), fat: r1(total.fat) },
    unknown: items.filter((i) => i.cal === null).length,
  };
}
