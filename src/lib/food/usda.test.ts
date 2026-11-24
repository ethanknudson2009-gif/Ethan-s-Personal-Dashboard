import { describe, expect, it } from "vitest";
import { tidyName, usdaToFood } from "./usda";
import { amountOf } from "./speech";

const egg = {
  id: 172187,
  source: "sr",
  name: "Egg, whole, cooked, scrambled",
  category: "Dairy and Egg Products",
  kcal: 149,
  protein: 9.99,
  carbs: 1.61,
  fat: 10.98,
  portions: [["1 large", 61], ["1 tbsp", 13.7], ["1 cup", 220]],
};

describe("USDA foods", () => {
  it("become library-shaped foods with a real serving", () => {
    const f = usdaToFood(egg);
    expect(f).toMatchObject({ key: "usda:172187", serving: "1 large", grams: 61, cal: 91, kind: "dairy" });
    expect(f.units).toEqual({ large: 61, tbsp: 13.7, cup: 220 });
  });

  it("amounts work like any food", () => {
    const f = usdaToFood(egg);
    expect(amountOf(f, 2, "cup", null).grams).toBe(440);
    expect(amountOf(f, 3, null, null).grams).toBe(183);
  });

  it("'Quantity not specified' is the typical serving", () => {
    const f = usdaToFood({ ...egg, id: 1, source: "fndds", name: "Burrito with chicken", portions: [["1 small", 150], ["Quantity not specified", 250]] });
    expect(f).toMatchObject({ serving: "1 serving", grams: 250 });
  });

  it("no portions: 100 g", () => {
    expect(usdaToFood({ ...egg, portions: [] })).toMatchObject({ serving: "100 g", grams: 100, cal: 149 });
  });

  it("names lose USDA filler words", () => {
    expect(tidyName("Chicken, broilers or fryers, breast, meat only, cooked, roasted")).toBe("Chicken, breast, cooked, roasted");
    expect(tidyName("Pad Thai, NFS")).toBe("Pad Thai");
    expect(tidyName("Cheeseburger slider, from fast food")).toBe("Cheeseburger slider, (fast food)");
  });
});
