/**
 * The food library and how meals are read from talk.
 * Voice is the main way in, so this checks every food by name and sweeps
 * thousands of generated sentences (ways to start × amounts × foods × the
 * words between them).
 */
import { describe, expect, it } from "vitest";
import { FOODS, FOOD_BY_KEY } from "./library";
import { editDistance, lookupPhrase, searchFoods, stem } from "./match";
import { mealAt, mentionsFood, readMeal } from "./speech";

const one = (said: string) => {
  const r = readMeal(said);
  expect(r.items, said).toHaveLength(1);
  return r.items[0];
};
const keys = (said: string) => readMeal(said).items.map((i) => i.food?.key ?? `?${i.name}`);

describe("the library", () => {
  it("is big", () => {
    expect(FOODS.length).toBeGreaterThan(1000);
  });

  it("every food has sane numbers", () => {
    for (const f of FOODS) {
      expect(f.grams, f.key).toBeGreaterThan(0);
      expect(f.cal, f.key).toBeGreaterThanOrEqual(0);
      for (const v of Object.values(f.units)) expect(v, f.key).toBeGreaterThan(0);
      // Calories roughly match protein/carbs/fat (4/4/9). Fiber-heavy foods run low.
      const est = f.protein * 4 + f.carbs * 4 + f.fat * 9;
      if (f.cal > 40 && !/low carb tortilla/.test(f.key)) expect(Math.abs(est - f.cal) / f.cal, `${f.key}: ${f.cal} vs ${Math.round(est)}`).toBeLessThan(0.3);
    }
  });

  it("no two foods share a name", () => {
    expect(new Set(FOODS.map((f) => f.key)).size).toBe(FOODS.length);
  });

  it("every food is found by its own name (and its chain's name)", () => {
    for (const f of FOODS) {
      const said = f.brand ? `${f.brand} ${f.name}` : f.name;
      expect(lookupPhrase(said)?.food.key, said).toBe(f.key);
      expect(lookupPhrase(f.name, f.brand)?.food.key, `${f.name} at ${f.brand}`).toBe(f.key);
    }
  });

  it("every alias finds a food", () => {
    for (const f of FOODS) for (const a of f.aliases) expect(lookupPhrase(a), a).not.toBeNull();
  });
});

describe("finding foods", () => {
  it.each([
    ["fries", "french fries"],
    ["big mac", "mcdonald's big mac"],
    ["chickfila nuggets", "chick-fil-a nuggets 8 count"],
    ["whopper", "burger king whopper"],
    ["pb&j", "peanut butter and jelly"],
    ["2% milk", "2% milk"],
    ["mac n cheese", "mac and cheese"],
    ["caramel frappuccino", "starbucks caramel frappuccino grande"],
  ])("%s → %s", (said, key) => expect(lookupPhrase(said)?.food.key).toBe(key));

  it.each([
    ["stawberries", "strawberries"],
    ["bananna", "banana"],
    ["chiken breast", "chicken breast"],
    ["protien shake", "protein shake with water"],
    ["brocoli", "broccoli"],
    ["avacado", "avocado"],
  ])("a typo: %s → %s", (said, key) => {
    expect(lookupPhrase(said)).toMatchObject({ exact: false });
    expect(lookupPhrase(said)?.food.key).toBe(key);
  });

  it("doesn't stretch a word into a different food", () => {
    expect(lookupPhrase("grandma")).toBeNull();
    expect(lookupPhrase("homework")).toBeNull();
    expect(lookupPhrase("gym")).toBeNull();
  });

  it("restaurant items named with everyday words need the restaurant", () => {
    expect(lookupPhrase("bowl")).toBeNull();
    expect(lookupPhrase("bowl", "Panda Express")?.food.key).toBe("panda express bowl");
    expect(lookupPhrase("chicken")?.food.key).toBe("chicken breast");
    expect(lookupPhrase("chicken", "Chipotle")?.food.key).toBe("chipotle chicken");
  });

  it("search puts the best match first", () => {
    expect(searchFoods("banana")[0].key).toBe("banana");
    expect(searchFoods("chick fil a sandwich")[0].key).toBe("chick-fil-a chicken sandwich");
    expect(searchFoods("starbucks latte")[0].brand).toBe("Starbucks");
    expect(searchFoods("chick").length).toBeGreaterThan(5);
  });

  it("small helpers", () => {
    expect(["fries", "cookies", "tomatoes", "glasses", "eggs", "hummus", "swiss"].map(stem)).toEqual(["fry", "cooky", "tomato", "glass", "egg", "hummus", "swiss"]);
    expect(editDistance("protien", "protein")).toBe(1);
    expect(mealAt(8)).toBe("breakfast");
    expect(mealAt(12)).toBe("lunch");
    expect(mealAt(19)).toBe("dinner");
    expect(mealAt(23)).toBe("snack");
  });
});

describe("reading meals: real sentences", () => {
  it("a whole breakfast", () => {
    const r = readMeal("2 scrambled eggs, 3 slices of bacon and a glass of orange juice");
    expect(r.items.map((i) => [i.food?.key, i.serving])).toEqual([
      ["scrambled eggs", "2 eggs"],
      ["bacon", "3 slices"],
      ["orange juice", "1 glass"],
    ]);
    expect(r.total.cal).toBe(441);
  });

  it("which meal, and the restaurant said after the food", () => {
    const r = readMeal("for lunch I had a chicken bowl from chipotle and a large coke");
    expect(r.meal).toBe("lunch");
    expect(keys("for lunch I had a chicken bowl from chipotle and a large coke")).toEqual(["chipotle burrito bowl", "coke"]);
    expect(r.items[1].serving).toBe("large");
  });

  it("a restaurant item sets the menu for the rest", () => {
    expect(keys("chick fil a sandwich and fries")).toEqual(["chick-fil-a chicken sandwich", "chick-fil-a waffle fries medium"]);
    expect(keys("a big mac and medium fries")).toEqual(["mcdonald's big mac", "mcdonald's french fries medium"]);
    expect(keys("chipotle bowl with guac")).toEqual(["chipotle burrito bowl", "chipotle guacamole"]);
    expect(keys("a slice of cheese pizza and 2 breadsticks from pizza hut")).toEqual(["pizza hut pan pizza cheese", "pizza hut breadsticks"]);
  });

  it("calories said out loud win", () => {
    const r = readMeal("6 oz chicken breast with a cup of rice about 600 calories");
    expect(r.saidCalories).toBe(600);
    expect(r.total.cal).toBe(600);
    expect(r.items).toHaveLength(2);
  });

  it("protein said out loud wins", () => {
    expect(one("ate a protein bar 20 grams of protein")).toMatchObject({ protein: 20 });
  });

  it.each([
    ["mac and cheese", "mac and cheese"],
    ["peanut butter and jelly sandwich", "peanut butter and jelly"],
    ["chips and salsa", "chips and salsa"],
    ["coffee with cream and sugar", "coffee with cream and sugar"],
    ["a quarter pounder with cheese", "mcdonald's quarter pounder with cheese"],
    ["biscuits and gravy", "biscuits and gravy"],
    ["half and half", "half and half"],
  ])("'%s' stays one food", (said, key) => expect(one(said).food?.key).toBe(key));

  it.each([
    ["half an avocado", "avocado", 100, "½ avocado"],
    ["an avocado", "avocado", 200, "1 avocado"],
    ["one and a half cups of oatmeal", "oatmeal", 351, "1.5 cups"],
    ["1 1/2 cups of rice", "white rice", 237, "1.5 cups"],
    ["200g greek yogurt", "greek yogurt", 200, "200 g"],
    ["6 oz chicken breast", "chicken breast", 170.1, "6 oz"],
    ["chicken breast 6 oz", "chicken breast", 170.1, "6 oz"],
    ["8 oz glass of chocolate milk", "chocolate milk", 236.8, "8 oz"],
    ["a bowl of cereal", "cereal", 45, "1 bowl"],
    ["a bowl of rice", "white rice", 240, "1 bowl"],
    ["4 oreos", "oreos", 45.3, "4 cookies"],
    ["3 chicken tenders", "chicken tenders", 135, "3 tenders"],
    ["2 eggs", "egg", 100, "2 large"],
    ["eggs 3", "egg", 150, "3 large"],
    ["tacos x3", "tacos", 300, "3 tacos"],
    ["enchiladas 2 of them", "enchiladas", 300, "2 enchiladas"],
    ["2 tablespoons of peanut butter", "peanut butter", 32, "2 tbsp"],
    ["a handful of almonds", "almonds", 28, "1 handful"],
    ["a venti pink drink", "starbucks pink drink grande", 710, "venti"],
    ["12 count nuggets from chick fil a", "chick-fil-a nuggets 12 count", 170, "12 pieces"],
    ["a large fries", "french fries", 154, "large"],
    ["two cups of 2% milk", "2% milk", 488, "2 cups"],
  ])("%s", (said, key, grams, serving) => {
    const it = one(said);
    expect(it.food?.key).toBe(key);
    expect(it.grams).toBeCloseTo(grams, 0);
    expect(it.serving).toBe(serving);
  });

  it("something it doesn't know is kept, waiting for numbers", () => {
    const r = readMeal("some weird thing I made");
    expect(r.items).toEqual([expect.objectContaining({ food: null, name: "weird thing", cal: null })]);
    expect(r.unknown).toBe(1);
  });

  it("an unknown food with calories said gets them", () => {
    expect(one("grandmas special casserole thing about 500 calories")).toMatchObject({ cal: 500 });
  });

  it("only calories said: one plain item", () => {
    expect(one("800 calories")).toMatchObject({ cal: 800, name: "Food" });
  });

  it("tells food talk apart", () => {
    expect(mentionsFood("2 eggs and toast")).toBe(true);
    expect(mentionsFood("chick fil a nuggets")).toBe(true);
    expect(mentionsFood("finish the history essay")).toBe(false);
    expect(mentionsFood("text mike about the garcia file")).toBe(false);
  });
});

// ── Generated sweep ─────────────────────────────────────────────────────────

const OPENERS = ["", "i had ", "i ate ", "just ate ", "um i had ", "for lunch i had ", "log ", "okay so i just ate ", "yo i had "];

/** How it's said, the food it should be, and grams for ONE of it. */
const FOODS_SAID: [string, string, number][] = [
  ["banana", "banana", 118],
  ["apple", "apple", 182],
  ["chicken breast", "chicken breast", 172],
  ["protein shake", "protein shake with water", 31],
  ["bagel", "bagel", 105],
  ["slice of pizza", "cheese pizza", 107],
  ["big mac", "mcdonald's big mac", 219],
  ["chick fil a sandwich", "chick-fil-a chicken sandwich", 183],
  ["burrito", "burrito", 350],
  ["greek yogurt", "greek yogurt", 170],
  ["granola bar", "nature valley bar", 42],
  ["cup of coffee", "coffee", 240],
  ["bowl of oatmeal", "oatmeal", 234],
  ["glass of milk", "whole milk", 244],
  ["mac and cheese", "mac and cheese", 200],
  ["turkey sandwich", "turkey sandwich", 200],
  ["protein bar", "protein bar", 60],
  ["string cheese", "string cheese", 28],
];

const AMOUNTS: [string, number][] = [
  ["a ", 1],
  ["an ", 1],
  ["1 ", 1],
  ["one ", 1],
  ["2 ", 2],
  ["two ", 2],
  ["half a ", 0.5],
  ["3 ", 3],
];

const JOINS = [" and ", " with ", ", ", " plus ", " and also "];

type Case = [string, [string, number][]];
const cases: Case[] = [];

// Openers × amounts × foods (one food).
for (const o of OPENERS)
  for (const [a, n] of AMOUNTS)
    for (const [said, key, grams] of FOODS_SAID) {
      if (a === "an " && !/^[aeiou]/.test(said)) continue;
      if (a !== "an " && a.startsWith("a") && /^[aeiou]/.test(said)) continue;
      // "a cup of coffee" = 1 cup; "2 cup of coffee" reads oddly, skip containers with numbers.
      if (/^(?:cup|bowl|glass|slice) of/.test(said) && n !== 1) continue;
      cases.push([`${o}${a}${said}`, [[key, grams * n]]]);
    }

// Openers × two foods × the words between them.
for (const o of OPENERS.slice(0, 5))
  for (const j of JOINS)
    for (let x = 0; x < FOODS_SAID.length; x++)
      for (let y = 0; y < FOODS_SAID.length; y += 3) {
        if (x === y) continue;
        const [sa, ka, ga] = FOODS_SAID[x];
        const [sb, kb, gb] = FOODS_SAID[y];
        // A chain item sets the menu: skip pairs where the second food also exists at that chain.
        if (/big mac|chick fil a/.test(sa)) continue;
        if (j === " with " && /^(?:protein shake|coffee|cup of coffee)$/.test(sa)) continue; // "shake with milk" is one food
        cases.push([`${o}${sa}${j}${sb}`, [[ka, ga], [kb, gb]]]);
      }

describe(`generated food sweep: ${cases.length} sentences`, () => {
  it.each(cases)("%s", (said, want) => {
    const r = readMeal(said);
    expect(r.items.map((i) => i.food?.key ?? `?${i.name}`)).toEqual(want.map(([k]) => k));
    r.items.forEach((item, i) => expect(item.grams, item.name).toBeCloseTo(want[i][1], 0));
    expect(r.unknown).toBe(0);
  });
});

describe("generated meals × foods", () => {
  const meals: [string, string][] = [
    ["for breakfast", "breakfast"],
    ["at lunch", "lunch"],
    ["for dinner", "dinner"],
    ["as a snack", "snack"],
    ["late night", "snack"],
    ["for brunch", "breakfast"],
  ];
  const sentences: [string, string, string][] = [];
  for (const [m, meal] of meals)
    for (const [said, key] of FOODS_SAID) {
      sentences.push([`${m} i had a ${said}`, meal, key]);
      sentences.push([`i had a ${said} ${m}`, meal, key]);
    }
  it.each(sentences)("%s", (said, meal, key) => {
    const r = readMeal(said);
    expect(r.meal).toBe(meal);
    expect(r.items.map((i) => i.food?.key)).toEqual([key]);
  });
});

it("library keys are stable ids", () => {
  expect(FOOD_BY_KEY.get("banana")?.name).toBe("Banana");
});
