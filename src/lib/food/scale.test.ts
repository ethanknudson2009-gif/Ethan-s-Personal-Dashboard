import { describe, expect, it } from "vitest";
import { niceAmount, scaleNumbers, scaleServing } from "./scale";

describe("scaling a logged food", () => {
  it("servings keep their words", () => {
    expect(scaleServing("2 large", 1.5)).toBe("3 large");
    expect(scaleServing("½ cup", 2)).toBe("1 cup");
    expect(scaleServing("1 burrito", 0.5)).toBe("½ burrito");
    expect(scaleServing("1½ cups", 2)).toBe("3 cups");
    expect(scaleServing("6 oz", 1.5)).toBe("9 oz");
    expect(scaleServing("a bowl", 2)).toBe("2 × a bowl");
    expect(scaleServing(null, 2)).toBe("2 servings");
    expect(scaleServing(null, 1)).toBeNull();
  });

  it("nice amounts", () => {
    expect(niceAmount(0.25)).toBe("¼");
    expect(niceAmount(2.5)).toBe("2½");
    expect(niceAmount(1.33)).toBe("1⅓");
    expect(niceAmount(1.2)).toBe("1.2");
  });

  it("numbers scale, empty stays empty", () => {
    expect(scaleNumbers({ grams: 100, cal: 143, protein: 12.6, carbs: null, fat: 9.5, fiber: null, sugar: 0 }, 1.5)).toEqual({
      grams: 150,
      cal: 215,
      protein: 18.9,
      carbs: null,
      fat: 14.3,
      fiber: null,
      sugar: 0,
    });
  });
});
