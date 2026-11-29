/**
 * Meals said without "ate" or "had" ("2 big macs and a large fries from
 * mcdonalds") go to Food, while to-dos that mention food ("buy eggs and
 * milk", "pick up 2 pizzas at 6") stay to-dos. Real sentences first, then
 * sweeps over the whole food library.
 */
import { describe, expect, it } from "vitest";
import { looksLikeMeal, parse, type ParseContext } from "./index";
import { parseMany } from "./multi";
import { FOODS } from "../food/library";

const ctx: ParseContext = {
  now: new Date("2026-11-29T17:00:00Z"),
  timeZone: "America/Phoenix",
  spoken: true,
  classes: [
    { id: "h", name: "World History", shortNames: ["history"] },
    { id: "m", name: "College Algebra", shortNames: ["math", "algebra"] },
  ],
  habits: ["Reading", "Drink water"],
};
const type = (said: string) => parse(said, ctx).type;

const MEALS = [
  "2 big macs, large fries and a vanilla shake from mcdonalds",
  "2 big macs large fries and a vanilla shake from mcdonalds",
  "a chicken bowl from chipotle and a coke",
  "chick fil a sandwich and a large waffle fries",
  "2 scrambled eggs and toast",
  "two eggs and a slice of toast",
  "a turkey sandwich and chips",
  "a banana and a protein shake",
  "greek yogurt with granola",
  "a bowl of cereal with milk",
  "3 slices of pepperoni pizza",
  "a footlong turkey from subway",
  "a regular club sub from jersey mikes",
  "a hot dog from costco",
  "large iced coffee from dunkin",
  "a grande caramel frappuccino",
  "half an avocado on toast",
  "6 oz chicken breast and a cup of rice",
  "an apple and peanut butter",
  "2 tacos and a burrito",
  "a big mac",
  "box combo from canes",
  "12 count nuggets",
  "a protein bar",
  "oatmeal with blueberries",
  "a cup of coffee with creamer",
  "2 hot dogs",
];

const TODOS = [
  "buy eggs and milk",
  "pick up 2 pizzas at 6",
  "get coffee with jake tomorrow",
  "bring cookies for the party friday",
  "make dinner tonight",
  "order pizza for the team at 5",
  "eggs and milk",
  "chicken and rice",
  "grab a pizza on the way home tomorrow",
  "meal prep chicken and rice sunday",
  "costco run for chicken",
  "bake 2 dozen cookies for church sunday",
  "lunch with mom on sunday",
  "pizza party friday",
  "history reading due wed",
  "call mike about the 2 loans",
  "finish math homework",
  "drink water",
  "did my reading",
  "pick up a cake for mom's birthday",
];

describe("meals said without 'ate' go to Food", () => {
  for (const said of MEALS) it(said, () => expect(type(said)).toBe("food"));
});

describe("to-dos that mention food stay to-dos", () => {
  for (const said of TODOS) it(said, () => expect(type(said)).not.toBe("food"));
});

describe("the + sheet keeps a meal together (not one to-do per food)", () => {
  for (const said of MEALS.slice(0, 6)) it(said, () => expect(parseMany(said, ctx).length).toBe(1));
});

// Every 7th library food, so the sweep stays quick but covers every kind and brand.
// Names with words that always meant food ("protein", "drink", "lunch"…) are left
// out: those were decided by the older food-word rule before this one runs.
const OLD_FOOD_WORDS = /\b(?:eat|drink|breakfast|lunch|dinner|snack|protein|scrambled)\b/;
const plainName = (n: string) => n.toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();
const SAMPLE = FOODS.filter((f, i) => i % 7 === 0 && !OLD_FOOD_WORDS.test(plainName(f.name)));
/** How you'd say it: restaurant food with the restaurant ("bowl from panda express"). */
const say = (f: (typeof FOODS)[number]) => (f.brand ? `${plainName(f.name)} from ${plainName(f.brand)}` : plainName(f.name));

describe("library sweep", () => {
  it(`"2 <food>" and "a <food>" are meals (${SAMPLE.length} foods)`, () => {
    const wrong: string[] = [];
    for (const f of SAMPLE) for (const said of [`2 ${say(f)}`, `a ${say(f)}`]) if (!looksLikeMeal(said)) wrong.push(said);
    expect(wrong.slice(0, 15), `${wrong.length} not read as a meal`).toEqual([]);
  });

  it("with a day, a time, or a to-do verb they are never meals", () => {
    const wrong: string[] = [];
    for (const f of SAMPLE) {
      const name = plainName(f.name);
      for (const said of [`2 ${name} tomorrow`, `buy 2 ${name}`, `pick up a ${name} at 5`, `${name} due friday`, `get a ${name} for mom tonight`])
        if (type(said) === "food") wrong.push(said);
    }
    expect(wrong.slice(0, 15), `${wrong.length} wrongly read as food`).toEqual([]);
  });
});
