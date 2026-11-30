/**
 * Builds public/food-vision/labels.json: every everyday food in our library,
 * turned into a CLIP "text vector" once, here, so the phone only runs the
 * image half of the model. A photo's vector is compared to these to name the
 * food (zero-shot: no training on our side).
 *
 * Model: OpenAI CLIP ViT-B/32 (MIT license), ONNX copy "Xenova/clip-vit-base-patch32",
 * run with Transformers.js (Apache-2.0, from npm). Run again after adding foods:
 *   npx tsx scripts/food-vision-labels.mts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { AutoTokenizer, CLIPTextModelWithProjection } from "@huggingface/transformers";
import { FOODS } from "../src/lib/food/library";

const MODEL = "Xenova/clip-vit-base-patch32";

/** Things a photo might show instead of food, so we can say "that's not food". */
const NOT_FOOD = ["a person", "a face", "a dog", "a cat", "a car", "a room", "a computer screen", "a page of text", "a building", "a tree", "an empty plate", "a table", "a shoe", "a phone"];

// Everyday foods only: a photo can't tell which restaurant made the fries.
const seen = new Set<string>();
const foods = FOODS.filter((f) => f.kind !== "restaurant" && f.kind !== "supplement").filter((f) => {
  const k = f.name.toLowerCase();
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});

const prompt = (name: string, kind: string) => (kind === "drink" ? `a photo of ${name.toLowerCase()}, a type of drink.` : `a photo of ${name.toLowerCase()}, a type of food.`);
const labels = [
  ...foods.map((f) => ({ key: f.key, name: f.name, text: prompt(f.name, f.kind) })),
  ...NOT_FOOD.map((n) => ({ key: null, name: n, text: `a photo of ${n}.` })),
];

const tokenizer = await AutoTokenizer.from_pretrained(MODEL);
const model = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: "q8" });

const DIM = 512;
const bytes = new Int8Array(labels.length * DIM);
const scales: number[] = [];
const BATCH = 64;
for (let s = 0; s < labels.length; s += BATCH) {
  const batch = labels.slice(s, s + BATCH);
  const inputs = tokenizer(batch.map((l) => l.text), { padding: true, truncation: true });
  const { text_embeds } = await model(inputs);
  const data = text_embeds.data as Float32Array;
  batch.forEach((_, j) => {
    const v = data.subarray(j * DIM, (j + 1) * DIM);
    const norm = Math.hypot(...v);
    // Stored as whole numbers -127…127 with one scale per food: 4× smaller, same answers.
    const max = Math.max(...v.map((x) => Math.abs(x / norm)));
    scales.push(max / 127);
    for (let d = 0; d < DIM; d++) bytes[(s + j) * DIM + d] = Math.round((v[d] / norm / max) * 127);
  });
  console.log(`${Math.min(s + BATCH, labels.length)} / ${labels.length}`);
}

mkdirSync("public/food-vision", { recursive: true });
writeFileSync(
  "public/food-vision/labels.json",
  JSON.stringify({
    model: MODEL,
    dim: DIM,
    labels: labels.map((l) => [l.key, l.name]),
    scales: scales.map((x) => Number(x.toPrecision(6))),
    vectors: Buffer.from(bytes.buffer).toString("base64"),
  }),
);
console.log(`Wrote ${labels.length} labels (${foods.length} foods).`);
