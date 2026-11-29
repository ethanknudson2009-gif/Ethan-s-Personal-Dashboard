"use client";

/**
 * Your saved foods (custom foods, scanned barcodes, saved meals), so you can
 * see them and remove the ones you don't want. Removing has Undo.
 */
import { useState, useTransition } from "react";
import { deleteMyFoodAction, saveMyFoodAction } from "@/app/(app)/food/actions";
import { useTaskSheet } from "@/components/task-sheet";
import { cx } from "@/components/ui";

export type SavedFood = {
  id: string;
  name: string;
  brand: string | null;
  serving: string;
  grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  barcode: string | null;
};

export function MyFoods({ foods }: { foods: SavedFood[] }) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState<Set<string>>(new Set());
  if (!foods.length) return null;
  const shown = foods.filter((f) => !gone.has(f.id));

  function remove(f: SavedFood) {
    setGone((s) => new Set(s).add(f.id));
    startTransition(async () => {
      const r = await deleteMyFoodAction(f.id);
      if (!r.ok) {
        setGone((s) => {
          const n = new Set(s);
          n.delete(f.id);
          return n;
        });
        return sheet.toast(r.error);
      }
      sheet.toast(`Removed ${f.name}`, {
        label: "Undo",
        run: () => void saveMyFoodAction({ name: f.name, brand: f.brand, serving: f.serving, grams: f.grams, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat, barcode: f.barcode }),
      });
    });
  }

  return (
    <section className="rounded-3xl border border-line bg-surface/85 p-4 shadow-card">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 text-left">
        <h2 className="flex-1 text-xs font-semibold tracking-[0.16em] text-muted uppercase">⭐ My foods ({shown.length})</h2>
        <span className={cx("text-muted transition-transform", open && "rotate-180")} aria-hidden="true">
          ⌄
        </span>
      </button>
      {open && (
        <>
          <p className="mt-1 text-xs text-faint">Foods you made, scanned or saved from a meal. They show first when you search.</p>
          <ul className="rows mt-3 flex flex-col gap-1.5">
            {shown.map((f) => (
              <li key={f.id} className="flex items-center gap-2 rounded-xl bg-raised/60 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">
                    {f.name}
                    {f.barcode && (
                      <span className="ml-1 text-[11px] text-faint" title="Has a barcode">
                        ▦
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {f.brand ? `${f.brand} · ` : ""}
                    {f.serving} · {Math.round(f.protein)}g P
                  </span>
                </span>
                <span className="shrink-0 text-sm text-muted tabular-nums">{f.calories}</span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(f)}
                  aria-label={`Remove ${f.name}`}
                  className="shrink-0 rounded-full px-2 py-1 text-muted hover:bg-raised hover:text-ink"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
