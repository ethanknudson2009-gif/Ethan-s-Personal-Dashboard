/**
 * More ways people say meals (Nov 30):
 *   - a brand + the plain word ("a chobani yogurt") is one food, not two
 *   - an amount after "with" ("a protein shake with 2 scoops") belongs to the food
 *   - a plural with no number ("eggs", "pancakes") means 2
 *   - "a big mac meal" adds that restaurant's fries and a drink
 *   - "a burrito bowl with chicken, rice, beans and cheese" counts the insides, not the bowl twice
 *   - each soda has its own numbers
 * Real sentences first, then sweeps over the whole food library.
 */
import { describe, expect, it } from "vitest";
import { FOODS, type Food } from "./library";
import { brandsIn, foodWords, longestFoodAt, plainWords } from "./match";
import { readMeal } from "./speech";

const names = (said: string) => readMeal(said).items.map((i) => i.name);
const only = (said: string) => {
  const r = readMeal(said);
  expect(r.items.map((i) => i.name), said).toHaveLength(1);
  return r.items[0];
};

describe("brand + plain word = one food", () => {
  it.each([
    ["a chobani yogurt", "Flavored greek yogurt"],
    ["a celsius energy drink", "Sugar free energy drink"],
    ["a monster energy drink", "Energy drink"],
    ["fairlife protein shake", "Fairlife core power"],
  ])("%s", (said, name) => expect(only(said).name).toBe(name));

  it("two slices of domino's pepperoni pizza (no extra cheese slice)", () => {
    const it0 = only("two slices of domino's pepperoni pizza");
    expect(it0.name).toBe("Hand Tossed Pepperoni Pizza");
    expect(it0.serving).toBe("2 slices");
  });

  it("different foods still stay apart", () => {
    expect(names("orange chicken orange juice")).toEqual(["Orange Chicken", "Orange juice"]);
    expect(names("chicken breast and chicken thigh")).toHaveLength(2);
    expect(names("pepperoni pizza and cheese pizza")).toHaveLength(2);
  });
});

describe("an amount after 'with' goes to the food before it", () => {
  it("a protein shake with 2 scoops", () => {
    const shake = only("a protein shake with 2 scoops");
    expect(shake.serving).toBe("2 scoops");
    expect(shake.cal).toBe(240);
  });
  it("pizza with 2 slices", () => expect(only("a pizza with 2 slices").serving).toBe("2 slices"));
  it("but a real food after 'with' is its own item", () => expect(names("a protein shake with 2 bananas")).toEqual(["Protein shake with water", "Banana"]));
});

describe("a plural with no number means a couple", () => {
  it.each([
    ["eggs bacon and toast", "Egg", "2 large"],
    ["pancakes with syrup", "Pancake", "2 pancakes (6 inch)"],
    ["some tacos", "Tacos", "2 tacos"],
    ["cookies", "Cookie", "2 medium cookies"],
    ["waffles", "Waffle", "2 waffles"],
    ["bananas", "Banana", "2 medium"],
  ])("%s", (said, name, serving) => {
    const first = readMeal(said).items[0];
    expect(first.name).toBe(name);
    expect(first.serving).toBe(serving);
  });

  it.each([
    ["grapes", "1 cup"],
    ["strawberries", "1 cup"],
    ["almonds", "1 oz (23 almonds)"],
    ["fries", "1 medium order"],
    ["nachos", "1 plate"],
    ["chicken nuggets", "6 nuggets"],
  ])("foods that are always plural keep their normal serving: %s", (said, serving) => expect(only(said).serving).toBe(serving));

  it("a number said wins", () => {
    expect(only("3 eggs").serving).toBe("3 large");
    expect(only("an egg").serving).toBe("1 large");
    expect(only("one pancake").serving).toBe("1 pancake (6 inch)");
  });
});

describe("a meal deal adds fries and a drink", () => {
  it("a big mac meal", () => expect(names("a big mac meal")).toEqual(["Big Mac", "French fries medium", "Coke medium"]));
  it("a large big mac meal: large sides, a normal burger", () => {
    const r = readMeal("a large big mac meal");
    expect(r.items.map((i) => i.name)).toEqual(["Big Mac", "French fries large", "Coke medium"]);
    expect(r.items[0].cal).toBe(590);
    expect(r.items[2].serving).toBe("large");
  });
  it("a drink said after it replaces the soda", () => expect(names("a big mac meal with a sprite")).toEqual(["Big Mac", "Sprite", "French fries medium"]));
  it("fries said after it aren't doubled", () => expect(names("a big mac meal with large fries")).toEqual(["Big Mac", "French fries large", "Coke medium"]));
  it("chick fil a: waffle fries", () => expect(names("a spicy chicken sandwich meal from chick fil a")[1]).toBe("Waffle Fries medium"));
  it("a combo", () => expect(names("a whopper combo")).toHaveLength(3));
  it("without a restaurant food, 'meal' adds nothing", () => expect(names("a chicken breast meal")).toEqual(["Chicken breast"]));
  it("named meals stay as they are", () => {
    expect(names("a happy meal")).toEqual(["Happy Meal nuggets"]);
    expect(names("a box combo from canes")).toEqual(["Box Combo"]);
  });
});

describe("a bowl or salad listed with its insides", () => {
  it("a burrito bowl with chicken white rice black beans cheese and guac", () => {
    expect(names("a burrito bowl with chicken white rice black beans cheese and guac")).toEqual(["Chicken breast", "White rice", "Black beans", "Cheddar cheese", "Guacamole"]);
  });
  it("at chipotle, with a drink after", () => {
    expect(names("a chipotle bowl with chicken rice beans and cheese and a coke")).toEqual(["Chicken", "White Rice", "Black Beans", "Cheese", "Coke"]);
  });
  it("a salad with chicken avocado tomato and ranch", () => expect(names("a salad with chicken avocado tomato and ranch")).toEqual(["Chicken breast", "Avocado", "Tomato", "Ranch"]));
  it("one or two extras are added to the dish", () => {
    expect(names("a caesar salad with grilled chicken")).toEqual(["Caesar salad", "Chicken breast"]);
    expect(names("a poke bowl with extra salmon and avocado")).toHaveLength(3);
  });
  it("a plain salad is a side salad", () => expect(only("a salad").name).toBe("Side salad"));
});

describe("each soda has its own numbers", () => {
  it.each([
    ["a coke", "Coke", 145],
    ["a pepsi", "Pepsi", 150],
    ["a dr pepper", "Dr Pepper", 150],
    ["a sprite", "Sprite", 140],
    ["a mountain dew", "Mountain Dew", 170],
    ["a root beer", "Root beer", 160],
    ["a fanta", "Fanta", 160],
    ["a red bull", "Red Bull", 110],
    ["a diet dr pepper", "Diet coke", 0],
  ])("%s", (said, name, cal) => {
    const d = only(said);
    expect(d.name).toBe(name);
    expect(d.cal).toBe(cal);
  });
  it("chips are potato chips; chips and salsa are tortilla chips", () => {
    expect(only("a bag of chips").name).toBe("Potato chips");
    expect(only("chips and salsa").name).toMatch(/chips and salsa|tortilla chips/i);
  });
});

// ── Sweeps over the library ─────────────────────────────────────────────────

const plural = (w: string) => (/(?:s|x|ch|sh)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);
const COUNTED = /^1 (?!(?:cups?|oz|ounces?|g|grams?|tbsp|tsp|bowls?|plates?|orders?|servings?|containers?|bags?|cans?|bottles?|glass|scoops?|handfuls?|packets?|packs?|packages?|slices?|pieces?|sticks?|bars?|box|pints?|fl|lbs?|ml)\b)/i;
const findsItself = (said: string, f: Food) => {
  const w = foodWords(said);
  const hit = longestFoodAt(w, 0, f.brand);
  return hit?.food.key === f.key && hit.used === w.length;
};

describe("plural sweep: every one-at-a-time food", () => {
  // Plain foods whose name is singular and whose serving is one of them.
  const countable = FOODS.filter((f) => !f.brand && COUNTED.test(f.serving) && /^[a-z ]+$/i.test(f.name)).filter((f) => {
    const p = plainWords(f.name);
    const last = p[p.length - 1];
    return foodWords(last)[0] === last && findsItself([...p.slice(0, -1), plural(last)].join(" "), f);
  });

  it(`finds a good number of them (${countable.length})`, () => expect(countable.length).toBeGreaterThan(40));

  it.each(countable.map((f) => [f.name, f] as const))("%s: plural = 2, 'a' = 1, '3' = 3", (_, f) => {
    const p = plainWords(f.name);
    const many = [...p.slice(0, -1), plural(p[p.length - 1])].join(" ");
    for (const [said, n] of [
      [many, 2],
      [`some ${many}`, 2],
      [`a ${f.name.toLowerCase()}`, 1],
      [`3 ${many}`, 3],
      [`i had ${many} for breakfast`, 2],
    ] as const) {
      const r = readMeal(said);
      expect(r.items.map((i) => i.food?.key), said).toEqual([f.key]);
      expect(r.items[0].grams, said).toBeCloseTo(f.grams * n, 0);
    }
  });
});

describe("with-amount sweep: '<food> with 2 <unit>s'", () => {
  const cases: [string, Food, string][] = [];
  for (const f of FOODS) {
    if (f.brand || !/^[a-z ]+$/i.test(f.name) || !findsItself(f.name.toLowerCase(), f)) continue;
    for (const unit of ["slice", "scoop", "cup", "piece"]) if (f.units[unit]) cases.push([`a ${f.name.toLowerCase()} with 2 ${unit}s`, f, unit]);
  }
  it(`has cases (${cases.length})`, () => expect(cases.length).toBeGreaterThan(30));
  it.each(cases)("%s", (said, f, unit) => {
    const r = readMeal(said);
    expect(r.items.map((i) => i.food?.key)).toEqual([f.key]);
    expect(r.items[0].grams).toBeCloseTo(2 * f.units[unit], 0);
  });
});

describe("brand-word sweep: '<one-word alias> <the plain word>' is one food", () => {
  // "chobani yogurt", "celsius energy drink": an alias of one word, then the last word of the food's name.
  const cases: [string, Food][] = [];
  for (const f of FOODS) {
    if (f.brand) continue;
    const head = plainWords(f.name).pop()!;
    if (!longestFoodAt(foodWords(head), 0)?.exact) continue;
    for (const a of f.aliases) {
      if (/\s/.test(a) || !/^[a-z]+$/.test(a) || a === head || brandsIn([a]).length > 0 || !findsItself(a, f)) continue;
      cases.push([`a ${a} ${head}`, f]);
    }
  }
  it(`has cases (${cases.length})`, () => expect(cases.length).toBeGreaterThan(10));
  it.each(cases)("%s", (said, f) => {
    const r = readMeal(said);
    expect(r.items).toHaveLength(1);
    expect(r.items[0].food?.key).toBe(f.key);
  });
});

describe("meal-deal sweep: every burger and sandwich at the fry places", () => {
  const PLACES = ["McDonald's", "Burger King", "Wendy's", "Chick-fil-A", "Jack in the Box", "Whataburger", "Five Guys", "In-N-Out"];
  const mains = FOODS.filter((f) => f.brand && PLACES.includes(f.brand) && /\b(?:burger|sandwich|whopper|big mac|quarter pounder|baconator|double|cheeseburger)\b/i.test(f.name) && !/\bmeal|combo\b/i.test(f.name));
  it(`has mains (${mains.length})`, () => expect(mains.length).toBeGreaterThan(15));
  it.each(mains.map((f) => [`a ${f.name.toLowerCase()} meal from ${f.brand!.toLowerCase()}`, f] as const))("%s", (said, f) => {
    const r = readMeal(said);
    expect(r.items[0].food?.key).toBe(f.key);
    expect(r.items).toHaveLength(3);
    expect(r.items[1].name).toMatch(/fr(?:y|ies)/i);
    expect(r.items[2].food?.kind === "drink" || /coke|soda|drink/i.test(r.items[2].name)).toBe(true);
  });
});

describe("bowl sweep: 3+ insides replace the bowl, 1-2 are extras", () => {
  const INSIDES = ["chicken", "steak", "white rice", "brown rice", "black beans", "pinto beans", "cheese", "guac", "lettuce", "corn", "sour cream", "fajita veggies"];
  const cases: [string, number, boolean][] = [];
  for (let n = 1; n <= 5; n++)
    for (let s = 0; s + n <= INSIDES.length; s += 2) {
      const list = INSIDES.slice(s, s + n);
      const said = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0];
      cases.push([`a burrito bowl with ${said}`, n, n >= 3]);
    }
  it.each(cases)("%s", (said, n, dropped) => {
    const r = readMeal(said);
    expect(r.unknown, said).toBe(0);
    expect(r.items.some((i) => /bowl/i.test(i.name))).toBe(!dropped);
    expect(r.items).toHaveLength(dropped ? n : n + 1);
  });
});
