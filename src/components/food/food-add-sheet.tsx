"use client";

/**
 * Adding food, five ways: search (your foods, our library, USDA), say or
 * type a whole meal, snap a photo for Claude, scan a barcode, or type the numbers.
 * Every way shows what will be saved before it's saved.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import {
  addFoodsAction,
  deleteFoodsAction,
  findBarcodeAction,
  libraryFoodsAction,
  readMealAction,
  saveMyFoodAction,
  savePhotoAction,
  searchFoodsAction,
  type NewFood,
  type ReadResult,
} from "@/app/(app)/food/actions";
import type { FoodChoice } from "@/lib/food/search";
import type { Meal } from "@/lib/food/speech";
import { macrosAt, portionLabel, portionOptions, withBrand } from "@/lib/food/portion";
import { createClient } from "@/lib/supabase/browser";
import { cx, inputClass } from "@/components/ui";
import { useTaskSheet } from "@/components/task-sheet";
import { FOOD_COLOR, MEAL_LABEL, MEAL_ORDER } from "./food-colors";
import { BarcodeScanner } from "./barcode-scanner";
import { OFF_CREDIT } from "@/lib/food/off";
import { isProductCode } from "@/lib/food/barcode";
import { suggestionsFor, type UsualFood, type UsualFoods } from "@/lib/food/usual";

export type QuickFood = UsualFood;

export type Tab = "search" | "say" | "photo" | "barcode" | "custom";
const TABS: { id: Tab; label: string }[] = [
  { id: "search", label: "Search" },
  { id: "say", label: "Say it" },
  { id: "photo", label: "Photo" },
  { id: "barcode", label: "Barcode" },
  { id: "custom", label: "Custom" },
];

const ORIGIN: Record<FoodChoice["origin"], string> = { mine: "Mine", library: "", usda: "USDA", off: "OFF" };

export function FoodAddSheet({
  date,
  meal: startMeal,
  usual,
  startTab = "search",
  onClose,
}: {
  date: string;
  meal: Meal;
  usual: UsualFoods;
  startTab?: Tab;
  onClose: () => void;
}) {
  const sheet = useTaskSheet();
  const [tab, setTab] = useState<Tab>(startTab);
  const [meal, setMeal] = useState<Meal>(startMeal);
  const [pending, startTransition] = useTransition();

  /** Saves, closes, and offers Undo. */
  function save(items: NewFood[], source: "library" | "manual" | "voice" | "barcode" | "photo", what: string) {
    startTransition(async () => {
      const r = await addFoodsAction({ date, meal, items, source });
      if (!r.ok) return sheet.toast(r.error);
      onClose();
      sheet.toast(`Added ${what} ✓`, { label: "Undo", run: () => void deleteFoodsAction(r.ids) });
    });
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fade-in fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add food"
        onClick={(e) => e.stopPropagation()}
        className="sheet-in flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-card md:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Add food</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full px-2 py-1 text-muted hover:bg-raised hover:text-ink">
            ✕
          </button>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto" role="radiogroup" aria-label="Meal">
          {MEAL_ORDER.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={meal === m}
              onClick={() => setMeal(m)}
              className={cx("shrink-0 rounded-full border px-3 py-1 text-xs font-semibold", meal === m ? "border-transparent text-black" : "border-line text-muted")}
              style={meal === m ? { backgroundColor: FOOD_COLOR } : undefined}
            >
              {MEAL_LABEL[m]}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-5 gap-1 rounded-2xl bg-raised p-1" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cx("rounded-xl py-1.5 text-[11px] font-semibold", tab === t.id ? "bg-surface text-ink shadow-card" : "text-muted")}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {tab === "search" && <SearchTab meal={meal} recent={suggestionsFor(usual, meal)} pending={pending} onAdd={(item) => save([item], "library", item.name)} />}
          {tab === "say" && <SayTab pending={pending} onMeal={setMeal} onAdd={(items) => save(items, "voice", items.length === 1 ? items[0].name : `${items.length} foods`)} />}
          {tab === "photo" && (
            <PhotoTab
              date={date}
              meal={meal}
              pending={pending}
              onSearch={() => setTab("search")}
              onDone={onClose}
              onAdd={(items) => save(items, "photo", items.length === 1 ? items[0].name : `${items.length} foods`)}
            />
          )}
          {tab === "barcode" && <BarcodeTab pending={pending} onAdd={(item) => save([item], "barcode", item.name)} />}
          {tab === "custom" && <CustomTab pending={pending} onAdd={(item) => save([item], "manual", item.name)} />}
        </div>
      </div>
    </div>
  );
}

// ── Search ──────────────────────────────────────────────────────────────────

function SearchTab({ meal, recent, pending, onAdd }: { meal: Meal; recent: QuickFood[]; pending: boolean; onAdd: (item: NewFood) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FoodChoice[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<FoodChoice | null>(null);
  const asked = useRef(0);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    const n = ++asked.current;
    const id = setTimeout(async () => {
      setSearching(true);
      const r = await searchFoodsAction(query);
      if (n === asked.current) {
        setResults(r);
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  if (picked) return <AmountPicker food={picked} pending={pending} onBack={() => setPicked(null)} onAdd={onAdd} />;

  const short = q.trim().length < 2;
  return (
    <div>
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search 14,000+ foods"
        className={cx(inputClass, "w-full")}
        enterKeyHint="search"
        aria-label="Search foods"
      />
      {short ? (
        recent.length > 0 ? (
          <>
            <p className="mt-4 mb-1.5 text-xs font-semibold tracking-[0.14em] text-muted uppercase">Your usual {MEAL_LABEL[meal].toLowerCase()}</p>
            <ul className="flex flex-col gap-1">
              {recent.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => onAdd(f)}
                    className="flex w-full items-center gap-2 rounded-xl bg-raised/60 px-3 py-2.5 text-left text-sm hover:bg-raised"
                  >
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">
                      {f.serving ? `${f.serving} · ` : ""}
                      {f.cal ?? "?"} cal
                    </span>
                    <span className="shrink-0 text-base font-semibold" style={{ color: FOOD_COLOR }} aria-hidden="true">
                      +
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted">Type at least two letters. Restaurants work too: “mcdonalds fries”, “starbucks latte”.</p>
        )
      ) : (
        <ul className="mt-3 flex flex-col gap-1" aria-busy={searching}>
          {results.map((f) => (
            <li key={f.key}>
              <button type="button" onClick={() => setPicked(f)} className="flex w-full items-center gap-2 rounded-xl bg-raised/60 px-3 py-2.5 text-left hover:bg-raised">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{f.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {f.brand ? `${f.brand} · ` : ""}
                    {f.serving}
                  </span>
                </span>
                {ORIGIN[f.origin] && <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[10px] text-faint">{ORIGIN[f.origin]}</span>}
                <span className="shrink-0 text-xs text-muted tabular-nums">{f.cal} cal</span>
              </button>
            </li>
          ))}
          {!searching && results.length === 0 && <li className="px-1 py-3 text-sm text-muted">No match. Try fewer words, or use Custom.</li>}
          {searching && results.length === 0 && <li className="px-1 py-3 text-sm text-muted">Looking…</li>}
        </ul>
      )}
    </div>
  );
}

function AmountPicker({ food, pending, onBack, onAdd, backLabel = "← Back to results" }: { food: FoodChoice; pending: boolean; onBack: () => void; onAdd: (item: NewFood) => void; backLabel?: string }) {
  const options = portionOptions(food);
  const [optionId, setOptionId] = useState(options[0].id);
  const [qtyText, setQtyText] = useState("1");
  const option = options.find((o) => o.id === optionId) ?? options[0];
  const qty = Math.max(0, Number(qtyText.replace(",", ".")) || 0);
  const m = macrosAt(food, qty * option.grams);

  const pickOption = (id: string) => {
    setOptionId(id);
    // Grams and ounces start at one normal serving's worth, not "1 g".
    const o = options.find((x) => x.id === id);
    if (o && (id === "g" || id === "oz" || id === "fl oz")) setQtyText(String(Math.round(food.grams / o.grams)));
    else if (qty > 20) setQtyText("1");
  };

  return (
    <div className="fade-in">
      <button type="button" onClick={onBack} className="text-xs text-muted hover:text-ink">
        {backLabel}
      </button>
      <p className="mt-2 font-display text-lg leading-snug font-semibold">{food.name}</p>
      <p className="text-xs text-muted">
        {food.brand ? `${food.brand} · ` : ""}1 serving = {food.serving}
        {food.origin === "usda" ? " · USDA" : food.origin === "off" ? " · Open Food Facts" : ""}
      </p>

      <div className="mt-4 flex items-center gap-2">
        <button type="button" aria-label="Less" onClick={() => setQtyText(String(Math.max(0.25, Math.round((qty - (qty > 1 ? 1 : 0.25)) * 100) / 100)))} className="h-11 w-11 rounded-xl bg-raised text-lg">
          −
        </button>
        <input value={qtyText} onChange={(e) => setQtyText(e.target.value)} inputMode="decimal" aria-label="How many" className={cx(inputClass, "w-20 text-center text-lg tabular-nums")} />
        <button type="button" aria-label="More" onClick={() => setQtyText(String(Math.round((qty + (qty >= 1 ? 1 : 0.25)) * 100) / 100))} className="h-11 w-11 rounded-xl bg-raised text-lg">
          +
        </button>
        <select value={optionId} onChange={(e) => pickOption(e.target.value)} aria-label="Unit" className={cx(inputClass, "w-0 min-w-0 flex-1 truncate")}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.id === "serving" ? `× ${o.label}` : o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <span className="text-xs text-faint">Servings:</span>
        {[0.5, 1, 1.5, 2, 3].map((n) => {
          const on = optionId === "serving" && qty === n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              onClick={() => { setOptionId("serving"); setQtyText(String(n)); }}
              className={cx("rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap", on ? "border-transparent text-black" : "border-line text-muted hover:text-ink")}
              style={on ? { backgroundColor: FOOD_COLOR } : undefined}
            >
              {n === 0.5 ? "½" : n === 1.5 ? "1½" : n}
            </button>
          );
        })}
      </div>

      <MacroLine cal={m.cal} protein={m.protein} carbs={m.carbs} fat={m.fat} />

      <button
        type="button"
        disabled={pending || qty <= 0}
        onClick={() =>
          onAdd({ name: withBrand(food.name, food.brand), serving: portionLabel(food, option, qty), grams: m.grams, cal: m.cal, protein: m.protein, carbs: m.carbs, fat: m.fat, foodKey: food.key })
        }
        className="mt-4 w-full rounded-xl py-3 text-sm font-semibold text-black disabled:opacity-40"
        style={{ backgroundColor: FOOD_COLOR }}
      >
        Add {m.cal} cal
      </button>
    </div>
  );
}

/** Grams for reading: whole numbers, with one decimal only under 10 g ("2.4g", "41g"). */
const g = (v: number | null) => (v === null ? "–" : v < 10 ? Math.round(v * 10) / 10 : Math.round(v));

export function MacroLine({ cal, protein, carbs, fat }: { cal: number | null; protein: number | null; carbs: number | null; fat: number | null }) {
  return (
    <dl className="mt-4 grid grid-cols-4 gap-2 rounded-2xl bg-raised/60 p-3 text-center">
      {[
        ["Calories", cal ?? "?", ""],
        ["Protein", g(protein), "g"],
        ["Carbs", g(carbs), "g"],
        ["Fat", g(fat), "g"],
      ].map(([label, value, unit]) => (
        <div key={label}>
          <dt className="text-[10px] tracking-wider text-muted uppercase">{label}</dt>
          <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums">
            {value}
            <span className="text-xs font-normal text-muted">{unit}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ── Say it ─────────────────────────────────────────────────────────────────

function SayTab({ pending, onMeal, onAdd }: { pending: boolean; onMeal: (m: Meal) => void; onAdd: (items: NewFood[]) => void }) {
  const [text, setText] = useState("");
  const [read, setRead] = useState<ReadResult | null>(null);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [fixes, setFixes] = useState<Record<number, string>>({});
  const [reading, startReading] = useTransition();

  function readIt() {
    if (!text.trim()) return;
    startReading(async () => {
      const r = await readMealAction(text);
      setRead(r);
      setSkip(new Set());
      setFixes({});
      if (r.meal) onMeal(r.meal);
    });
  }

  const chosen = (read?.items ?? [])
    .map((item, i) => ({ item, i }))
    .filter(({ i }) => !skip.has(i))
    .map(({ item, i }) => {
      const fixed = fixes[i] !== undefined && fixes[i] !== "" ? Math.round(Number(fixes[i])) : null;
      return { item, i, cal: fixed !== null && Number.isFinite(fixed) ? fixed : item.cal };
    });
  const total = chosen.reduce((n, c) => n + (c.cal ?? 0), 0);

  return (
    <div>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setRead(null);
        }}
        rows={3}
        placeholder="“2 eggs, toast with butter and a glass of oj” or “chicken bowl from chipotle and a coke”"
        className={cx(inputClass, "w-full resize-none")}
        aria-label="What did you eat?"
      />
      <p className="mt-1 text-xs text-faint">Tip: tap the 🎤 on your keyboard to talk. Say sizes and amounts if you know them.</p>
      {!read && (
        <button type="button" onClick={readIt} disabled={reading || !text.trim()} className="mt-3 w-full rounded-xl bg-raised py-3 text-sm font-semibold disabled:opacity-40">
          {reading ? "Reading…" : "Read it"}
        </button>
      )}

      {read && (
        <div className="fade-in mt-3">
          {read.items.length === 0 ? (
            <p className="text-sm text-muted">I didn&apos;t find a food in that. Try naming it, like “a turkey sandwich”.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {read.items.map((item, i) => {
                const off = skip.has(i);
                return (
                  <li key={i} className={cx("flex items-center gap-2 rounded-xl bg-raised/60 px-3 py-2", off && "opacity-40")}>
                    <input
                      type="checkbox"
                      checked={!off}
                      aria-label={`Include ${item.name}`}
                      onChange={() => setSkip((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
                      className="h-4 w-4 accent-[#ffb547]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{item.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {item.serving}
                        {item.food?.origin === "usda" ? " · USDA" : ""}
                        {item.protein ? ` · ${item.protein}g protein` : ""}
                      </span>
                    </span>
                    {item.cal === null ? (
                      <input
                        value={fixes[i] ?? ""}
                        onChange={(e) => setFixes((f) => ({ ...f, [i]: e.target.value }))}
                        inputMode="numeric"
                        placeholder="cal?"
                        aria-label={`Calories for ${item.name}`}
                        className={cx(inputClass, "w-20 py-1 text-right text-sm")}
                      />
                    ) : (
                      <span className="shrink-0 text-xs text-muted tabular-nums">{item.cal} cal</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {read.items.length > 0 && (
            <>
              <p className="mt-2 text-xs text-faint">Estimates can be off by 20–30%. Fix anything after saving by tapping it.</p>
              <button
                type="button"
                disabled={pending || !chosen.length}
                onClick={() =>
                  onAdd(
                    chosen.map(({ item, cal }) => ({
                      name: item.name,
                      serving: item.serving,
                      grams: item.grams,
                      cal,
                      protein: item.protein,
                      carbs: item.carbs,
                      fat: item.fat,
                      foodKey: item.food?.key ?? null,
                    })),
                  )
                }
                className="mt-3 w-full rounded-xl py-3 text-sm font-semibold text-black disabled:opacity-40"
                style={{ backgroundColor: FOOD_COLOR }}
              >
                Save {chosen.length} food{chosen.length === 1 ? "" : "s"} · {total.toLocaleString()} cal
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Photo (Claude reads it through the connector) ───────────────────────────

/** Makes the photo small (longest side 1280 px, JPEG) so it uploads fast and Claude can read it. */
async function shrink(file: File, max = 1280): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PhotoTab({
  date,
  meal,
  pending,
  onAdd,
  onSearch,
  onDone,
}: {
  date: string;
  meal: Meal;
  pending: boolean;
  onAdd: (items: NewFood[]) => void;
  onSearch: () => void;
  onDone: () => void;
}) {
  const sheet = useTaskSheet();
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<PhotoState>({ phase: "idle" });
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [forClaude, setForClaude] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const asked = useRef(0);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  /** Reads the photo on the phone and looks up the foods it might be. */
  async function look(f: File) {
    const n = ++asked.current;
    setAmounts({});
    setState({ phase: "loading", percent: 0 });
    try {
      const { loadFoodVision } = await import("@/lib/food/vision");
      const vision = await loadFoodVision((percent) => {
        // Only while still waiting (a late progress tick must not hide an error or the results).
        if (n === asked.current) setState((s) => (s.phase === "loading" ? { phase: "loading", percent } : s));
      });
      if (n !== asked.current) return;
      setState({ phase: "reading" });
      const small = await shrink(f, 448).catch(() => f);
      const read = await vision.read(small);
      const foods = await libraryFoodsAction(read.guesses.map((g) => g.key));
      if (n !== asked.current) return;
      const chance = new Map(read.guesses.map((g) => [g.key, g.chance]));
      const guesses = foods.map((food) => ({ food, chance: chance.get(food.key) ?? 0 }));
      setState({ phase: "done", guesses, notFood: read.notFood });
      // The best guess starts ticked, so the usual case is photo → Add (untick it if it is wrong).
      if (guesses[0] && !read.notFood) setAmounts({ [guesses[0].food.key]: 1 });
    } catch (e) {
      console.error("[food photo]", e);
      if (n === asked.current) setState({ phase: "error" });
    }
  }

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setForClaude(false);
    void look(f);
  }

  const picked = state.phase === "done" ? state.guesses.filter((g) => amounts[g.food.key]) : [];
  const items: NewFood[] = picked.map(({ food }) => {
    const k = amounts[food.key];
    const m = macrosAt(food, food.grams * k);
    return {
      name: withBrand(food.name, food.brand),
      serving: portionLabel(food, portionOptions(food)[0], k),
      grams: m.grams,
      cal: m.cal,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      foodKey: food.key,
    };
  });
  const totalCal = items.reduce((s, it) => s + (it.cal ?? 0), 0);

  async function sendToClaude() {
    if (!file) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return sheet.toast("Please sign in again");
      const blob = await shrink(file).catch(() => file);
      const path = `${user.id}/food/${date}-${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("user-files").upload(path, blob, { contentType: "image/jpeg" });
      if (error) return sheet.toast(error.message);
      const r = await savePhotoAction({ path, date, meal, note: note.trim() || null });
      if (!r.ok) return sheet.toast(r.error);
      onDone();
      sheet.toast("Photo saved ✓ Ask Claude: “log my food photos”");
    } finally {
      setBusy(false);
    }
  }

  const fileInput = (ref: React.RefObject<HTMLInputElement | null>, capture: boolean, label: string) => (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      capture={capture ? "environment" : undefined}
      className="hidden"
      aria-label={label}
      onChange={(e) => {
        pick(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <div>
      {fileInput(camera, true, "Take a photo")}
      {fileInput(library, false, "Choose a photo")}
      {!preview ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => camera.current?.click()} className="flex h-32 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line text-muted hover:text-ink">
              <span className="text-3xl" aria-hidden="true">
                📷
              </span>
              <span className="text-sm font-semibold">Take a photo</span>
            </button>
            <button type="button" onClick={() => library.current?.click()} className="flex h-32 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line text-muted hover:text-ink">
              <span className="text-3xl" aria-hidden="true">
                🖼️
              </span>
              <span className="text-sm font-semibold">Choose a photo</span>
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-faint">
            Your phone names the food itself with a free, open-source image model that runs on the phone (the photo isn&apos;t uploaded). You check it, set the amount and tap Add.
          </p>
        </>
      ) : (
        <div className="flex gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image */}
          <img src={preview} alt="Your food" className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1 text-sm">
            {state.phase === "loading" && (
              <>
                <p className="font-semibold">Getting the food reader ready…</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full transition-[width]" style={{ width: `${state.percent}%`, backgroundColor: FOOD_COLOR }} />
                </div>
                <p className="mt-1.5 text-xs text-muted">First time only: a one-time download (about 90 MB, Wi-Fi is best). After that it&apos;s quick.</p>
              </>
            )}
            {state.phase === "reading" && <p className="pt-2 font-semibold">Looking at your photo…</p>}
            {state.phase === "error" && (
              <p className="pt-1 text-muted">
                The food reader didn&apos;t load (no internet?).{" "}
                <button type="button" onClick={() => file && look(file)} className="font-semibold text-ink underline">
                  Try again
                </button>
              </p>
            )}
            {state.phase === "done" && (
              <p className="pt-1 text-muted">
                {state.notFood ? <>This looks like {state.notFood}, not food. If it is food, tick it below.</> : <>Tick what&apos;s in the photo and set how much.</>}
              </p>
            )}
            <div className="mt-2 flex gap-3 text-xs">
              <button type="button" onClick={() => camera.current?.click()} className="text-muted hover:text-ink">
                Retake
              </button>
              <button type="button" onClick={() => library.current?.click()} className="text-muted hover:text-ink">
                Choose another
              </button>
            </div>
          </div>
        </div>
      )}

      {state.phase === "done" && (
        <>
          <ul className="mt-3 flex flex-col gap-1.5">
            {state.guesses.map(({ food, chance }) => {
              const k = amounts[food.key] ?? 0;
              const on = k > 0;
              const m = macrosAt(food, food.grams * (k || 1));
              return (
                <li key={food.key} className="rounded-xl bg-raised/60" style={on ? { boxShadow: `inset 0 0 0 1px ${FOOD_COLOR}` } : undefined}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setAmounts((a) => ({ ...a, [food.key]: on ? 0 : 1 }))}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
                  >
                    <span
                      className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold", on ? "border-transparent text-black" : "border-line")}
                      style={on ? { backgroundColor: FOOD_COLOR } : undefined}
                      aria-hidden="true"
                    >
                      {on ? "✓" : ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{food.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {portionLabel(food, portionOptions(food)[0], k || 1)} · {Math.round(m.protein)}g P
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm tabular-nums">{m.cal}</span>
                      <span className="block text-[10px] text-faint">{chance >= 0.5 ? "very likely" : chance >= 0.15 ? "likely" : "maybe"}</span>
                    </span>
                  </button>
                  {on && (
                    <div className="flex flex-wrap gap-1.5 px-3 pb-2.5" role="radiogroup" aria-label={`How much ${food.name}`}>
                      {[0.5, 1, 1.5, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={k === n}
                          onClick={() => setAmounts((a) => ({ ...a, [food.key]: n }))}
                          className={cx("rounded-full border px-2.5 py-0.5 text-xs font-semibold", k === n ? "border-transparent text-black" : "border-line text-muted")}
                          style={k === n ? { backgroundColor: FOOD_COLOR } : undefined}
                        >
                          {n === 0.5 ? "½" : n === 1.5 ? "1½" : `${n}`}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            disabled={!items.length || pending}
            onClick={() => onAdd(items)}
            className="mt-3 w-full rounded-xl py-3 text-sm font-semibold text-black disabled:opacity-40"
            style={{ backgroundColor: FOOD_COLOR }}
          >
            {items.length ? `Add ${items.length === 1 ? items[0].name : `${items.length} foods`} · ${totalCal.toLocaleString()} cal` : "Tick what you ate"}
          </button>
          <div className="mt-2 flex justify-between gap-2 text-xs">
            <button type="button" onClick={onSearch} className="text-muted hover:text-ink">
              Not here? Search instead
            </button>
            <button type="button" onClick={() => setForClaude((v) => !v)} className="text-muted hover:text-ink">
              Full plate? Ask Claude
            </button>
          </div>
        </>
      )}

      {preview && (forClaude || state.phase === "error") && (
        <div className="fade-in mt-3 rounded-2xl border border-line p-3">
          <p className="text-xs text-muted">
            For a full plate or a Nutrition Facts label, Claude can split the photo into every food. It&apos;s saved privately; then in Claude say “log my food photos”.
          </p>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="Anything Claude can't see? “ate half”, “no cheese”"
            className={cx(inputClass, "mt-2 w-full")}
            aria-label="Note for Claude"
          />
          <button type="button" disabled={!file || busy} onClick={sendToClaude} className="mt-2 w-full rounded-xl bg-raised py-2.5 text-sm font-semibold disabled:opacity-40">
            {busy ? "Saving…" : "Save for Claude"}
          </button>
        </div>
      )}
    </div>
  );
}

type PhotoState =
  | { phase: "idle" }
  | { phase: "loading"; percent: number }
  | { phase: "reading" }
  | { phase: "error" }
  | { phase: "done"; guesses: { food: FoodChoice; chance: number }[]; notFood: string | null };

// ── Barcode ────────────────────────────────────────────────────────────────

function BarcodeTab({ pending, onAdd }: { pending: boolean; onAdd: (item: NewFood) => void }) {
  const [typed, setTyped] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [found, setFound] = useState<{ food: FoodChoice | null; name: string | null } | undefined>(undefined);
  const [byHand, setByHand] = useState(false);
  const [looking, startLooking] = useTransition();

  function look(c: string) {
    setCode(c);
    setByHand(false);
    startLooking(async () => setFound(await findBarcodeAction(c)));
  }
  const reset = () => {
    setCode(null);
    setFound(undefined);
    setByHand(false);
  };

  if (code && found?.food && !byHand)
    return (
      <div>
        <AmountPicker food={found.food} pending={pending} onBack={reset} onAdd={onAdd} backLabel="← Scan another" />
        <button type="button" onClick={() => setByHand(true)} className="mt-3 w-full text-center text-xs text-muted hover:text-ink">
          Numbers don&apos;t match the label? Type them in instead
        </button>
      </div>
    );
  if (code && found && !looking) {
    const f = found.food;
    return (
      <div className="fade-in">
        <button type="button" onClick={reset} className="text-xs text-muted hover:text-ink">
          ← Scan another
        </button>
        <p className="mt-2 text-sm">
          {found.name ? <>Found “{found.name}” but not its numbers.</> : <>New barcode <span className="font-mono text-muted">{code}</span>.</>}
          {!isProductCode(code) && <span className="text-warn"> That number doesn&apos;t check out (barcodes end in a check digit), so make sure it&apos;s typed right.</span>} Add it once from
          the label:
        </p>
        <CustomTab
          pending={pending}
          onAdd={onAdd}
          barcode={code}
          prefill={f ? { name: f.name, serving: f.serving, cal: f.cal, protein: f.protein, carbs: f.carbs, fat: f.fat, brand: f.brand } : { name: found.name ?? "" }}
        />
      </div>
    );
  }

  return (
    <div>
      {looking ? <p className="py-16 text-center text-sm text-muted">Looking up {code}…</p> : <BarcodeScanner onCode={look} />}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const c = typed.replace(/\D/g, "");
          if (c.length >= 6) look(c);
        }}
      >
        <input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" placeholder="Or type the numbers" aria-label="Barcode number" className={cx(inputClass, "min-w-0 flex-1")} />
        <button type="submit" className="rounded-xl bg-raised px-4 text-sm font-semibold">
          Find
        </button>
      </form>
      <p className="mt-3 text-[11px] text-faint">{OFF_CREDIT} (openfoodfacts.org, a free open database). Foods you save with a barcode are used first.</p>
    </div>
  );
}

// ── Custom ─────────────────────────────────────────────────────────────────

type Prefill = { name: string; serving?: string; cal?: number; protein?: number; carbs?: number; fat?: number; brand?: string | null };

function CustomTab({ pending, onAdd, barcode, prefill }: { pending: boolean; onAdd: (item: NewFood) => void; barcode?: string; prefill?: Prefill }) {
  const sheet = useTaskSheet();
  const s = (v: number | undefined) => (v === undefined ? "" : String(v));
  const [f, setF] = useState({
    name: prefill?.name ?? "",
    serving: prefill?.serving ?? "1 serving",
    cal: s(prefill?.cal),
    protein: s(prefill?.protein),
    carbs: s(prefill?.carbs),
    fat: s(prefill?.fat),
  });
  const [keepPick, setKeep] = useState(false);
  // A barcode food is always saved, so the next scan finds it.
  const keep = keepPick || Boolean(barcode);
  const n = (s: string) => (s.trim() === "" ? null : Math.max(0, Number(s.replace(",", ".")) || 0));
  const cal = n(f.cal);
  const ok = f.name.trim() && cal !== null;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        const item = { name: f.name.trim(), serving: f.serving.trim() || null, cal: Math.round(cal!), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat) };
        if (keep) {
          const r = await saveMyFoodAction({ name: item.name, serving: item.serving ?? "1 serving", grams: null, calories: item.cal, protein: item.protein ?? 0, carbs: item.carbs ?? 0, fat: item.fat ?? 0, barcode: barcode ?? null, brand: prefill?.brand ?? null });
          if (!r.ok) return sheet.toast(r.error);
          onAdd({ ...item, foodKey: `mine:${r.id}` });
        } else onAdd(item);
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <input value={f.name} onChange={set("name")} placeholder="Name (e.g. Mom's lasagna)" aria-label="Name" className={cx(inputClass, "col-span-2")} autoFocus />
        <input value={f.serving} onChange={set("serving")} placeholder="Serving" aria-label="Serving" className={inputClass} />
        <input value={f.cal} onChange={set("cal")} placeholder="Calories" aria-label="Calories" inputMode="numeric" className={inputClass} />
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <input value={f.protein} onChange={set("protein")} placeholder="Protein g" aria-label="Protein grams" inputMode="decimal" className={inputClass} />
        <input value={f.carbs} onChange={set("carbs")} placeholder="Carbs g" aria-label="Carb grams" inputMode="decimal" className={inputClass} />
        <input value={f.fat} onChange={set("fat")} placeholder="Fat g" aria-label="Fat grams" inputMode="decimal" className={inputClass} />
      </div>
      {barcode ? (
        <p className="mt-3 text-xs text-muted">Copy the numbers from the Nutrition Facts label. Next time you scan {barcode}, it fills in by itself.</p>
      ) : (
      <label className="mt-3 flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-4 w-4 accent-[#ffb547]" />
        Save to my foods (find it in search next time, or say its name)
      </label>
      )}
      <button type="submit" disabled={pending || !ok} className="mt-3 w-full rounded-xl py-3 text-sm font-semibold text-black disabled:opacity-40" style={{ backgroundColor: FOOD_COLOR }}>
        Add{cal !== null ? ` ${Math.round(cal)} cal` : ""}
      </button>
    </form>
  );
}
