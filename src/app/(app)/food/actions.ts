"use server";

/**
 * Everything the Food page can change: adding foods (from search, talk, a
 * photo or a barcode), fixing or resizing them, undo, copying a meal, goals,
 * meal photos for Claude, and your own saved foods.
 */
import { refresh } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { loadSettings } from "@/lib/profile";
import { toLocalDate, zonedParts } from "@/lib/time";
import { ENTRY_COLUMNS, toEntry, type FoodEntry } from "@/lib/food/day";
import { suggestGoals, type FoodGoals } from "@/lib/food/goals";
import { choice, fillUnknowns, myFoodToFood, searchEverything, type FoodChoice } from "@/lib/food/search";
import { mealAt, readMeal, type FoodItem, type Meal, MEALS } from "@/lib/food/speech";
import { scaleNumbers, scaleServing } from "@/lib/food/scale";
import { withBrand } from "@/lib/food/portion";
import { lookupBarcode } from "@/lib/food/off";
import { barcodeVariants, normalizeBarcode } from "@/lib/food/barcode";
import { FOOD_BY_KEY } from "@/lib/food/library";

type Fail = { ok: false; error: string };
type Ok<T = object> = { ok: true } & T;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const meal = z.enum(MEALS as [Meal, ...Meal[]]);
const macro = (max: number) => z.number().min(0).max(max).nullable().optional();

const itemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  serving: z.string().trim().max(60).nullable().optional(),
  grams: macro(20000),
  cal: z.number().int().min(0).max(10000).nullable(),
  protein: macro(1000),
  carbs: macro(2000),
  fat: macro(2000),
  fiber: macro(500),
  sugar: macro(2000),
  foodKey: z.string().max(120).nullable().optional(),
});
export type NewFood = z.input<typeof itemSchema>;

const addSchema = z.object({
  date: date.optional(),
  meal,
  items: z.array(itemSchema).min(1).max(30),
  source: z.enum(["manual", "voice", "photo", "barcode", "library", "claude", "copy"]),
  photoId: z.string().uuid().nullable().optional(),
});

const r1 = (n: number | null | undefined) => (n === null || n === undefined ? null : Math.round(n * 10) / 10);

async function today() {
  const supabase = await createClient();
  const { timeZone } = await loadSettings(supabase);
  return { supabase, timeZone, today: toLocalDate(new Date(), timeZone) };
}

/** Adds one or more foods to a meal. Returns the new ids (for undo). */
export async function addFoodsAction(input: z.input<typeof addSchema>): Promise<Ok<{ ids: string[] }> | Fail> {
  const p = addSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Something about that food didn't look right" };
  const { supabase, today: now } = await today();
  const on = p.data.date ?? now;
  const { data, error } = await supabase
    .from("food_entries")
    .insert(
      p.data.items.map((i) => ({
        on_date: on,
        meal: p.data.meal,
        name: i.name,
        serving: i.serving || null,
        grams: r1(i.grams),
        calories: i.cal,
        protein_g: r1(i.protein),
        carbs_g: r1(i.carbs),
        fat_g: r1(i.fat),
        fiber_g: r1(i.fiber),
        sugar_g: r1(i.sugar),
        food_key: i.foodKey || null,
        source: p.data.source,
        photo_id: p.data.photoId ?? null,
      })),
    )
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (p.data.photoId) await supabase.from("food_photos").update({ status: "logged" }).eq("id", p.data.photoId);
  refresh();
  return { ok: true, ids: (data ?? []).map((r) => r.id) };
}

const editSchema = itemSchema.partial().extend({ meal: meal.optional(), date: date.optional() });

/** Fixes a logged food (name, numbers, meal, day). */
export async function updateFoodAction(id: string, input: z.input<typeof editSchema>): Promise<Ok | Fail> {
  const p = editSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Check the numbers" };
  const e = p.data;
  const patch: Database["public"]["Tables"]["food_entries"]["Update"] = {};
  if (e.name !== undefined) patch.name = e.name;
  if (e.serving !== undefined) patch.serving = e.serving || null;
  if (e.grams !== undefined) patch.grams = r1(e.grams);
  if (e.cal !== undefined) patch.calories = e.cal;
  if (e.protein !== undefined) patch.protein_g = r1(e.protein);
  if (e.carbs !== undefined) patch.carbs_g = r1(e.carbs);
  if (e.fat !== undefined) patch.fat_g = r1(e.fat);
  if (e.meal !== undefined) patch.meal = e.meal;
  if (e.date !== undefined) patch.on_date = e.date;
  if (!Object.keys(patch).length) return { ok: true };
  const supabase = await createClient();
  const { error } = await supabase.from("food_entries").update(patch).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** ×½, ×1.5, ×2: resizes the serving and every number together. */
export async function scaleFoodAction(id: string, k: number): Promise<Ok | Fail> {
  if (!(k > 0 && k <= 10)) return { ok: false, error: "Pick a size between 0 and 10×" };
  const supabase = await createClient();
  const { timeZone } = await loadSettings(supabase);
  const { data } = await supabase.from("food_entries").select(ENTRY_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return { ok: false, error: "That food is gone" };
  const e = toEntry(data, timeZone);
  const n = scaleNumbers(e, k);
  const { error } = await supabase
    .from("food_entries")
    .update({
      serving: scaleServing(e.serving, k),
      grams: n.grams,
      calories: n.cal,
      protein_g: n.protein,
      carbs_g: n.carbs,
      fat_g: n.fat,
      fiber_g: n.fiber,
      sugar_g: n.sugar,
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** Removes foods and hands back what they were, so Undo can put them back exactly. */
export async function deleteFoodsAction(ids: string[]): Promise<Ok<{ removed: FoodEntry[] }> | Fail> {
  if (!ids.length || ids.length > 60) return { ok: false, error: "Nothing to remove" };
  const supabase = await createClient();
  const { timeZone } = await loadSettings(supabase);
  const { data } = await supabase.from("food_entries").select(ENTRY_COLUMNS).in("id", ids);
  const { error } = await supabase.from("food_entries").delete().in("id", ids);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, removed: (data ?? []).map((r) => toEntry(r, timeZone)) };
}

const restoreSchema = z.array(
  itemSchema.extend({ date, meal, source: z.string().max(20), eatenAt: z.string().max(40), photoId: z.string().uuid().nullable() }),
);

export async function restoreFoodsAction(entries: FoodEntry[]): Promise<Ok | Fail> {
  const p = restoreSchema.safeParse(entries);
  if (!p.success || !p.data.length) return { ok: false, error: "Couldn't undo that" };
  const supabase = await createClient();
  const { error } = await supabase.from("food_entries").insert(
    p.data.map((e) => ({
      on_date: e.date,
      meal: e.meal,
      name: e.name,
      serving: e.serving ?? null,
      grams: e.grams ?? null,
      calories: e.cal,
      protein_g: e.protein ?? null,
      carbs_g: e.carbs ?? null,
      fat_g: e.fat ?? null,
      fiber_g: e.fiber ?? null,
      sugar_g: e.sugar ?? null,
      food_key: e.foodKey ?? null,
      source: ["manual", "voice", "photo", "barcode", "library", "claude", "copy"].includes(e.source) ? e.source : "manual",
      photo_id: e.photoId,
      eaten_at: e.eatenAt,
    })),
  );
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

const copySchema = z.object({ from: date, to: date, meal: meal.optional(), toMeal: meal.optional() });

/** "Same breakfast as yesterday": copies a meal (or the whole day) onto another day. */
export async function copyFoodsAction(input: z.input<typeof copySchema>): Promise<Ok<{ ids: string[]; count: number }> | Fail> {
  const p = copySchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Pick a day" };
  const supabase = await createClient();
  const { timeZone } = await loadSettings(supabase);
  const { data } = await supabase.from("food_entries").select(ENTRY_COLUMNS).eq("on_date", p.data.from).order("eaten_at");
  const rows = (data ?? []).map((r) => toEntry(r, timeZone)).filter((e) => !p.data.meal || e.meal === p.data.meal);
  if (!rows.length) return { ok: false, error: p.data.meal ? `No ${p.data.meal} logged that day` : "Nothing logged that day" };
  const { data: added, error } = await supabase
    .from("food_entries")
    .insert(
      rows.map((e) => ({
        on_date: p.data.to,
        meal: p.data.toMeal ?? e.meal,
        name: e.name,
        serving: e.serving,
        grams: e.grams,
        calories: e.cal,
        protein_g: e.protein,
        carbs_g: e.carbs,
        fat_g: e.fat,
        fiber_g: e.fiber,
        sugar_g: e.sugar,
        food_key: e.foodKey,
        source: "copy",
      })),
    )
    .select("id");
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, ids: (added ?? []).map((r) => r.id), count: rows.length };
}

const goalSchema = z.object({
  calories: z.number().int().min(500).max(10000).nullable(),
  protein: z.number().int().min(10).max(500).nullable(),
  carbs: z.number().int().min(10).max(1500).nullable(),
  fat: z.number().int().min(10).max(500).nullable(),
  bodyWeightLb: z.number().min(60).max(600).nullable(),
  plan: z.enum(["cut", "maintain", "bulk"]).nullable(),
});

export async function setFoodGoalsAction(input: z.input<typeof goalSchema>): Promise<Ok | Fail> {
  const p = goalSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.path[0] === "calories" ? "Calories: 500 to 10,000" : "Check the numbers" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const g = p.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      calorie_goal: g.calories,
      protein_goal: g.protein,
      carbs_goal: g.carbs,
      fat_goal: g.fat,
      body_weight_lb: g.bodyWeightLb,
      food_plan: g.plan,
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** Suggested goals for a weight and plan (uses how many days you trained in the last 4 weeks). */
export async function suggestGoalsAction(bodyWeightLb: number, plan: "cut" | "maintain" | "bulk"): Promise<Ok<{ goals: FoodGoals }> | Fail> {
  if (!(bodyWeightLb >= 60 && bodyWeightLb <= 600)) return { ok: false, error: "Weight: 60 to 600 lb" };
  const supabase = await createClient();
  const since = new Date(Date.now() - 28 * 86400000).toISOString();
  const { data } = await supabase.from("workouts").select("started_at").gte("started_at", since).is("deleted_at", null).eq("skipped", false);
  const days = new Set((data ?? []).map((w) => w.started_at.slice(0, 10))).size;
  return { ok: true, goals: suggestGoals(bodyWeightLb, plan, Math.round(days / 4)) };
}

/** The foods a photo was recognized as (library keys from the on-phone model), in the same order. */
export async function libraryFoodsAction(keys: string[]): Promise<FoodChoice[]> {
  return keys
    .slice(0, 12)
    .map((k) => FOOD_BY_KEY.get(String(k)))
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .map((f) => choice(f, "library"));
}

/** Search box: your foods, our library, then USDA. */
export async function searchFoodsAction(q: string): Promise<FoodChoice[]> {
  const query = q.trim().slice(0, 80);
  if (query.length < 2) return [];
  const supabase = await createClient();
  return searchEverything(supabase, query);
}

export type ReadItem = Omit<FoodItem, "food"> & { food: FoodChoice | null };
export type ReadResult = { meal: Meal | null; items: ReadItem[]; total: { cal: number; protein: number; carbs: number; fat: number }; unknown: number };

/** "2 eggs, toast and an oj": reads it into foods with numbers, for you to check before saving. */
export async function readMealAction(text: string): Promise<ReadResult> {
  const supabase = await createClient();
  const read = await fillUnknowns(supabase, readMeal(text.slice(0, 600)));
  return {
    meal: read.meal,
    total: read.total,
    unknown: read.unknown,
    items: read.items.map((i) => ({ ...i, name: i.food ? withBrand(i.name, i.food.brand) : i.name, food: i.food ? choice(i.food, i.food.key.startsWith("usda:") ? "usda" : i.food.key.startsWith("mine:") ? "mine" : "library") : null })),
  };
}

// ── Meal photos: taken here, Claude reads them through the connector ──

const photoSchema = z.object({ path: z.string().max(300), date: date.optional(), meal: meal.nullable(), note: z.string().trim().max(300).nullable() });

export async function savePhotoAction(input: z.input<typeof photoSchema>): Promise<Ok<{ id: string }> | Fail> {
  const p = photoSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Couldn't save that photo" };
  const { supabase, today: now } = await today();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !p.data.path.startsWith(`${user.id}/food/`)) return { ok: false, error: "That photo isn't yours" };
  const { data, error } = await supabase
    .from("food_photos")
    .insert({ storage_path: p.data.path, on_date: p.data.date ?? now, meal: p.data.meal, note: p.data.note || null })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, id: data.id };
}

/** Not logging this photo after all (the picture is deleted too). */
export async function dismissPhotoAction(id: string): Promise<Ok | Fail> {
  const supabase = await createClient();
  const { data } = await supabase.from("food_photos").select("storage_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("food_photos").update({ status: "dismissed" }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  if (data) await supabase.storage.from("user-files").remove([data.storage_path]);
  refresh();
  return { ok: true };
}

// ── Your own foods (recipes, shakes, barcodes) ──

const myFoodSchema = z.object({
  name: z.string().trim().min(1).max(120),
  serving: z.string().trim().min(1).max(60),
  grams: z.number().min(0).max(20000).nullable(),
  calories: z.number().int().min(0).max(10000),
  protein: z.number().min(0).max(1000),
  carbs: z.number().min(0).max(2000),
  fat: z.number().min(0).max(2000),
  barcode: z.string().regex(/^\d{6,14}$/).nullable().optional(),
  brand: z.string().trim().max(80).nullable().optional(),
});
export type NewMyFood = z.input<typeof myFoodSchema>;

export async function saveMyFoodAction(input: NewMyFood): Promise<Ok<{ id: string }> | Fail> {
  const p = myFoodSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Give it a name and calories" };
  const f = p.data;
  const supabase = await createClient();
  const row = {
    name: f.name,
    serving: f.serving,
    grams: r1(f.grams),
    calories: f.calories,
    protein_g: r1(f.protein) ?? 0,
    carbs_g: r1(f.carbs) ?? 0,
    fat_g: r1(f.fat) ?? 0,
    barcode: f.barcode ? normalizeBarcode(f.barcode) : null,
    brand: f.brand || null,
  };
  const { data, error } = f.barcode
    ? await supabase.from("my_foods").upsert(row, { onConflict: "user_id,barcode" }).select("id").single()
    : await supabase.from("my_foods").insert(row).select("id").single();
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, id: data.id };
}

export async function deleteMyFoodAction(id: string): Promise<Ok | Fail> {
  const supabase = await createClient();
  const { error } = await supabase.from("my_foods").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

const spokenSchema = z.object({
  said: z.string().trim().min(1).max(600),
  fallback: z.object({ name: z.string().trim().min(1).max(120), calories: z.number().int().min(0).max(10000).nullable(), proteinG: z.number().min(0).max(1000).nullable() }),
});

/**
 * A meal said out loud in the + sheet or the Inbox ("2 eggs, toast and an oj"):
 * every food is saved with its own amount and macros. If no food is recognized,
 * it's saved as one line with whatever numbers were said.
 */
export async function logSpokenFoodAction(input: z.input<typeof spokenSchema>): Promise<Ok<{ summary: string; ids: string[] }> | Fail> {
  const p = spokenSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Say what you ate" };
  const { supabase, timeZone } = await today();
  const read = await fillUnknowns(supabase, readMeal(p.data.said));
  const { hour, minute } = zonedParts(new Date(), timeZone);
  const meal = read.meal ?? mealAt(hour + minute / 60);
  const useItems = read.items.some((i) => i.food);
  const items: NewFood[] = useItems
    ? read.items.map((i) => ({ name: i.food ? withBrand(i.name, i.food.brand) : i.name, serving: i.serving, grams: i.grams, cal: i.cal, protein: i.protein, carbs: i.carbs, fat: i.fat, foodKey: i.food?.key ?? null }))
    : [{ name: p.data.fallback.name, cal: p.data.fallback.calories, protein: p.data.fallback.proteinG }];
  const r = await addFoodsAction({ meal, items, source: "voice" });
  if (!r.ok) return r;
  const cal = items.reduce((n, i) => n + (i.cal ?? 0), 0);
  const what = items.length === 1 ? items[0].name : `${items.length} foods`;
  return { ok: true, ids: r.ids, summary: `${what}${cal ? ` · ${cal.toLocaleString()} cal` : ""}` };
}

/**
 * A barcode: the food you saved with it first (your numbers win), else
 * Open Food Facts. `name` is the product's name even when it has no
 * calories listed, so the "add it once" form can start with it.
 */
export async function findBarcodeAction(code: string): Promise<{ food: FoodChoice | null; name: string | null }> {
  const c = code.replace(/\D/g, "");
  if (!/^\d{6,14}$/.test(c)) return { food: null, name: null };
  const supabase = await createClient();
  // Saved under any spelling of the same code (UPC-A, EAN-13, a can's short UPC-E).
  const { data } = await supabase
    .from("my_foods")
    .select("id, name, aliases, serving, grams, calories, protein_g, carbs_g, fat_g, brand")
    .in("barcode", barcodeVariants(c))
    .limit(1)
    .maybeSingle();
  if (data) return { food: choice(myFoodToFood(data), "mine"), name: data.name };
  const norm = normalizeBarcode(c);
  let off = await lookupBarcode(norm);
  if (!off.food && !off.name && norm !== c) off = await lookupBarcode(c);
  return { food: off.food ? choice(off.food, "off") : null, name: off.name };
}
