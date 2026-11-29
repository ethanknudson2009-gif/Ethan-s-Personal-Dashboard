"use client";

/**
 * The top of the Food page: a ring for calories (left or over), bars for
 * protein, carbs and fat, and the goals editor (it can suggest goals from
 * your weight and plan).
 */
import { useEffect, useState, useTransition } from "react";
import { setFoodGoalsAction, suggestGoalsAction } from "@/app/(app)/food/actions";
import type { Totals } from "@/lib/food/day";
import type { FoodPlan } from "@/lib/food/goals";
import { cx, inputClass } from "@/components/ui";
import { useTaskSheet } from "@/components/task-sheet";
import { FOOD_COLOR, MACRO_COLOR } from "./food-colors";

type Goals = { calories: number | null; protein: number | null; carbs: number | null; fat: number | null };

function CalorieRing({ eaten, goal }: { eaten: number; goal: number | null }) {
  const [shown, setShown] = useState(0);
  const ratio = goal ? Math.min(1, eaten / goal) : eaten > 0 ? 1 : 0;
  const over = goal !== null && eaten > goal;
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(ratio));
    return () => cancelAnimationFrame(id);
  }, [ratio]);
  const size = 132;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = over ? "var(--color-danger)" : FOOD_COLOR;
  const big = goal ? Math.abs(goal - eaten) : eaten;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={goal ? `${eaten} of ${goal} calories` : `${eaten} calories`}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          className="ring-progress"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-[28px] font-semibold tabular-nums">{big.toLocaleString()}</span>
        <span className="mt-1 text-[10px] tracking-wider text-muted uppercase">{goal ? (over ? "cal over" : "cal left") : "cal eaten"}</span>
      </div>
    </div>
  );
}

function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number | null; color: string }) {
  const pct = goal ? Math.min(100, (value / goal) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold">{label}</span>
        <span className="text-muted tabular-nums">
          {Math.round(value)}
          {goal ? ` / ${goal}` : ""} g
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-raised">
        {goal ? <div className="bar-grow h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} /> : null}
      </div>
    </div>
  );
}

export function FoodSummary({
  totals,
  goals,
  bodyWeightLb,
  plan,
  label,
}: {
  totals: Totals;
  goals: Goals;
  bodyWeightLb: number | null;
  plan: FoodPlan | null;
  label: string;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <section className="hero hero-food rounded-3xl border bg-surface/80 p-5 shadow-card" style={{ borderColor: `${FOOD_COLOR}55` }}>
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-semibold tracking-[0.16em] uppercase" style={{ color: FOOD_COLOR }}>
          {label}
        </p>
        <button type="button" onClick={() => setEditing((v) => !v)} className="-my-2 px-1 py-2 text-xs text-muted hover:text-ink" aria-expanded={editing}>
          {goals.calories ? "Goals" : "Set goals"}
        </button>
      </div>
      <div className="mt-3 flex items-center gap-5">
        <CalorieRing eaten={totals.cal} goal={goals.calories} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-sm whitespace-nowrap text-muted">
            <span className="font-display text-lg font-semibold text-ink tabular-nums">{totals.cal.toLocaleString()}</span>
            {goals.calories ? ` / ${goals.calories.toLocaleString()} cal` : " cal eaten"}
          </p>
          <MacroBar label="Protein" value={totals.protein} goal={goals.protein} color={MACRO_COLOR.protein} />
          <MacroBar label="Carbs" value={totals.carbs} goal={goals.carbs} color={MACRO_COLOR.carbs} />
          <MacroBar label="Fat" value={totals.fat} goal={goals.fat} color={MACRO_COLOR.fat} />
        </div>
      </div>
      {editing && <GoalsForm goals={goals} bodyWeightLb={bodyWeightLb} plan={plan} onDone={() => setEditing(false)} />}
    </section>
  );
}

const PLANS: { id: FoodPlan; label: string; hint: string }[] = [
  { id: "cut", label: "Lose", hint: "lose fat" },
  { id: "maintain", label: "Maintain", hint: "stay the same" },
  { id: "bulk", label: "Gain", hint: "build muscle" },
];

function GoalsForm({ goals, bodyWeightLb, plan, onDone }: { goals: Goals; bodyWeightLb: number | null; plan: FoodPlan | null; onDone: () => void }) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  const [weight, setWeight] = useState(bodyWeightLb?.toString() ?? "");
  const [pickedPlan, setPlan] = useState<FoodPlan>(plan ?? "maintain");
  const [g, setG] = useState({
    calories: goals.calories?.toString() ?? "",
    protein: goals.protein?.toString() ?? "",
    carbs: goals.carbs?.toString() ?? "",
    fat: goals.fat?.toString() ?? "",
  });
  const num = (s: string) => (s.trim() === "" ? null : Math.round(Number(s)));

  function suggest() {
    const w = Number(weight);
    if (!w) return sheet.toast("Put in your weight first");
    startTransition(async () => {
      const r = await suggestGoalsAction(w, pickedPlan);
      if (!r.ok) return sheet.toast(r.error);
      setG({ calories: String(r.goals.calories), protein: String(r.goals.protein), carbs: String(r.goals.carbs), fat: String(r.goals.fat) });
    });
  }

  return (
    <form
      className="fade-in mt-4 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await setFoodGoalsAction({
            calories: num(g.calories),
            protein: num(g.protein),
            carbs: num(g.carbs),
            fat: num(g.fat),
            bodyWeightLb: weight.trim() ? Number(weight) : null,
            plan: pickedPlan,
          });
          if (!r.ok) return sheet.toast(r.error);
          sheet.toast("Goals saved ✓");
          onDone();
        });
      }}
    >
      <div className="flex items-center gap-2">
        <label htmlFor="body-weight" className="text-sm text-muted">
          Your weight
        </label>
        <input id="body-weight" value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" placeholder="160" className={cx(inputClass, "w-20 min-w-0")} />
        <span className="text-sm text-muted">lb</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Plan">
          {PLANS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={pickedPlan === p.id}
              title={p.hint}
              onClick={() => setPlan(p.id)}
              className={cx("rounded-xl border px-2 py-1.5 text-xs font-semibold", pickedPlan === p.id ? "border-transparent text-black" : "border-line text-muted")}
              style={pickedPlan === p.id ? { backgroundColor: FOOD_COLOR } : undefined}
            >
              {p.label}
              <span className={cx("block text-[10px] font-normal", pickedPlan === p.id ? "text-black/70" : "text-faint")}>{p.hint}</span>
            </button>
          ))}
      </div>
      <button type="button" onClick={suggest} disabled={pending} className="mt-2 w-full rounded-xl bg-raised py-2 text-sm font-semibold">
        ✨ Suggest goals for me
      </button>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {(
          [
            ["calories", "Calories"],
            ["protein", "Protein g"],
            ["carbs", "Carbs g"],
            ["fat", "Fat g"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="text-[10px] tracking-wider text-muted uppercase">
            {label}
            <input value={g[k]} onChange={(e) => setG((v) => ({ ...v, [k]: e.target.value }))} inputMode="numeric" className={cx(inputClass, "mt-1 w-full px-2 text-sm normal-case")} />
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-faint">A starting point, not medical advice. Adjust after a couple of weeks based on how you feel and your weight trend.</p>
      <button type="submit" disabled={pending} className="mt-3 w-full rounded-xl py-2.5 text-sm font-semibold text-black" style={{ backgroundColor: FOOD_COLOR }}>
        Save goals
      </button>
    </form>
  );
}
