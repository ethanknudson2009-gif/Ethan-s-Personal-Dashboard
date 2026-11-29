"use client";

/**
 * The day's food by meal. Tap a food to fix it: resize it (×½ … ×2), change
 * the numbers, move it to another meal, or remove it (with Undo).
 */
import { useState, useTransition } from "react";
import {
  copyFoodsAction,
  deleteFoodsAction,
  restoreFoodsAction,
  saveMyFoodAction,
  scaleFoodAction,
  updateFoodAction,
} from "@/app/(app)/food/actions";
import type { FoodEntry } from "@/lib/food/day";
import { combineMeal } from "@/lib/food/combine";
import type { Meal } from "@/lib/food/speech";
import { addDays } from "@/lib/time";
import { cx, inputClass } from "@/components/ui";
import { useTaskSheet } from "@/components/task-sheet";
import { FoodAddSheet, type Tab } from "./food-add-sheet";
import type { UsualFoods } from "@/lib/food/usual";
import { FOOD_COLOR, MEAL_EMOJI, MEAL_LABEL, MEAL_ORDER } from "./food-colors";

type Opened = { meal: Meal; tab: Tab } | null;

export function FoodLog({
  date,
  meals,
  usual,
  suggestedMeal,
}: {
  date: string;
  meals: Record<Meal, FoodEntry[]>;
  usual: UsualFoods;
  suggestedMeal: Meal;
}) {
  const [open, setOpen] = useState<Opened>(null);
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <>
      {/* The quick ways in, big enough for a thumb. */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["search", "🔎", "Search"],
            ["say", "💬", "Say it"],
            ["photo", "📷", "Photo"],
          ] as const
        ).map(([tab, icon, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setOpen({ meal: suggestedMeal, tab })}
            className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-surface/85 py-3 text-sm font-semibold shadow-card transition active:scale-[0.97]"
          >
            <span className="text-xl" aria-hidden="true">
              {icon}
            </span>
            {label}
          </button>
        ))}
      </div>

      {MEAL_ORDER.map((meal) => (
        <MealSection
          key={meal}
          date={date}
          meal={meal}
          entries={meals[meal]}
          editing={editing}
          onEdit={setEditing}
          onAdd={() => setOpen({ meal, tab: "search" })}
        />
      ))}

      {open && <FoodAddSheet date={date} meal={open.meal} startTab={open.tab} usual={usual} onClose={() => setOpen(null)} />}
    </>
  );
}

function MealSection({
  date,
  meal,
  entries,
  editing,
  onEdit,
  onAdd,
}: {
  date: string;
  meal: Meal;
  entries: FoodEntry[];
  editing: string | null;
  onEdit: (id: string | null) => void;
  onAdd: () => void;
}) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  const cal = entries.reduce((n, e) => n + (e.cal ?? 0), 0);
  const protein = Math.round(entries.reduce((n, e) => n + (e.protein ?? 0), 0));

  function copyYesterday() {
    startTransition(async () => {
      const r = await copyFoodsAction({ from: addDays(date, -1), to: date, meal });
      if (!r.ok) return sheet.toast(r.error);
      sheet.toast(`Copied ${r.count} food${r.count === 1 ? "" : "s"} ✓`, { label: "Undo", run: () => void deleteFoodsAction(r.ids) });
    });
  }

  return (
    <section className="rounded-3xl border border-line bg-surface/85 p-4 shadow-card">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-display text-base font-semibold">
          <span aria-hidden="true">{MEAL_EMOJI[meal]} </span>
          {MEAL_LABEL[meal]}
        </h2>
        {entries.length > 0 && (
          <span className="text-xs text-muted tabular-nums">
            {cal.toLocaleString()} cal{protein ? ` · ${protein}g P` : ""}
          </span>
        )}
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add to ${MEAL_LABEL[meal]}`}
          className="-my-1 flex h-8 w-8 items-center justify-center rounded-full text-lg font-semibold text-black"
          style={{ backgroundColor: FOOD_COLOR }}
        >
          +
        </button>
      </div>

      {entries.length > 0 ? (
        <ul className="rows mt-3 flex flex-col gap-1.5">
          {entries.map((e) => (
            <EntryRow key={`${e.id}:${e.cal}:${e.protein}:${e.name}`} entry={e} open={editing === e.id} onToggle={() => onEdit(editing === e.id ? null : e.id)} />
          ))}
        </ul>
      ) : null}

      {entries.length >= 2 && <SaveAsOne entries={entries} />}

      {entries.length === 0 && (
        <button type="button" onClick={copyYesterday} disabled={pending} className="mt-2 text-xs text-faint hover:text-ink">
          {pending ? "Copying…" : `Same as yesterday's ${MEAL_LABEL[meal].toLowerCase()}?`}
        </button>
      )}
    </section>
  );
}

/** Saves the whole meal as one of your foods, so next time it's one tap in search. */
function SaveAsOne({ entries }: { entries: FoodEntry[] }) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  const combined = combineMeal(entries);
  const [name, setName] = useState<string | null>(null);

  if (!combined) return null;
  if (name === null)
    return (
      <button type="button" onClick={() => setName(combined.name)} className="mt-2 text-xs text-faint hover:text-ink">
        ⭐ Save this meal as one food
      </button>
    );

  return (
    <form
      className="fade-in mt-2 flex items-center gap-2"
      onSubmit={(ev) => {
        ev.preventDefault();
        const finalName = name.trim() || combined.name;
        startTransition(async () => {
          const r = await saveMyFoodAction({ ...combined, name: finalName });
          if (!r.ok) return sheet.toast(r.error);
          setName(null);
          sheet.toast(`Saved “${finalName}” to your foods ✓`);
        });
      }}
    >
      <input
        autoFocus
        value={name}
        onChange={(ev) => setName(ev.target.value)}
        maxLength={120}
        aria-label="Name for this meal"
        className={cx(inputClass, "min-w-0 flex-1 py-1.5 text-sm")}
      />
      <span className="shrink-0 text-xs text-muted tabular-nums">{combined.calories} cal</span>
      <button type="submit" disabled={pending} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-black" style={{ backgroundColor: FOOD_COLOR }}>
        {pending ? "…" : "Save"}
      </button>
      <button type="button" onClick={() => setName(null)} aria-label="Cancel" className="shrink-0 rounded-full px-1.5 text-muted hover:text-ink">
        ✕
      </button>
    </form>
  );
}

function EntryRow({ entry: e, open, onToggle }: { entry: FoodEntry; open: boolean; onToggle: () => void }) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  const [f, setF] = useState({ name: e.name, cal: e.cal?.toString() ?? "", protein: e.protein?.toString() ?? "", carbs: e.carbs?.toString() ?? "", fat: e.fat?.toString() ?? "" });
  const num = (s: string) => (s.trim() === "" ? null : Math.max(0, Number(s.replace(",", ".")) || 0));

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) =>
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) return sheet.toast(r.error ?? "That didn't work");
      if (done) sheet.toast(done);
    });

  function remove() {
    startTransition(async () => {
      const r = await deleteFoodsAction([e.id]);
      if (!r.ok) return sheet.toast(r.error);
      sheet.toast(`Removed ${e.name}`, { label: "Undo", run: () => void restoreFoodsAction(r.removed) });
    });
  }

  return (
    <li className={cx("rounded-xl bg-raised/60", open && "ring-1 ring-line")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{e.name}</span>
          {(e.serving || e.protein) && (
            <span className="block truncate text-xs text-muted">
              {e.serving}
              {e.serving && e.protein ? " · " : ""}
              {e.protein ? `${Math.round(e.protein)}g P` : ""}
              {e.carbs ? ` · ${Math.round(e.carbs)}g C` : ""}
              {e.fat ? ` · ${Math.round(e.fat)}g F` : ""}
            </span>
          )}
        </span>
        <span className={cx("shrink-0 text-sm tabular-nums", e.cal === null ? "text-warn" : "text-muted")}>{e.cal === null ? "? cal" : `${e.cal}`}</span>
      </button>

      {open && (
        <div className="fade-in border-t border-line px-3 pt-2 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {[0.5, 0.75, 1.5, 2].map((k) => (
              <button key={k} type="button" disabled={pending} onClick={() => run(() => scaleFoodAction(e.id, k))} className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold hover:border-muted">
                ×{k === 0.5 ? "½" : k === 0.75 ? "¾" : k === 1.5 ? "1½" : k}
              </button>
            ))}
          </div>
          <form
            className="mt-2"
            onSubmit={(ev) => {
              ev.preventDefault();
              const cal = num(f.cal);
              run(
                () =>
                  updateFoodAction(e.id, {
                    name: f.name.trim() || e.name,
                    cal: cal === null ? null : Math.round(cal),
                    protein: num(f.protein),
                    carbs: num(f.carbs),
                    fat: num(f.fat),
                  }),
                "Saved ✓",
              );
            }}
          >
            <input value={f.name} onChange={(ev) => setF((v) => ({ ...v, name: ev.target.value }))} aria-label="Name" className={cx(inputClass, "w-full text-sm")} />
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(
                [
                  ["cal", "Cal"],
                  ["protein", "P g"],
                  ["carbs", "C g"],
                  ["fat", "F g"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="text-[10px] tracking-wider text-muted uppercase">
                  {label}
                  <input value={f[k]} onChange={(ev) => setF((v) => ({ ...v, [k]: ev.target.value }))} inputMode="decimal" className={cx(inputClass, "mt-0.5 w-full px-2 py-1.5 text-sm")} />
                </label>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <select
                value={e.meal}
                aria-label="Move to meal"
                onChange={(ev) => run(() => updateFoodAction(e.id, { meal: ev.target.value as Meal }), `Moved to ${MEAL_LABEL[ev.target.value as Meal]}`)}
                className={cx(inputClass, "py-1.5 text-sm")}
              >
                {MEAL_ORDER.map((m) => (
                  <option key={m} value={m}>
                    {MEAL_LABEL[m]}
                  </option>
                ))}
              </select>
              <button type="button" onClick={remove} disabled={pending} className="ml-auto rounded-xl px-3 py-1.5 text-sm text-danger hover:bg-danger/10">
                Remove
              </button>
              <button type="submit" disabled={pending} className="rounded-xl px-3 py-1.5 text-sm font-semibold text-black" style={{ backgroundColor: FOOD_COLOR }}>
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </li>
  );
}
