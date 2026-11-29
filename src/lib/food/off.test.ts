import { describe, expect, it } from "vitest";
import { offToFood } from "./off";

describe("Open Food Facts products", () => {
  it("per serving when the label has one", () => {
    const f = offToFood("0123456789012", {
      product_name: "Protein Bar Chocolate",
      brands: "Some Brand, Other",
      serving_size: "1 bar (60 g)",
      serving_quantity: 60,
      nutriments: { "energy-kcal_100g": 350, proteins_100g: 33.3, carbohydrates_100g: 40, fat_100g: 12 },
    });
    expect(f).toMatchObject({ key: "off:0123456789012", name: "Protein Bar Chocolate", brand: "Some Brand", serving: "1 bar (60 g)", grams: 60, cal: 210, protein: 20, carbs: 24, fat: 7.2 });
    expect(f!.units).toEqual({ serving: 60 });
  });

  it("per 100 g when there's no serving, and kJ becomes kcal", () => {
    const f = offToFood("12345678", { product_name: "Oats", nutriments: { energy_100g: 1590, proteins_100g: "13" } });
    expect(f).toMatchObject({ serving: "100 g", grams: 100, cal: 380, protein: 13, carbs: 0, fat: 0 });
  });

  it("drinks by their serving size", () => {
    const can = { product_name: "Soda", serving_size: "1 can (354.9 mL)", serving_quantity: 354.9, nutriments: { "energy-kcal_100g": 42 } };
    expect(offToFood("12345678", can)).toMatchObject({ kind: "drink", cal: 149 });
    expect(offToFood("12345678", { ...can, serving_size: "1 bar (40 g)" })?.kind).toBe("snack");
  });

  it("no name or no calories: not usable", () => {
    expect(offToFood("12345678", { product_name: "", nutriments: { "energy-kcal_100g": 100 } })).toBeNull();
    expect(offToFood("12345678", { product_name: "Mystery", nutriments: {} })).toBeNull();
    expect(offToFood("12345678", { product_name: "Broken", nutriments: { "energy-kcal_100g": 5000 } })).toBeNull();
  });
});
