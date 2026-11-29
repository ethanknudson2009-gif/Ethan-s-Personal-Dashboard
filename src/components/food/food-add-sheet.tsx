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
  function save(items: NewFood[], source: "library" | "manual" | "voice" | "barcode", what: string) {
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
          {tab === "photo" && <PhotoTab date={date} meal={meal} onDone={onClose} />}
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
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PhotoTab({ date, meal, onDone }: { date: string; meal: Meal; onDone: () => void }) {
  const sheet = useTaskSheet();
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function send() {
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

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setFile(f);
          setPreview(URL.createObjectURL(f));
        }}
      />
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image
        <img src={preview} alt="Your meal" className="max-h-64 w-full rounded-2xl object-cover" />
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="flex h-40 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line text-muted hover:text-ink">
          <span className="text-3xl" aria-hidden="true">📷</span>
          <span className="text-sm font-semibold">Take or pick a photo</span>
          <span className="text-xs text-faint">Your plate, or a Nutrition Facts label</span>
        </button>
      )}
      {preview && (
        <button type="button" onClick={() => input.current?.click()} className="mt-2 text-xs text-muted hover:text-ink">
          Use a different photo
        </button>
      )}
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        placeholder="Anything Claude can't see? “ate half”, “no cheese”, “it's 2 servings”"
        className={cx(inputClass, "mt-3 w-full")}
        aria-label="Note for Claude"
      />
      <button type="button" disabled={!file || busy} onClick={send} className="mt-3 w-full rounded-xl py-3 text-sm font-semibold text-black disabled:opacity-40" style={{ backgroundColor: FOOD_COLOR }}>
        {busy ? "Saving…" : "Save for Claude"}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-faint">
        How it works: the photo is kept privately in your account. In the Claude app, say “log my food photos”. Claude looks at it through your
        dashboard connector, estimates each food and shows you the list; nothing is saved until you say yes.
      </p>
    </div>
  );
}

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
          {found.name ? <>Found “{found.name}” but not its numbers.</> : <>New barcode <span className="font-mono text-muted">{code}</span>.</>} Add it once from the
          label:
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
