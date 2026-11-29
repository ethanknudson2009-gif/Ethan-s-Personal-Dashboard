/** Making a logged food bigger or smaller (×½, ×1.5, ×2) without losing what it was. */

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 0.33, "⅔": 0.67 };

export function niceAmount(n: number): string {
  if (Number.isInteger(n)) return String(n);
  const whole = Math.floor(n);
  const rest = Math.round((n - whole) * 100) / 100;
  const frac = Object.entries(FRACTIONS).find(([, v]) => Math.abs(v - rest) < 0.02)?.[0];
  if (frac) return whole ? `${whole}${frac}` : frac;
  return String(Math.round(n * 10) / 10);
}

/** "2 large" ×1.5 → "3 large"; "½ cup" ×2 → "1 cup"; "1 burrito" ×2 → "2 burrito"… words are kept as they were. */
export function scaleServing(serving: string | null, k: number): string | null {
  if (!serving) return k === 1 ? null : `${niceAmount(k)} servings`;
  const m = /^(\d+(?:\.\d+)?)?([½¼¾⅓⅔])?\s*(.*)$/.exec(serving.trim());
  if (!m || (!m[1] && !m[2])) return k === 1 ? serving : `${niceAmount(k)} × ${serving}`;
  const n = (m[1] ? Number(m[1]) : 0) + (m[2] ? FRACTIONS[m[2]] : 0);
  return `${niceAmount(Math.round(n * k * 100) / 100)} ${m[3]}`.trim();
}

type Numbers = { grams: number | null; cal: number | null; protein: number | null; carbs: number | null; fat: number | null; fiber: number | null; sugar: number | null };

const times = (v: number | null, k: number, digits = 1) => (v === null ? null : Math.round(v * k * 10 ** digits) / 10 ** digits);

export function scaleNumbers<T extends Numbers>(e: T, k: number): Numbers {
  return {
    grams: times(e.grams, k),
    cal: e.cal === null ? null : Math.round(e.cal * k),
    protein: times(e.protein, k),
    carbs: times(e.carbs, k),
    fat: times(e.fat, k),
    fiber: times(e.fiber, k),
    sugar: times(e.sugar, k),
  };
}
