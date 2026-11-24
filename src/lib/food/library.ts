/**
 * The food library: every food the dashboard knows, with calories and macros
 * for one normal serving and the size of other servings (a slice, a cup, an oz).
 *
 * Our own list (numbers are typical values, the kind on a nutrition label or in
 * public nutrition tables; restaurant items use the chains' published
 * averages). Kept as short text lines in `data/*.ts` so it's easy to read and
 * add to. One line per food:
 *
 *   Name | aliases, more aliases | serving | grams | cal protein carbs fat | unit=grams unit=grams
 *
 *   Egg | eggs, whole egg | 1 large | 50 | 72 6.3 0.4 4.8 | yolk=17 white=33
 *
 * "2 eggs" = 2 servings; "100 g of egg", "a cup of rice", "6 oz chicken" use
 * the grams. A line starting with "#" names the brand for the lines under it
 * ("# McDonald's | mcdonalds, mcd").
 */
import { DATA } from "./data";

export type FoodKind =
  | "protein"
  | "dairy"
  | "grain"
  | "fruit"
  | "vegetable"
  | "legume"
  | "snack"
  | "sweet"
  | "drink"
  | "condiment"
  | "meal"
  | "restaurant"
  | "supplement";

export type Food = {
  /** Stable id: the name in lowercase ("mcdonalds big mac"). */
  key: string;
  name: string;
  brand: string | null;
  /** The chain and its other names ("McDonald's", "mcdonalds", "mcd"). */
  brandNames: string[];
  aliases: string[];
  /** One normal serving: "1 large", "1 cup", "1 burger". */
  serving: string;
  grams: number;
  cal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Other serving sizes in grams ("slice" → 28, "cup" → 158). */
  units: Record<string, number>;
  kind: FoodKind;
};

/** Per-food numbers for any amount. */
export type Macros = { cal: number; protein: number; carbs: number; fat: number };

function parseLine(line: string, kind: FoodKind, brand: string | null, brandAliases: string[]): Food {
  const parts = line.split("|").map((s) => s.trim());
  if (parts.length < 5) throw new Error(`Food line needs 5 parts: ${line}`);
  const [name, aliasText, serving, gramsText, macroText, unitText = ""] = parts;
  const nums = macroText.split(/\s+/).map(Number);
  if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) throw new Error(`Bad macros: ${line}`);
  const grams = Number(gramsText);
  if (!Number.isFinite(grams) || grams <= 0) throw new Error(`Bad grams: ${line}`);
  const units: Record<string, number> = {};
  for (const u of unitText.split(/\s+/).filter(Boolean)) {
    const [k, v] = u.split("=");
    if (!k || !Number.isFinite(Number(v))) throw new Error(`Bad unit "${u}": ${line}`);
    units[k.replace(/_/g, " ")] = Number(v);
  }
  const aliases = aliasText ? aliasText.split(",").map((a) => a.trim()).filter(Boolean) : [];
  // "Big Mac" from McDonald's is also "mcdonalds big mac", "mcd big mac".
  const branded = brand ? [brand, ...brandAliases].flatMap((b) => [name, ...aliases].map((n) => `${b} ${n}`)) : [];
  const full = brand ? `${brand} ${name}` : name;
  return {
    key: full.toLowerCase(),
    name,
    brand,
    brandNames: brand ? [brand, ...brandAliases] : [],
    aliases: [...aliases, ...branded],
    serving,
    grams,
    cal: nums[0],
    protein: nums[1],
    carbs: nums[2],
    fat: nums[3],
    units,
    kind,
  };
}

function build(): Food[] {
  const out: Food[] = [];
  for (const [kind, text] of DATA) {
    let brand: string | null = null;
    let brandAliases: string[] = [];
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("//")) continue;
      if (line.startsWith("#")) {
        const [b, a = ""] = line.slice(1).split("|").map((s) => s.trim());
        brand = b || null;
        brandAliases = a.split(",").map((s) => s.trim()).filter(Boolean);
        continue;
      }
      out.push(parseLine(line, kind, brand, brandAliases));
    }
  }
  return out;
}

export const FOODS: Food[] = build();
export const FOOD_BY_KEY = new Map(FOODS.map((f) => [f.key, f]));

/** Calories and macros for `grams` of a food (rounded the way labels are). */
export function macrosFor(food: Pick<Food, "grams" | "cal" | "protein" | "carbs" | "fat">, grams: number): Macros {
  const k = grams / food.grams;
  return {
    cal: Math.round(food.cal * k),
    protein: Math.round(food.protein * k * 10) / 10,
    carbs: Math.round(food.carbs * k * 10) / 10,
    fat: Math.round(food.fat * k * 10) / 10,
  };
}
