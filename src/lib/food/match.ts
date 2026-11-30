/**
 * Finding foods in the library from whatever someone typed or said:
 * "2 scrambled eggs", "chickfila nuggets", "a big mac", "stawberries".
 *
 * Every name and alias is boiled down the same way (lowercase, no
 * punctuation, plurals made singular) so "Fries", "fry" and "french fries"
 * meet in the middle. Then:
 *   - lookupPhrase: the food a whole phrase names (exact, then close spelling)
 *   - longestFoodAt: the longest food name starting at a word (for sentences:
 *     "mac and cheese" stays one food instead of "mac" + "cheese")
 *   - searchFoods: a ranked list for the search box
 *
 * When two foods share a name, a plain food beats a restaurant item ("fries"
 * is French fries), unless that restaurant was named ("chick fil a ... fries").
 */
import { FOODS, type Food } from "./library";

// ── Boiling words down ──────────────────────────────────────────────────────

/** One word, singular: "fries" → "fry", "cookies" → "cooky", "tomatoes" → "tomato". */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith("ie")) return `${w.slice(0, -2)}y`;
  if (/(?:ches|shes|sses|xes|oes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(?:ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Text → its words as said (lowercase, no punctuation, plurals kept): "Eggs & toast" → ["eggs", "and", "toast"]. */
export function plainWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9.%]+/g, " ")
    .replace(/(?<!\d)\.|\.(?!\d)/g, " ")
    .split(" ")
    .filter(Boolean);
}

/** Text → its words, lowercase, singular, no punctuation ("Chick-fil-A's" → ["chick", "fil", "a"]). Same positions as plainWords. */
export function foodWords(text: string): string[] {
  return plainWords(text).map(stem);
}

export function normalizeFood(text: string): string {
  return foodWords(text).join(" ");
}

// ── The index ───────────────────────────────────────────────────────────────

type Entry = {
  food: Food;
  /** This phrase is the food's own name (not an alias). */
  isName: boolean;
  /** Said without the restaurant's name ("big mac" for McDonald's Big Mac). */
  plainBranded: boolean;
  /** Starts with a container ("glass of milk"): sentences read the amount instead. */
  container: boolean;
  order: number;
};

const CONTAINER = /^(?:bowl|glass|cup|slice|piece|scoop|can|bottle|bag|box|stick|carton|pint|plate|side|order|spoon) of /;
/**
 * Everyday words that are also some chain's item name ("Bowl" at Panda,
 * "Chips" at Chipotle): those only count as the chain's item when the chain
 * was named.
 */
const EVERYDAY = new Set(
  "bowl plate side order box bag tray combo meal cup glass sauce dip chip rice bean cheese queso ranch chicken steak sandwich burger fry tender wing nugget salad shake coffee latte tea lemonade cookie biscuit waffle hashbrown pretzel".split(" "),
);

const SIZE_WORDS = new Set("small medium large regular kid kids grande tall venti big double single".split(" "));

/** Leave out chain items named with an everyday word unless that chain was named. */
function usable(entries: Entry[] | undefined, phrase: string, brand?: string | null): Entry[] {
  if (!entries) return [];
  const everyday = phrase.split(" ").every((w) => EVERYDAY.has(w) || SIZE_WORDS.has(w));
  return entries.filter((e) => !e.container && !(e.plainBranded && everyday && e.food.brand !== brand));
}

/** Size words on the end of a menu name ("Caramel Frappuccino grande") that people leave off. */
const SIZE_END = / (?:grande|tall|venti|small|medium|large|regular|cup)$/;

const INDEX = new Map<string, Entry[]>();
/** Each food's brand names, boiled down ("mcdonald", "mcd"). */
const BRAND_WORDS = new Map<Food, string[]>();
/** Every restaurant name → its canonical name ("chick fil a" → "Chick-fil-A"). */
export const BRANDS = new Map<string, string>();
let MAX_WORDS = 1;

FOODS.forEach((food, order) => {
  const brands = food.brandNames.map(normalizeFood);
  BRAND_WORDS.set(food, brands);
  for (const b of brands) BRANDS.set(b, food.brand!);
  const phrases = new Map<string, boolean>();
  phrases.set(normalizeFood(food.name), true);
  if (food.brand) phrases.set(normalizeFood(`${food.brand} ${food.name}`), true);
  const bare = normalizeFood(food.name).replace(SIZE_END, "");
  if (bare !== normalizeFood(food.name)) {
    phrases.set(bare, true);
    if (food.brand) phrases.set(`${normalizeFood(food.brand)} ${bare}`, true);
  }
  for (const a of food.aliases) {
    const n = normalizeFood(a);
    if (n && !phrases.has(n)) phrases.set(n, false);
  }
  for (const [p, isName] of phrases) {
    if (!p) continue;
    const plainBranded = !!food.brand && !brands.some((b) => p === b || p.startsWith(`${b} `));
    const list = INDEX.get(p) ?? [];
    list.push({ food, isName, plainBranded, container: CONTAINER.test(p), order });
    INDEX.set(p, list);
    MAX_WORDS = Math.max(MAX_WORDS, p.split(" ").length);
  }
});

/** The best of several foods with the same name. */
function pick(entries: Entry[], brand?: string | null): Entry {
  const b = brand ? normalizeFood(brand) : null;
  const score = (e: Entry) =>
    (b && BRAND_WORDS.get(e.food)?.includes(b) ? 1000 : 0) +
    (e.plainBranded ? 0 : 100) +
    (e.isName ? 10 : 0) -
    e.order / 100000;
  return entries.reduce((best, e) => (score(e) > score(best) ? e : best));
}

/** "chick fil a", "mcd", "starbucks" → the restaurant's name, or null. */
export function brandOf(text: string): string | null {
  return BRANDS.get(normalizeFood(text)) ?? null;
}

/** Restaurant names mentioned anywhere in the words, in the order said. */
export function brandsIn(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(4, words.length - i); n >= 1; n--) {
      const hit = BRANDS.get(words.slice(i, i + n).join(" "));
      if (hit) {
        out.push(hit);
        i += n - 1;
        break;
      }
    }
  }
  return out;
}

// ── Close spellings ─────────────────────────────────────────────────────────

/**
 * Edits to turn a into b (add, drop or change a letter, or swap two letters
 * next to each other: "protien" → "protein" is 1), stopping early past `max`.
 */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    before = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** How many typos a phrase this long may have. */
function allowedTypos(len: number): number {
  return len <= 4 ? 0 : len <= 7 ? 1 : len <= 12 ? 2 : 3;
}

// ── Lookups ─────────────────────────────────────────────────────────────────

export type FoodMatch = { food: Food; exact: boolean };

/** The food a whole phrase names: exact first, then a close spelling. */
export function lookupPhrase(text: string, brand?: string | null): FoodMatch | null {
  const p = normalizeFood(text);
  if (!p) return null;
  const exact = usable(INDEX.get(p), p, brand);
  if (exact.length) return { food: pick(exact, brand).food, exact: true };
  // Said with the restaurant's name in front ("chipotle burrito bowl").
  if (brand) {
    const withBrand = INDEX.get(`${normalizeFood(brand)} ${p}`);
    if (withBrand) return { food: pick(withBrand, brand).food, exact: true };
  }
  const max = allowedTypos(p.length);
  if (!max) return null;
  let best: { e: Entry[]; d: number } | null = null;
  for (const [phrase, entries] of INDEX) {
    if (Math.abs(phrase.length - p.length) > max) continue;
    const d = editDistance(p, phrase, max);
    if (d <= max && (!best || d < best.d)) best = { e: entries, d };
  }
  return best ? { food: pick(best.e, brand).food, exact: false } : null;
}

/**
 * The longest food name that starts at words[i] ("mac and cheese" over
 * "mac"), with how many words it used. Close spellings count for single
 * words that are long enough ("stawberry").
 */
export function longestFoodAt(words: string[], i: number, brand?: string | null): { food: Food; used: number; exact: boolean } | null {
  for (let n = Math.min(MAX_WORDS, words.length - i); n >= 1; n--) {
    const p = words.slice(i, i + n).join(" ");
    // The named restaurant's own item first ("guac" at Chipotle → Chipotle guacamole).
    if (brand) {
      const withBrand = INDEX.get(`${normalizeFood(brand)} ${p}`);
      if (withBrand) return { food: pick(withBrand, brand).food, used: n, exact: true };
    }
    const hit = usable(INDEX.get(p), p, brand);
    if (hit.length) return { food: pick(hit, brand).food, used: n, exact: true };
  }
  const w = words[i];
  if (w && w.length >= 5 && !/^\d/.test(w)) {
    const m = lookupPhrase(w, brand);
    if (m) return { ...m, used: 1 };
  }
  return null;
}

/** A ranked list for the search box: exact, starts with, has every word, close spelling. */
export function searchFoods(query: string, limit = 20): Food[] {
  const q = normalizeFood(query);
  if (!q) return [];
  const qWords = q.split(" ");
  const brand = brandsIn(qWords)[0] ?? null;
  const scored = new Map<Food, number>();
  const add = (food: Food, s: number) => scored.set(food, Math.max(scored.get(food) ?? 0, s));
  for (const [phrase, entries] of INDEX) {
    let s = 0;
    if (phrase === q) s = 100;
    else if (phrase.startsWith(q)) s = 80 - phrase.length / 10;
    else if (qWords.every((w) => phrase.split(" ").some((pw) => pw.startsWith(w)))) s = 60 - phrase.length / 10;
    else if (q.length >= 4) {
      const d = editDistance(q, phrase, allowedTypos(q.length));
      if (d <= allowedTypos(q.length)) s = 40 - d * 5;
    }
    if (!s) continue;
    for (const e of entries) {
      const brandBonus = brand && e.food.brand === brand ? 15 : 0;
      add(e.food, s + (e.plainBranded ? 0 : 3) + (e.isName ? 2 : 0) + brandBonus);
    }
  }
  return [...scored].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([f]) => f);
}
