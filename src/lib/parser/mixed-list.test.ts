/**
 * One breath, many kinds of things: "speech journal due friday, bench 3x10 at
 * 135, spent 12 on chipotle and primary send mike the henderson files by 5"
 * is 4 items (school, gym, money, work), not 2. A list splits wherever the
 * kind of thing changes, while a workout said as a list stays one workout.
 *
 * Sweeps every order of 4 out of 6 kinds, joined with commas, ", and",
 * "and" or sentences.
 */
import { describe, expect, it } from "vitest";
import { fromLocal, toLocalDate } from "@/lib/time";
import type { ParseContext } from "./index";
import { parseMany } from "./multi";
import { normalizeSpoken } from "./spoken";

const PHX = "America/Phoenix";
const classes = [
  { id: "speech", name: "Speech" },
  { id: "eng", name: "English 1010", shortNames: ["english"] },
  { id: "alg", name: "College Algebra", shortNames: ["algebra", "math"] },
  { id: "wh", name: "World History", shortNames: ["history"] },
];
// "Now" = Monday Nov 30, 2026, 9:00 AM in Phoenix.
const base: ParseContext = { now: fromLocal("2026-11-30", { hour: 9, minute: 0 }, PHX), timeZone: PHX, classes, habits: ["read"], spoken: true };
const hear = (said: string) => parseMany(normalizeSpoken(said), { ...base, caseSource: said });
const local = (d: Date) => toLocalDate(d, PHX);
const hourOf = (d: Date) => Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: PHX }).format(d));

describe("the sentence from the presentation", () => {
  const said = "speech journal due friday, bench 3x10 at 135, spent 12 on chipotle and primary send mike the henderson files by 5";
  const items = hear(said);

  it("is 4 items", () => expect(items.map((x) => x.draft.type)).toEqual(["homework", "workout", "expense", "task"]));
  it("1. Speech journal, Friday", () => {
    const d = items[0].draft;
    expect(d.className).toBe("Speech");
    expect(d.title.toLowerCase()).toContain("journal");
    expect(local(d.when!.dueAt)).toBe("2026-12-04");
  });
  it("2. bench press 3x10 at 135", () => expect(items[1].text).toBe("bench 3x10 at 135"));
  it("3. $12 Chipotle", () => {
    expect(items[2].draft.amount).toBe(12);
    expect(items[2].draft.title).toMatch(/chipotle/i);
  });
  it("4. Send Mike the Henderson files, work, today 5 PM", () => {
    const d = items[3].draft;
    expect(d.area).toBe("work");
    expect(d.title).toMatch(/^Send Mike the henderson files$/i);
    expect(local(d.when!.dueAt)).toBe("2026-11-30");
    expect(hourOf(d.when!.dueAt)).toBe(17);
  });
});

describe("kinds that belong together stay together", () => {
  it("a workout said as a list is one workout", () => {
    expect(hear("bench 3x10 at 135, squat 5x5 at 225 and 3 sets of 12 curls")).toHaveLength(1);
    expect(hear("bench 3x10 at 135 then squat 5x5 at 225")).toHaveLength(1);
  });
  it("a shopping list is one to-do", () => {
    expect(hear("buy milk, 2 pizzas and eggs")).toHaveLength(1);
    expect(hear("pick up my prescription friday, a protein shake")).toHaveLength(1);
  });
  it("'the library book' is a book, not booking something", () => {
    expect(hear("return the library book tomorrow")).toHaveLength(1);
    expect(hear("call mike book a flight")).toHaveLength(2);
  });
  it("a meal after a sentence break is its own item", () =>
    expect(hear("Paid 40 for gas. 2 scrambled eggs and toast.").map((x) => x.draft.type)).toEqual(["expense", "food"]));
  it("a whole workout with a to-do at the end splits only the to-do", () =>
    expect(hear("bench 3x10 at 135, squat 5x5 at 225, then email mike the appraisal").map((x) => x.draft.type)).toEqual(["workout", "task"]));
  it("homework details stay notes", () => expect(hear("english essay due friday, 5 pages, 3 sources")).toHaveLength(1));
  it("two separate expenses are two", () => expect(hear("spent 12 on chipotle, spent 5 on coffee").map((x) => x.draft.type)).toEqual(["expense", "expense"]));
  it("a place said before a to-do sets its area", () => {
    const [, work] = hear("spent 12 on chipotle and primary send mike the henderson files by 5");
    expect(work.draft.area).toBe("work");
  });
});

// ── Sweep ───────────────────────────────────────────────────────────────────

type Kind = "school" | "gym" | "money" | "work" | "food" | "errand";
const SAID: Record<Kind, string[]> = {
  school: ["speech journal due friday", "english essay due thursday", "algebra quiz on wednesday", "history reading due tomorrow"],
  gym: ["bench 3x10 at 135", "squat 5x5 at 225", "3 sets of 12 curls", "deadlift 3x5 at 275"],
  money: ["spent 12 on chipotle", "paid 40 for gas", "spent 25 at target", "spent 8 on coffee"],
  work: ["primary send mike the henderson files by 5", "call mike about the johnson file tomorrow", "email the appraisal to mike by friday", "primary upload the garcia paystubs by noon"],
  food: ["2 big macs from mcdonalds", "a chicken bowl from chipotle", "2 scrambled eggs and toast", "a protein shake"],
  errand: ["buy milk tomorrow", "clean my room tonight", "pick up my prescription friday", "return the library book tomorrow"],
};
const TYPE: Record<Kind, string[]> = {
  school: ["homework"],
  gym: ["workout"],
  money: ["expense"],
  work: ["task"],
  food: ["food"],
  errand: ["task"],
};
const KINDS = Object.keys(SAID) as Kind[];

type Join = { name: string; join: (parts: string[]) => string; lastOk: (k: Kind) => boolean };
const JOINS: Join[] = [
  { name: "commas", join: (p) => p.join(", "), lastOk: () => true },
  { name: "commas + ', and'", join: (p) => `${p.slice(0, -1).join(", ")}, and ${p[p.length - 1]}`, lastOk: () => true },
  // After a bare "and", a meal or a plain errand reads as part of the thing before ("eggs and toast").
  { name: "commas + 'and'", join: (p) => `${p.slice(0, -1).join(", ")} and ${p[p.length - 1]}`, lastOk: (k) => k !== "food" && k !== "errand" },
  { name: "sentences", join: (p) => p.map((x) => `${x[0].toUpperCase()}${x.slice(1)}.`).join(" "), lastOk: () => true },
];

const cases: [string, Kind[]][] = [];
let n = 0;
for (const a of KINDS)
  for (const b of KINDS)
    for (const c of KINDS)
      for (const d of KINDS) {
        const kinds = [a, b, c, d];
        if (new Set(kinds).size !== 4) continue;
        // Food right after an errand ("buy milk, a protein shake") is more shopping on purpose; tested above.
        if (kinds.some((k, i) => k === "food" && kinds[i - 1] === "errand")) continue;
        for (const j of JOINS) {
          if (!j.lastOk(d)) continue;
          n++;
          // Rotate the phrasing so every way of saying each kind shows up.
          const parts = kinds.map((k, i) => SAID[k][(n + i) % SAID[k].length]);
          cases.push([`${j.name}: ${j.join(parts)}`, kinds]);
        }
      }

describe(`mixed-kind lists: ${cases.length} sentences`, () => {
  it.each(cases)("%s", (label, kinds) => {
    const said = label.slice(label.indexOf(": ") + 2);
    const items = hear(said);
    expect(
      items.map((x) => x.draft.type),
      items.map((x) => x.text).join(" | "),
    ).toEqual(kinds.map((k) => TYPE[k][0]));
  });
});
