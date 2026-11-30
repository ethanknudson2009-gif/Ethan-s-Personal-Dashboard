import { describe, expect, it } from "vitest";
import { decodeLabels, rankFoods, type LabelFile } from "./vision-score";

// Four made-up "foods" in a 4-number space, one per direction.
function file(): LabelFile {
  const rows = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
  const bytes = new Int8Array(rows.flat().map((x) => x * 127));
  return {
    model: "test",
    dim: 4,
    labels: [
      ["apple", "Apple"],
      ["banana", "Banana"],
      ["pizza", "Pizza"],
      [null, "a person"],
    ],
    scales: [1 / 127, 1 / 127, 1 / 127, 1 / 127],
    vectors: Buffer.from(bytes.buffer).toString("base64"),
  };
}

describe("naming the food in a photo", () => {
  const labels = decodeLabels(file());

  it("decodes the stored vectors", () => {
    expect(Array.from(labels.vectors.slice(0, 4))).toEqual([1, 0, 0, 0]);
    expect(labels.keys).toEqual(["apple", "banana", "pizza", null]);
  });

  it("the closest food comes first, sure guesses alone", () => {
    const r = rankFoods([0.9, 0.1, 0, 0], labels);
    expect(r.guesses[0]).toMatchObject({ key: "apple", name: "Apple" });
    expect(r.guesses[0].chance).toBeGreaterThan(0.99);
    expect(r.guesses).toHaveLength(1);
    expect(r.notFood).toBeNull();
  });

  it("a close call keeps both, best first", () => {
    const r = rankFoods([0.5, 0.49, 0, 0], labels);
    expect(r.guesses.map((g) => g.key)).toEqual(["apple", "banana"]);
  });

  it("a photo of a person says so, but still offers the best food", () => {
    const r = rankFoods([0, 0, 0.05, 1], labels);
    expect(r.notFood).toBe("a person");
    expect(r.guesses[0].key).toBe("pizza");
  });

  it("vector length doesn't matter", () => {
    expect(rankFoods([0, 0, 9, 0], labels).guesses[0].key).toBe("pizza");
  });
});
