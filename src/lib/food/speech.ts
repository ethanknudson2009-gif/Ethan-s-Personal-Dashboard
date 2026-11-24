/**
 * Reading a meal from how people talk about it:
 *
 *   "for lunch I had a chicken bowl from chipotle and a large coke"
 *   "2 scrambled eggs, 3 slices of bacon and a glass of orange juice"
 *   "6 oz chicken breast with a cup of rice about 600 calories"
 *
 * → which meal, and one item per food with how much (2 eggs, 1 cup, 6 oz),
 * its grams and its calories, protein, carbs and fat from the library.
 *
 * How it reads: it walks the words left to right. At each word it first
 * asks the library for the longest food name starting there (so "mac and
 * cheese" and "peanut butter and jelly" stay one food), then reads numbers
 * ("2", "two", "half a", "1 1/2"), sizes ("large") and units ("cups",
 * "slices", "oz") that come before a food. Words it doesn't know become an
 * "unknown" item so nothing said is lost: those wait for a number from you
 * or from Claude.
 *
 * A restaurant named anywhere ("from chipotle", "mcdonalds") makes the
 * foods after it come from that menu ("fries" → McDonald's fries).
 * "about 600 calories" said for the whole meal wins over the estimate.
 */
import { macrosFor, type Food } from "./library";
import { brandsIn, foodWords, longestFoodAt, normalizeFood, stem, BRANDS } from "./match";

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];

export type FoodItem = {
  /** The words this item came from ("2 scrambled eggs"). */
  said: string;
  food: Food | null;
  /** The food's name, or what was said when it isn't in the library. */
  name: string;
  qty: number;
  unit: string | null;
  size: string | null;
  grams: number | null;
  /** How much, in words: "2 eggs", "1 cup", "1 medium". */
  serving: string;
  cal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  /** False when the food was found by a close spelling (shown as "did you mean"). */
  exact: boolean;
};

export type ReadMeal = {
  meal: Meal | null;
  items: FoodItem[];
  /** Calories said out loud for the whole thing ("about 600 calories"). */
  saidCalories: number | null;
  saidProtein: number | null;
  total: { cal: number; protein: number; carbs: number; fat: number };
  /** Items that still need numbers (not in the library). */
  unknown: number;
};

// ── Words ───────────────────────────────────────────────────────────────────

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, single: 1, double: 2, triple: 3, couple: 2, few: 3, several: 3, dozen: 12, half: 0.5,
  quarter: 0.25, third: 0.33, pair: 2,
};

/** Units of weight and volume that work for any food, in grams. */
const MASS: Record<string, number> = {
  g: 1, gram: 1, gm: 1, gr: 1, kg: 1000, kilo: 1000, kilogram: 1000, oz: 28.35, ounce: 28.35,
  lb: 453.6, pound: 453.6, ml: 1, milliliter: 1, l: 1000, liter: 1000, litre: 1000,
};

/** The other units people say, as the library spells them. */
const UNITS: Record<string, string> = {
  cup: "cup", c: "cup", tbsp: "tbsp", tablespoon: "tbsp", tbs: "tbsp", tsp: "tsp", teaspoon: "tsp",
  spoon: "tbsp", spoonful: "tbsp", slice: "slice", piece: "piece", pc: "piece", bowl: "bowl", plate: "plate",
  scoop: "scoop", can: "can", bottle: "bottle", glass: "glass", handful: "handful", serving: "serving",
  portion: "serving", packet: "packet", pack: "packet", bag: "bag", bar: "bar", box: "box", container: "container",
  stick: "stick", strip: "strip", link: "link", patty: "patty", fillet: "fillet", filet: "fillet", wedge: "wedge",
  shot: "shot", pump: "pump", splash: "splash", dollop: "dollop", order: "order", side: "side", mug: "mug",
  carton: "carton", pouch: "pouch", jar: "jar", sleeve: "sleeve", pint: "pint", quart: "quart", gallon: "gallon",
  cube: "cube", ring: "ring", square: "square", leg: "leg", wing: "wing", ear: "ear", head: "head",
  loaf: "loaf", pie: "pie", tub: "container", cookie: "cookie", floret: "floret", clove: "clove", sheet: "sheet",
  rib: "rib", rack: "full rack", footlong: "footlong",
};

const SIZES: Record<string, number> = {
  kid: 0.6, mini: 0.5, small: 0.75, regular: 1, medium: 1, large: 1.33, big: 1.33, huge: 1.6, jumbo: 1.6,
  giant: 1.6, xl: 1.6, tall: 0.75, grande: 1, venti: 1.33,
};

/** Words that carry no food: lead-ins, fillers, little words. */
const FILLER = new Set(
  (
    "i im just had have ate eat eaten eating drank drink drinking got grab grabbed ordered order made make some my " +
    "the of for about like around approximately roughly maybe probably prob today yesterday tonight this that morning " +
    "afternoon evening um uh so okay ok yo log logged it was is were its which also then from at on in to me we our " +
    "really pretty kind sort basically literally totally just like gonna going want wanted need needed bit little " +
    "lil ish each per as well too more another"
  )
    .split(" ")
    .map(stem),
);

const SEPARATORS = new Set(["and", "with", "plus", "also", "then", "w", "n", "add", "added"]);

const MEAL_WORDS: Record<string, Meal> = {
  breakfast: "breakfast", brunch: "breakfast", lunch: "lunch", dinner: "dinner", supper: "dinner",
  snack: "snack", dessert: "snack", midnight: "snack",
};

// ── Small helpers ───────────────────────────────────────────────────────────

/** "1 1/2" → "1.5", "1/2" → "0.5", "one and a half" → "1.5", "half a" → "0.5". */
function prepareNumbers(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d+)\s+(\d+)\/(\d+)/g, (_, w, n, d) => String(Number(w) + Number(n) / Number(d)))
    .replace(/(\d+)\/(\d+)/g, (_, n, d) => String(Math.round((Number(n) / Number(d)) * 100) / 100))
    .replace(/\b(\w+) and a half\b/g, (m, w) => {
      const n = /^\d+(?:\.\d+)?$/.test(w) ? Number(w) : NUMBER_WORDS[w];
      return n ? String(n + 0.5) : m;
    })
    // "half and half" (cream) and "quarter pounder" are foods, not amounts.
    .replace(/(?<!(?:and|&) )\b(?:a |one )?half (?!(?:and|&) half)(?:a |an |of an? |of )?/g, "0.5 ")
    .replace(/\b(?:a )?quarter (?!pounder)(?:of )?(?:a |an )?/g, "0.25 ")
    .replace(/\ba (?:couple|few|dozen)(?: of)?\b/g, (m) => (m.includes("couple") ? "2" : m.includes("few") ? "3" : "12"))
    .replace(/(\d)(?=(?:g|oz|lb|ml|kg)\b)/g, "$1 ")
    .replace(/[,;]+/g, " and ")
    .replace(/\bx(\d+)\b/g, "$1");
}

function asNumber(word: string): number | null {
  if (/^\d+(?:\.\d+)?$/.test(word)) return Number(word);
  return NUMBER_WORDS[word] ?? null;
}

/** "2 eggs" serving → 2 things of 25 g each, so "3 eggs" = 75 g. */
function countUnit(food: Food): { each: number; word: string } | null {
  // Only a plain count ("3 tenders", "2 slices"), not a combo ("4 fingers, fries, toast").
  if (food.serving.includes(",")) return null;
  const m = /^(\d+)\s+([a-z][a-z ]*)/i.exec(food.serving);
  if (!m) return null;
  const n = Number(m[1]);
  const word = m[2].split(/\s*[(,]/)[0].trim();
  if (n < 2 || /^(?:cups?|tbsp|tsp|oz|g|fl|lbs?|ml|pieces? \(|inch)/.test(word)) return null;
  return { each: food.grams / n, word };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function plural(word: string, n: number) {
  if (n <= 1 || /^(?:tbsp|tsp|oz|g|ml|lb|kg|l)$/.test(word)) return word;
  if (/(?:s|x|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

function nice(n: number) {
  return Number.isInteger(n) ? String(n) : n === 0.5 ? "½" : n === 0.25 ? "¼" : String(round1(n));
}

/** Grams and a label for `qty` `unit` (or size) of a food. */
export function amountOf(food: Food, qty: number, unit: string | null, size: string | null, counted = true): { grams: number; serving: string } {
  if (unit && MASS[unit]) {
    // Fluid ounces for drinks.
    // Ounces of a drink (or milk, anything poured into a glass) are fluid ounces.
    const fluid = food.kind === "drink" || "glass" in food.units;
    const per = unit === "oz" || unit === "ounce" ? (fluid ? 29.6 : 28.35) : MASS[unit];
    const short = unit === "ounce" ? "oz" : unit === "pound" ? "lb" : unit === "gram" || unit === "gm" || unit === "gr" ? "g" : unit;
    return { grams: qty * per, serving: `${nice(qty)} ${short}` };
  }
  if (unit) {
    const u = food.units[unit] ?? food.units[`${unit}s`];
    if (u) return { grams: qty * u, serving: `${nice(qty)} ${plural(unit, qty)}` };
    // The serving itself is in this unit ("1 bar", "1 cup", "1 slice").
    const s = new RegExp(`^(\\d+(?:\\.\\d+)?|1/2|1/4)\\s+${unit}`, "i").exec(food.serving);
    if (s) {
      const n = s[1] === "1/2" ? 0.5 : s[1] === "1/4" ? 0.25 : Number(s[1]);
      return { grams: (qty / n) * food.grams, serving: `${nice(qty)} ${plural(unit, qty)}` };
    }
    const count = countUnit(food);
    if (count && stem(count.word.split(" ").pop() ?? "") === unit) return { grams: qty * count.each, serving: `${nice(qty)} ${plural(unit, qty)}` };
    // Spoons and cups we can guess for anything.
    const guess = { tbsp: 15, tsp: 5, cup: food.kind === "drink" ? 240 : food.grams, glass: 240, bottle: 500, can: 355, mug: 350 }[unit];
    if (guess) return { grams: qty * guess, serving: `${nice(qty)} ${plural(unit, qty)}` };
    // Anything else ("order", "plate", "serving", "piece") = the normal serving.
    return { grams: qty * food.grams, serving: `${nice(qty)} ${plural(unit, qty)}` };
  }
  if (size) {
    const u = food.units[size];
    const label = SIZE_LABEL[size] ?? size;
    if (u) return { grams: qty * u, serving: qty === 1 ? label : `${nice(qty)} × ${label}` };
    const k = SIZES[size] ?? 1;
    return { grams: qty * food.grams * k, serving: `${qty === 1 ? "" : `${nice(qty)} × `}${label} (${food.serving})` };
  }
  // "3 tenders" when a serving is "3 tenders"; only when a number was said ("nuggets" alone = the whole serving).
  const count = counted ? countUnit(food) : null;
  if (count) return { grams: qty * count.each, serving: `${nice(qty)} ${qty === 1 ? count.word.replace(/s$/, "") : count.word}` };
  return { grams: qty * food.grams, serving: timesServing(food.serving, qty) };
}

const SIZE_LABEL: Record<string, string> = { xl: "extra large", kid: "kids size" };
const NO_PLURAL = new Set(["small", "medium", "large", "whole", "regular", "mini", "big", "jumbo", "half"]);

/** "1 large" × 2 → "2 large"; "1 burger" × 3 → "3 burgers"; "6 oz" × 2 → "2 × 6 oz". */
function timesServing(serving: string, qty: number): string {
  if (qty === 1) return serving;
  const m = /^1 ([a-z][a-z' -]*?)(\s*\(.*\))?$/i.exec(serving);
  if (m) {
    const words = m[1].split(" ");
    const last = words[words.length - 1];
    if (!NO_PLURAL.has(last.toLowerCase())) words[words.length - 1] = plural(last, qty);
    return `${nice(qty)} ${words.join(" ")}${m[2] ?? ""}`;
  }
  return `${nice(qty)} × ${serving}`;
}

/** Fill in an item's numbers from its food and amount. */
export function priced(item: Omit<FoodItem, "grams" | "serving" | "cal" | "protein" | "carbs" | "fat">, counted = true): FoodItem {
  if (!item.food) {
    return { ...item, grams: null, serving: item.qty === 1 ? "1 serving" : `${nice(item.qty)} servings`, cal: null, protein: null, carbs: null, fat: null };
  }
  const { grams, serving } = amountOf(item.food, item.qty, item.unit, item.size, counted);
  const m = macrosFor(item.food, grams);
  return { ...item, grams: round1(grams), serving, cal: m.cal, protein: m.protein, carbs: m.carbs, fat: m.fat };
}

/** Which meal fits a time of day (when nobody said). */
export function mealAt(hour: number): Meal {
  if (hour >= 4 && hour < 10.5) return "breakfast";
  if (hour >= 10.5 && hour < 15) return "lunch";
  if (hour >= 17 && hour < 21.5) return "dinner";
  return "snack";
}

// ── Reading a sentence ──────────────────────────────────────────────────────

export function readMeal(said: string): ReadMeal {
  let text = prepareNumbers(said);

  // Totals said out loud ("about 600 calories", "40 grams of protein").
  let saidCalories: number | null = null;
  let saidProtein: number | null = null;
  text = text.replace(/\b(?:it was |that was |was )?(?:about |around |like |roughly |maybe |approximately |~)?(\d+(?:\.\d+)?)\s*(?:k\s?cals?|calories|calorie|cals?)\b/g, (_, n) => {
    saidCalories = Math.round(Number(n));
    return " ";
  });
  text = text.replace(/\b(?:and |with )?(?:about |around |like )?(\d+(?:\.\d+)?)\s*(?:g|grams?)\s*(?:of\s+)?protein\b(?!\s*(?:powder|bar|shake|scoop))/g, (_, n) => {
    saidProtein = Number(n);
    return " ";
  });

  const words = foodWords(text);
  // One restaurant named anywhere in the sentence ("a chicken bowl from chipotle") counts from the start.
  const named = brandsIn(words);
  let brand: string | null = new Set(named).size === 1 ? named[0] : null;
  let meal: Meal | null = null;
  const items: FoodItem[] = [];

  // What has been said for the next food.
  let qty: number | null = null;
  let unit: string | null = null;
  let size: string | null = null;
  let start = 0;
  let unknown: string[] = [];
  let chunkHasFood = false;

  const flushUnknown = () => {
    // An amount said after the food ("chicken breast 6 oz", "rice 2 cups") belongs to it.
    const last = items[items.length - 1];
    if (!unknown.length && chunkHasFood && last?.food && (qty !== null || unit)) {
      items[items.length - 1] = priced({ ...last, qty: qty ?? 1, unit: unit ?? last.unit, size: size ?? last.size }, qty !== null);
    }
    if (unknown.length && !chunkHasFood) {
      const name = unknown.join(" ");
      items.push(priced({ said: name, food: null, name, qty: qty ?? 1, unit, size, exact: false }));
    }
    unknown = [];
    qty = null;
    unit = null;
    size = null;
    chunkHasFood = false;
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];

    // A restaurant on its own ("from chipotle", "mcdonalds"): later foods come from its menu.
    let isBrand = false;
    for (let n = Math.min(4, words.length - i); n >= 1; n--) {
      const b = BRANDS.get(words.slice(i, i + n).join(" "));
      if (!b) continue;
      const asFood = longestFoodAt(words, i, b);
      if (asFood && asFood.used > n) break; // "chick fil a sandwich" is a food
      brand = b;
      i += n - 1;
      isBrand = true;
      break;
    }
    if (isBrand) continue;

    // A food (the longest name that starts here).
    const hit = longestFoodAt(words, i, brand);
    if (hit && !(hit.used === 1 && (FILLER.has(w) || SEPARATORS.has(w) || MEAL_WORDS[w] || asNumber(w) !== null))) {
      // Words that weren't a food before this one in the same chunk are dropped ("homemade burrito").
      unknown = [];
      const said = words.slice(start, i + hit.used).join(" ");
      items.push(priced({ said, food: hit.food, name: hit.food.name, qty: qty ?? 1, unit, size, exact: hit.exact }, qty !== null));
      // A restaurant item sets the menu for what comes after ("chick fil a sandwich and fries").
      if (hit.food.brand) brand = hit.food.brand;
      chunkHasFood = true;
      qty = null;
      unit = null;
      size = null;
      i += hit.used - 1;
      start = i + 1;
      continue;
    }

    if (MEAL_WORDS[w]) {
      meal = MEAL_WORDS[w];
      if (!unknown.length) start = i + 1;
      continue;
    }
    if (w === "late" && words[i + 1] === "night") {
      meal = "snack";
      i++;
      start = i + 1;
      continue;
    }
    if (SEPARATORS.has(w)) {
      flushUnknown();
      start = i + 1;
      continue;
    }
    const n = asNumber(w);
    // "enchiladas, 2 of them" / "tacos x3": the number belongs to the food just said.
    const after = words.slice(i + 1, i + 3).join(" ");
    const last = items[items.length - 1];
    if (n !== null && last?.food && chunkHasFood && qty === null && (/^(?:of them|of those|of em|of that)/.test(after) || i === words.length - 1 || SEPARATORS.has(words[i + 1]))) {
      items[items.length - 1] = priced({ ...last, qty: n }, true);
      if (/^of /.test(after)) i += 2;
      continue;
    }
    if (n !== null && !unknown.length) {
      // "2 6 inch subs" → keep the first; "1 0.5" → multiply.
      qty = qty === null ? n : qty * n;
      continue;
    }
    if (w === "extra" && (words[i + 1] === "large" || words[i + 1] === "big") && !unknown.length) {
      size = "xl";
      i++;
      continue;
    }
    if (SIZES[w] && !unknown.length) {
      size = w;
      continue;
    }
    if ((MASS[w] || UNITS[w]) && (qty !== null || !unknown.length)) {
      // "8 oz glass of milk": the weight wins over the container.
      if (!(unit && MASS[unit] && !MASS[w])) unit = MASS[w] ? w : UNITS[w];
      if (words[i + 1] === "of") i++;
      continue;
    }
    if (FILLER.has(w)) {
      if (!unknown.length) start = i + 1;
      continue;
    }
    // Not a food we know: keep the words.
    unknown.push(w);
  }
  flushUnknown();

  // A total said out loud: share it out over the items by their estimates.
  if (saidCalories !== null && items.length) {
    const known = items.filter((it) => it.cal !== null);
    const estimate = known.reduce((s, it) => s + (it.cal ?? 0), 0);
    if (items.length === 1 && items[0].cal === null) {
      items[0] = { ...items[0], cal: saidCalories };
    } else if (known.length === items.length && estimate > 0) {
      const k = saidCalories / estimate;
      for (let j = 0; j < items.length; j++) {
        const it = items[j];
        items[j] = { ...it, cal: Math.round((it.cal ?? 0) * k), protein: round1((it.protein ?? 0) * k), carbs: round1((it.carbs ?? 0) * k), fat: round1((it.fat ?? 0) * k) };
      }
    } else {
      // Some items unknown: they get whatever the known ones don't cover.
      const rest = Math.max(0, saidCalories - estimate);
      const unknownItems = items.filter((it) => it.cal === null);
      for (const it of unknownItems) it.cal = Math.round(rest / unknownItems.length);
    }
  } else if (saidCalories !== null && !items.length) {
    items.push({ said: said.trim(), food: null, name: "Food", qty: 1, unit: null, size: null, grams: null, serving: "1 serving", cal: saidCalories, protein: saidProtein, carbs: null, fat: null, exact: false });
  }
  if (saidProtein !== null && items.length === 1) items[0] = { ...items[0], protein: saidProtein };

  const total = { cal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const it of items) {
    total.cal += it.cal ?? 0;
    total.protein += it.protein ?? 0;
    total.carbs += it.carbs ?? 0;
    total.fat += it.fat ?? 0;
  }
  total.protein = round1(total.protein);
  total.carbs = round1(total.carbs);
  total.fat = round1(total.fat);
  if (saidProtein !== null) total.protein = saidProtein;
  return { meal, items, saidCalories, saidProtein, total, unknown: items.filter((it) => it.cal === null).length };
}

/** Does this text name any food we know? (So the capture parser can tell food talk apart.) */
export function mentionsFood(text: string): boolean {
  const words = foodWords(text);
  for (let i = 0; i < words.length; i++) {
    const hit = longestFoodAt(words, i);
    if (hit && hit.exact && (hit.used > 1 || words[i].length > 3)) return true;
  }
  return false;
}

export { normalizeFood, brandsIn };
