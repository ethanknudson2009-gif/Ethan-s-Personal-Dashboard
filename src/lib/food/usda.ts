/**
 * USDA foods (from the usda_foods table) turned into the same shape as our
 * own library foods, so amounts ("2 cups", "6 oz") and macros work the same.
 * Food data from USDA FoodData Central (public domain).
 */
import type { Food, FoodKind } from "./library";
import { stem } from "./match";

export type UsdaRow = {
  id: number;
  source: string;
  name: string;
  category: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  sugar?: number | null;
  portions: unknown;
};

export const USDA_CREDIT = "Food data from USDA FoodData Central";

/** "Chicken, broilers or fryers, breast, meat only, cooked, roasted" → "Chicken breast, roasted"-ish, but never wrong: we keep USDA's words, just tidier. */
export function tidyName(name: string): string {
  return name
    .replace(/\b(?:NFS|NS as to [^,]+|broilers or fryers|meat only|from fast food)\b,?\s*/gi, (m) => (/fast food/i.test(m) ? "(fast food) " : ""))
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*,/g, ",")
    .replace(/[,\s]+$/, "")
    .trim();
}

function portionsOf(row: UsdaRow): [string, number][] {
  const list = Array.isArray(row.portions) ? (row.portions as unknown[]) : [];
  return list
    .filter((p): p is [string, number] => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "number" && p[1] > 0)
    .map(([l, g]) => [l.trim(), g]);
}

/** The serving to start with: USDA's "typical" portion if there is one, else the first, else 100 g. */
function mainPortion(portions: [string, number][]): [string, number] {
  const typical = portions.find(([l]) => /quantity not specified/i.test(l));
  if (typical) return ["1 serving", typical[1]];
  return portions[0] ?? ["100 g", 100];
}

/** Unit names from portion labels: "1 cup, chopped" → cup; "1 large" → large; "1 slice" → slice. */
function unitsFrom(portions: [string, number][]): Record<string, number> {
  const units: Record<string, number> = {};
  for (const [label, g] of portions) {
    const m = /^(\d+(?:\.\d+)?)\s+([a-z]+(?: [a-z]+)?)/i.exec(label);
    if (!m) continue;
    const n = Number(m[1]) || 1;
    const words = m[2].toLowerCase().split(" ");
    const word = stem(words[0] === "fl" && words[1] === "oz" ? "floz" : words[0]);
    const key = word === "floz" ? "fl oz" : word === "tablespoon" ? "tbsp" : word === "teaspoon" ? "tsp" : word;
    if (!(key in units)) units[key] = Math.round((g / n) * 10) / 10;
  }
  return units;
}

function kindOf(row: UsdaRow): FoodKind {
  const c = (row.category ?? "").toLowerCase();
  if (/beverage|juice|coffee|tea|soda|water|drink/.test(c)) return "drink";
  if (/dairy|milk|cheese|yogurt|egg/.test(c)) return "dairy";
  if (/fruit/.test(c)) return "fruit";
  if (/vegetable/.test(c)) return "vegetable";
  if (/legume|nut|seed|bean/.test(c)) return "legume";
  if (/cereal|grain|bread|pasta|rice|baked/.test(c)) return "grain";
  if (/sweet|candy|dessert|cookie|cake|snack|chip/.test(c)) return "snack";
  if (/fat|oil|sauce|condiment|dressing|spice/.test(c)) return "condiment";
  if (/beef|pork|poultry|chicken|fish|seafood|meat|lamb|sausage/.test(c)) return "protein";
  return "meal";
}

export function usdaToFood(row: UsdaRow): Food {
  const portions = portionsOf(row);
  const [serving, grams] = mainPortion(portions);
  const k = grams / 100;
  return {
    key: `usda:${row.id}`,
    name: tidyName(row.name),
    brand: null,
    brandNames: [],
    aliases: [],
    serving,
    grams,
    cal: Math.round(Number(row.kcal) * k),
    protein: Math.round(Number(row.protein) * k * 10) / 10,
    carbs: Math.round(Number(row.carbs) * k * 10) / 10,
    fat: Math.round(Number(row.fat) * k * 10) / 10,
    units: unitsFrom(portions),
    kind: kindOf(row),
  };
}
