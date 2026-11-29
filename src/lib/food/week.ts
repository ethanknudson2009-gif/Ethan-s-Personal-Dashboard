/**
 * A food check-in over the last week or few: the numbers Claude needs to say
 * how it's going (averages, goal days, streak, what you eat most). Plain text
 * so it reads well in a chat.
 */
import { averageLogged, type DayTotal } from "./day";
import { loggedStreak } from "./coach";
import type { UsualFood } from "./usual";

/** A day counts as "on goal" within 10% of the calorie goal. */
export const ON_GOAL = 0.1;

export type WeekInput = {
  days: DayTotal[];
  today: string;
  goals: { calories: number | null; protein: number | null };
  top: UsualFood[];
};

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

export function weekReport({ days, today, goals, top }: WeekInput): string {
  const done = days.filter((d) => d.date !== today);
  const logged = done.filter((d) => d.logged);
  const avg = averageLogged(days, today);
  const lines: string[] = [];

  lines.push(`Last ${done.length} full days (${done[0]?.date ?? today} to ${done.at(-1)?.date ?? today}), today not counted:`);
  lines.push(`Logged on ${logged.length} of ${done.length} days. Streak: ${loggedStreak(days)} day(s) in a row.`);
  if (!avg) {
    lines.push("Nothing logged yet, so there's nothing to average.");
    return lines.join("\n");
  }

  const cg = goals.calories;
  const pg = goals.protein;
  lines.push(
    `Average on logged days: ${avg.cal.toLocaleString("en-US")} cal${cg ? ` (goal ${cg.toLocaleString("en-US")}, ${avg.cal >= cg ? "+" : ""}${(avg.cal - cg).toLocaleString("en-US")})` : ""}, ${avg.protein}g protein${pg ? ` (goal ${pg}g)` : ""}.`,
  );
  if (cg) {
    const on = logged.filter((d) => Math.abs(d.cal - cg) <= cg * ON_GOAL).length;
    const over = logged.filter((d) => d.cal > cg * (1 + ON_GOAL)).length;
    const under = logged.length - on - over;
    lines.push(`Calories: ${on} day(s) on goal (±${ON_GOAL * 100}%), ${over} over, ${under} under.`);
  }
  if (pg) lines.push(`Protein goal hit on ${logged.filter((d) => d.protein >= pg).length} of ${logged.length} logged day(s).`);

  lines.push("Each day:");
  for (const d of days) {
    const tag = d.date === today ? " (today, so far)" : "";
    lines.push(`  ${weekday(d.date)} ${d.date}: ${d.logged ? `${d.cal.toLocaleString("en-US")} cal, ${Math.round(d.protein)}g P` : "nothing logged"}${tag}`);
  }

  if (top.length) lines.push(`Eats most: ${top.map((f) => `${f.name} (${f.count}×)`).join(", ")}.`);
  lines.push("Note: some days may be missing foods (a day with very few calories was probably only half logged).");
  return lines.join("\n");
}
