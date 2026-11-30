/**
 * Naming the food in a photo, right on the phone. Free and open source:
 *   - the model is OpenAI's CLIP ViT-B/32 (MIT license), downloaded once
 *     from Hugging Face (about 88 MB, then kept by the browser),
 *   - it runs with Transformers.js (Apache-2.0, from npm), which loads its
 *     WebAssembly engine from the jsDelivr npm mirror.
 * No account, no key, and the photo never leaves the phone for this.
 * Browser only: import it with `await import()` from a click.
 */
import { decodeLabels, rankFoods, type LabelFile, type PhotoRead } from "./vision-score";

const MODEL = "Xenova/clip-vit-base-patch32";

export type FoodVision = { read: (photo: Blob) => Promise<PhotoRead> };

let loading: Promise<FoodVision> | null = null;

/** Loads once per visit; `onProgress` gets 0–100 while the model downloads. */
export function loadFoodVision(onProgress?: (percent: number) => void): Promise<FoodVision> {
  loading ??= (async () => {
    const t = await import("@huggingface/transformers");
    t.env.allowLocalModels = false;
    const sizes = new Map<string, { loaded: number; total: number }>();
    const progress_callback = (p: { status: string; file?: string; loaded?: number; total?: number }) => {
      if (p.status !== "progress" || !p.file || !p.total) return;
      sizes.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
      let loaded = 0;
      let total = 0;
      for (const s of sizes.values()) {
        loaded += s.loaded;
        total += s.total;
      }
      onProgress?.(Math.min(100, Math.round((loaded / total) * 100)));
    };
    const [processor, model, labels] = await Promise.all([
      t.AutoProcessor.from_pretrained(MODEL),
      t.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: "q8", device: "wasm", progress_callback }),
      fetch("/food-vision/labels.json")
        .then((r) => r.json() as Promise<LabelFile>)
        .then(decodeLabels),
    ]);
    return {
      async read(photo: Blob) {
        const image = await t.RawImage.fromBlob(photo);
        const inputs = await processor(image);
        const { image_embeds } = await model(inputs);
        return rankFoods(image_embeds.data as Float32Array, labels);
      },
    };
  })();
  // A failed download can be tried again.
  loading.catch(() => {
    loading = null;
  });
  return loading;
}
