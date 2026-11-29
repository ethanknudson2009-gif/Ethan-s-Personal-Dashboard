"use client";

/**
 * Calories for the last two weeks: one bar a day, a dashed line at your goal,
 * and the exact numbers when you touch a bar.
 */
import { useState } from "react";
import Link from "next/link";
import type { DayTotal } from "@/lib/food/day";
import { FOOD_COLOR } from "./food-colors";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekday = (d: string) => DAY[new Date(`${d}T12:00:00Z`).getUTCDay()];
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function FoodTrend({ days, goal, selected }: { days: DayTotal[]; goal: number | null; selected: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const logged = days.filter((d) => d.logged);
  if (logged.length < 2) return null;

  const W = 320;
  const H = 120;
  const top = 14;
  const max = Math.max(goal ?? 0, ...days.map((d) => d.cal)) * 1.1 || 1;
  const slot = W / days.length;
  const bar = Math.max(6, slot - 6);
  const y = (v: number) => H - (v / max) * (H - top);
  const avg = Math.round(logged.reduce((n, d) => n + d.cal, 0) / logged.length);
  const shown = hover !== null ? days[hover] : null;

  return (
    <section className="rounded-3xl border border-line bg-surface/85 p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">Last 2 weeks</h2>
        <p className="text-xs text-muted tabular-nums" aria-live="polite">
          {shown ? `${weekday(shown.date)} ${short(shown.date)}: ${shown.logged ? `${shown.cal.toLocaleString()} cal · ${Math.round(shown.protein)}g protein` : "nothing logged"}` : `Average ${avg.toLocaleString()} cal`}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="mt-3 w-full overflow-visible" role="img" aria-label={`Daily calories, average ${avg}`} onMouseLeave={() => setHover(null)}>
        {/* Baseline */}
        <line x1={0} x2={W} y1={H} y2={H} stroke="var(--color-line)" strokeWidth={1} />
        {days.map((d, i) => {
          const x = i * slot + (slot - bar) / 2;
          const h = d.logged ? Math.max(3, H - y(d.cal)) : 0;
          const over = goal !== null && d.cal > goal * 1.05;
          const isSel = d.date === selected;
          return (
            <Link key={d.date} href={`/food?d=${d.date}`} aria-label={`${short(d.date)}: ${d.cal} calories`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onTouchStart={() => setHover(i)}>
              {/* A tall invisible target, easier to hit than the bar itself. */}
              <rect x={i * slot} y={0} width={slot} height={H + 18} fill="transparent" />
              {d.logged && (
                <path
                  d={`M${x},${H} v${-(h - 4)} q0,-4 4,-4 h${bar - 8} q4,0 4,4 v${h - 4} z`}
                  fill={over ? "var(--color-danger)" : FOOD_COLOR}
                  opacity={hover === null ? (isSel ? 1 : 0.75) : hover === i ? 1 : 0.4}
                />
              )}
              <text x={i * slot + slot / 2} y={H + 13} textAnchor="middle" fontSize={9} fill={isSel ? "var(--color-ink)" : "var(--color-faint)"}>
                {weekday(d.date)[0]}
              </text>
            </Link>
          );
        })}
        {goal !== null && (
          <>
            <line x1={0} x2={W} y1={y(goal)} y2={y(goal)} stroke="var(--color-muted)" strokeWidth={1} strokeDasharray="4 4" />
            <text x={W} y={y(goal) - 4} textAnchor="end" fontSize={9} fill="var(--color-muted)">
              goal {goal.toLocaleString()}
            </text>
          </>
        )}
      </svg>
    </section>
  );
}
