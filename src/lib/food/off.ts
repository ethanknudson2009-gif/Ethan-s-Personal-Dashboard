/**
 * Barcode lookups in Open Food Facts (openfoodfacts.org), a free, open
 * database of packaged foods. No account or key needed.
 * Food data from Open Food Facts (Open Database License), credited in the app.
 */
import type { Food } from "./library";

export const OFF_CREDIT = "Barcode data from Open Food Facts";

type Nutriments = Record<string, number | string | undefined>;
export type OffProduct = {
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: Nutriments;
};

const n = (v: unknown): number | null => {
  const x = typeof v === "string" ? Number(v) : v;
  return typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : null;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Turns an Open Food Facts product into one of our foods (per serving if it has one, else per 100 g). Null if it has no calories. */
export function offToFood(code: string, p: OffProduct): Food | null {
  const name = (p.product_name || p.product_name_en || "").trim();
  const nu = p.nutriments ?? {};
  let kcal100 = n(nu["energy-kcal_100g"]);
  if (kcal100 === null && n(nu["energy_100g"]) !== null) kcal100 = n(nu["energy_100g"])! / 4.184; // kJ → kcal
  if (!name || kcal100 === null || kcal100 > 950) return null;

  const servingG = n(p.serving_quantity);
  const grams = servingG && servingG > 0 && servingG < 5000 ? servingG : 100;
  const serving = grams === 100 && !servingG ? "100 g" : (p.serving_size?.trim() || `${grams} g`).slice(0, 60);
  const k = grams / 100;
  const brand = p.brands?.split(",")[0]?.trim() || null;

  return {
    key: `off:${code}`,
    name: name.slice(0, 120),
    brand,
    brandNames: [],
    aliases: [],
    serving,
    grams,
    cal: Math.round(kcal100 * k),
    protein: r1((n(nu["proteins_100g"]) ?? 0) * k),
    carbs: r1((n(nu["carbohydrates_100g"]) ?? 0) * k),
    fat: r1((n(nu["fat_100g"]) ?? 0) * k),
    units: grams === 100 ? {} : { serving: grams },
    // Sizes in mL or fl oz are drinks, so the amount picker offers fluid ounces.
    kind: /\d\s*(?:ml|cl|fl\.? ?oz|l)\b/i.test(p.serving_size ?? "") ? "drink" : "snack",
  };
}

/** Asks Open Food Facts for a barcode. A generic app name only: nothing about who is asking. */
export async function lookupBarcode(code: string): Promise<{ food: Food | null; name: string | null }> {
  if (!/^\d{6,14}$/.test(code)) return { food: null, name: null };
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_en,brands,serving_size,serving_quantity,nutriments`,
      { headers: { "User-Agent": "PersonalDashboard/1.0 (student project)" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return { food: null, name: null };
    const body = (await res.json()) as { status?: number; product?: OffProduct };
    if (body.status !== 1 || !body.product) return { food: null, name: null };
    const food = offToFood(code, body.product);
    return { food, name: (body.product.product_name || body.product.product_name_en || "").trim() || null };
  } catch {
    return { food: null, name: null };
  }
}
