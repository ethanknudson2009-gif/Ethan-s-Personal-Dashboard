import { describe, expect, it } from "vitest";
import { macrosAt, portionLabel, portionOptions, shortServing, withBrand } from "./portion";
import { FOODS } from "./library";

const rice = { serving: "1 cup", grams: 158, cal: 205, protein: 4.3, carbs: 44.5, fat: 0.4, units: { cup: 158, bowl: 300 }, kind: "grain" };
const oj = { serving: "1 glass (8 fl oz)", grams: 248, cal: 112, protein: 1.7, carbs: 25.8, fat: 0.5, units: { glass: 248 }, kind: "drink" };

describe("amount picker", () => {
  it("offers the serving, its units, grams and ounces", () => {
    expect(portionOptions(rice).map((o) => o.id)).toEqual(["serving", "cup", "bowl", "g", "oz"]);
    expect(portionOptions(oj).at(-1)).toEqual({ id: "fl oz", label: "fl oz", grams: 29.6 });
  });

  it("labels read naturally", () => {
    const [serving, , bowl, g] = portionOptions(rice);
    expect(portionLabel(rice, serving, 1.5)).toBe("1½ cup");
    expect(portionLabel(rice, bowl, 2)).toBe("2 bowls");
    expect(portionLabel(rice, g, 150)).toBe("150 g");
    expect(portionLabel(oj, portionOptions(oj)[3], 12)).toBe("12 fl oz");
  });

  it("macros scale by weight", () => {
    expect(macrosAt(rice, 316)).toEqual({ grams: 316, cal: 410, protein: 8.6, carbs: 89, fat: 0.8 });
  });

  it("names keep the restaurant", () => {
    expect(withBrand("Burrito Bowl", "Chipotle")).toBe("Chipotle Burrito Bowl");
    expect(withBrand("Chick-fil-A Chicken Sandwich", "Chick-fil-A")).toBe("Chick-fil-A Chicken Sandwich");
    expect(withBrand("Big Mac", null)).toBe("Big Mac");
    expect(shortServing("1 medium")).toBe("1 medium");
    expect(shortServing("Burrito Bowl (chicken, white rice, black beans)")).toBeNull();
  });

  it("every library food has sensible options", () => {
    for (const f of FOODS) {
      const opts = portionOptions(f);
      expect(opts[0].grams).toBeGreaterThan(0);
      expect(new Set(opts.map((o) => o.id)).size).toBe(opts.length);
      expect(macrosAt(f, f.grams).cal).toBe(f.cal);
    }
  });
});
