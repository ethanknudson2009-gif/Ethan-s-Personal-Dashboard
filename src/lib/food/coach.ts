/**
 * Food coach: a few short, friendly notes from the numbers you already
 * logged. No diet rules, no guilt: just "here's where you are".
 */
import type { DayTotal, Totals } from "./day";

export type Tip = { tone: "good" | "info" | "nudge"; text: string };

type Input = {
  totals: Totals;
  goals: { calories: number | null; protein: number | null };
  isToday: boolean;
  /** Hour of the day now (0–23), for "protein is behind for this time of day". */
  hour: number;
  trend: DayTotal[];
  missing: number;
};

/** Days logged in a row, counting back from the last day of the trend (today doesn't break it if empty yet). */
export function loggedStreak(trend: DayTotal[]): number {
  let n = 0;
  for (let i = trend.length - 1; i >= 0; i--) {
    if (trend[i].logged) n++;
    else if (i === trend.length - 1) continue;
    else break;
  }
  return n;
}

export function foodTips({ totals, goals, isToday, hour, trend, missing }: Input): Tip[] {
  const tips: Tip[] = [];
  const nothing = totals.cal === 0 && missing === 0;

  if (!goals.calories && !goals.protein) {
    tips.push({ tone: "info", text: "Set goals: put in your weight and plan and it suggests calories and protein for you." });
  }

  if (missing) tips.push({ tone: "nudge", text: `${missing} food${missing === 1 ? " has" : "s have"} no calories yet. Tap ${missing === 1 ? "it" : "them"} to add a number.` });

  if (goals.protein && !nothing) {
    const left = Math.round(goals.protein - totals.protein);
    if (left <= 0) tips.push({ tone: "good", text: `Protein goal hit (${Math.round(totals.protein)} g). 💪` });
    else if (isToday && hour >= 15 && totals.protein < goals.protein * 0.5)
      tips.push({ tone: "nudge", text: `Protein is behind: ${left} g to go. Chicken, Greek yogurt, eggs, tuna or a shake are easy wins.` });
  }

  if (goals.calories && !nothing) {
    const diff = totals.cal - goals.calories;
    if (diff > 150) tips.push({ tone: "info", text: `${diff.toLocaleString()} over today. One day doesn't matter much; your weekly average does.` });
    else if (!isToday && Math.abs(diff) <= 150) tips.push({ tone: "good", text: "Right on your calorie goal that day. 🎯" });
  }

  const past = trend.filter((d) => d.logged).slice(0, -1);
  if (goals.calories && past.length >= 4) {
    const avg = Math.round(past.reduce((n, d) => n + d.cal, 0) / past.length);
    const off = avg - goals.calories;
    if (Math.abs(off) <= goals.calories * 0.07) tips.push({ tone: "good", text: `Your recent average is ${avg.toLocaleString()} cal a day, right around your goal.` });
    else tips.push({ tone: "info", text: `Your recent average is ${avg.toLocaleString()} cal a day, about ${Math.abs(off).toLocaleString()} ${off > 0 ? "over" : "under"} your goal.` });
  }

  const streak = loggedStreak(trend);
  if (streak >= 3) tips.push({ tone: "good", text: `Logged ${streak} days in a row. 🔥` });

  return tips.slice(0, 3);
}
