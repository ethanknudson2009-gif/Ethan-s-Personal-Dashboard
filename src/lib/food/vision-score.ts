/**
 * Naming the food in a photo, the math part (no model here, so it's easy to
 * test). The photo becomes a vector of 512 numbers; every food name in our
 * library was turned into the same kind of vector ahead of time
 * (scripts/food-vision-labels.mts). The closest names win.
 */

export type LabelFile = {
  model: string;
  dim: number;
  /** [library food key, name]; key null = not a food ("a person"). */
  labels: [string | null, string][];
  scales: number[];
  /** Base64 of one signed byte per number. */
  vectors: string;
};

export type Labels = { dim: number; keys: (string | null)[]; names: string[]; vectors: Float32Array };

export type Guess = { key: string; name: string; chance: number };

export type PhotoRead = { guesses: Guess[]; notFood: string | null };

export function decodeLabels(file: LabelFile): Labels {
  const raw = typeof atob === "function" ? Uint8Array.from(atob(file.vectors), (c) => c.charCodeAt(0)) : new Uint8Array(Buffer.from(file.vectors, "base64"));
  const bytes = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const vectors = new Float32Array(bytes.length);
  for (let i = 0; i < file.labels.length; i++) {
    const s = file.scales[i];
    for (let d = 0; d < file.dim; d++) vectors[i * file.dim + d] = bytes[i * file.dim + d] * s;
  }
  return { dim: file.dim, keys: file.labels.map((l) => l[0]), names: file.labels.map((l) => l[1]), vectors };
}

/** CLIP's own sharpness: similarities × 100 before turning them into chances. */
const LOGIT_SCALE = 100;

/**
 * The most likely foods for an image vector. Foods under `floor` are left out
 * (but the best one is always kept). If the photo looks more like "a person"
 * or "a page of text" than any food, `notFood` says what it looked like.
 */
export function rankFoods(image: ArrayLike<number>, labels: Labels, limit = 6, floor = 0.03): PhotoRead {
  const { dim, keys, names, vectors } = labels;
  let norm = 0;
  for (let d = 0; d < dim; d++) norm += image[d] * image[d];
  norm = Math.sqrt(norm) || 1;

  const logits = new Float64Array(keys.length);
  let max = -Infinity;
  for (let i = 0; i < keys.length; i++) {
    let dot = 0;
    for (let d = 0; d < dim; d++) dot += (image[d] / norm) * vectors[i * dim + d];
    logits[i] = dot * LOGIT_SCALE;
    if (logits[i] > max) max = logits[i];
  }
  let sum = 0;
  for (let i = 0; i < logits.length; i++) sum += (logits[i] = Math.exp(logits[i] - max));

  const order = [...logits.keys()].sort((a, b) => logits[b] - logits[a]);
  const top = order[0];
  let foodChance = 0;
  for (let i = 0; i < keys.length; i++) if (keys[i]) foodChance += logits[i] / sum;
  const notFood = top !== undefined && keys[top] === null && foodChance < 0.5 ? names[top] : null;

  const guesses: Guess[] = [];
  for (const i of order) {
    const key = keys[i];
    if (!key) continue;
    const chance = logits[i] / sum;
    if (guesses.length && chance < floor) break;
    guesses.push({ key, name: names[i], chance: Math.round(chance * 1000) / 1000 });
    if (guesses.length >= limit) break;
  }
  return { guesses, notFood };
}
