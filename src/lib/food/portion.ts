/**
 * Amount picker math for the phone: "how much did you have?" in the food's
 * own serving, its other units (slice, cup…), grams or ounces. Small on
 * purpose (no food library inside), so it's cheap to load in the browser.
 */
import { niceAmount, scaleServing } from "./scale";

export type Portionable = { serving: string; grams: number; cal: number; protein: number; carbs: number; fat: number; units: Record<string, number>; kind: string };

export type PortionOption = { id: string; label: string; grams: number };

const ABBREVIATIONS = new Set(["g", "oz", "fl oz", "tbsp", "tsp", "ml"]);

export function portionOptions(f: Portionable): PortionOption[] {
  const fluid = f.kind === "drink" || "glass" in f.units;
  const out: PortionOption[] = [{ id: "serving", label: f.serving, grams: f.grams }];
  for (const [unit, grams] of Object.entries(f.units)) {
    if (!(grams > 0) || out.some((o) => o.id === unit)) continue;
    out.push({ id: unit, label: unit, grams });
  }
  out.push({ id: "g", label: "g", grams: 1 });
  if (!out.some((o) => o.id === "oz" || o.id === "fl oz")) out.push({ id: fluid ? "fl oz" : "oz", label: fluid ? "fl oz" : "oz", grams: fluid ? 29.6 : 28.35 });
  return out;
}

/** The serving text saved with the food: "1½ cups", "3 large", "150 g". */
export function portionLabel(f: Portionable, option: PortionOption, qty: number): string {
  if (option.id === "serving") return scaleServing(f.serving, qty) ?? f.serving;
  const word = ABBREVIATIONS.has(option.label) || qty === 1 ? option.label : /(s|sh|ch|x)$/.test(option.label) ? `${option.label}es` : `${option.label}s`;
  return `${niceAmount(qty)} ${word}`;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function macrosAt(f: Portionable, grams: number) {
  const k = f.grams > 0 ? grams / f.grams : 0;
  return { grams: r1(grams), cal: Math.round(f.cal * k), protein: r1(f.protein * k), carbs: r1(f.carbs * k), fat: r1(f.fat * k) };
}

/** "Burrito Bowl" from Chipotle → "Chipotle Burrito Bowl", so your log says where it's from. */
export function withBrand(name: string, brand: string | null | undefined): string {
  if (!brand) return name;
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return plain(name).includes(plain(brand)) ? name : `${brand} ${name}`;
}

/** A short serving to show next to a name; long ones ("Burrito Bowl (chicken, rice, …)") are left out. */
export function shortServing(serving: string | null | undefined): string | null {
  return serving && serving.length <= 18 ? serving : null;
}
