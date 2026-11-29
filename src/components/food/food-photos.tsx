"use client";

/** Meal photos waiting for Claude, with how to get them logged. */
import { useTransition } from "react";
import { dismissPhotoAction } from "@/app/(app)/food/actions";
import { useTaskSheet } from "@/components/task-sheet";
import { MEAL_LABEL } from "./food-colors";
import type { Meal } from "@/lib/food/speech";

export type WaitingPhoto = { id: string; url: string | null; meal: Meal | null; note: string | null; date: string };

export function FoodPhotos({ photos }: { photos: WaitingPhoto[] }) {
  const sheet = useTaskSheet();
  const [pending, startTransition] = useTransition();
  if (!photos.length) return null;
  return (
    <section className="rounded-3xl border border-warn/40 bg-surface/85 p-4 shadow-card">
      <h2 className="text-xs font-semibold tracking-[0.16em] text-warn uppercase">
        📷 {photos.length} photo{photos.length === 1 ? "" : "s"} waiting for Claude
      </h2>
      <p className="mt-1 text-sm text-muted">Open Claude and say “log my food photos”. You&apos;ll see the list before anything is saved.</p>
      <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {photos.map((p) => (
          <li key={p.id} className="relative w-28 shrink-0">
            {p.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- private signed link, expires in an hour
              <img src={p.url} alt={p.note ?? "Meal photo"} className="h-28 w-28 rounded-2xl object-cover" />
            ) : (
              <div className="h-28 w-28 rounded-2xl bg-raised" />
            )}
            <p className="mt-1 truncate text-[11px] text-muted">{p.meal ? MEAL_LABEL[p.meal] : "Meal"}{p.note ? ` · ${p.note}` : ""}</p>
            <button
              type="button"
              aria-label="Don't log this photo"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const r = await dismissPhotoAction(p.id);
                  if (!r.ok) sheet.toast(r.error);
                })
              }
              className="absolute top-1 right-1 rounded-full bg-black/60 px-1.5 text-xs text-white"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
