import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadSettings } from "@/lib/profile";
import { addDays, toLocalDate, zonedParts } from "@/lib/time";
import { ENTRY_COLUMNS, loadFoodDay, loadFoodTrend, toEntry } from "@/lib/food/day";
import { usualFoods } from "@/lib/food/usual";
import { foodTips } from "@/lib/food/coach";
import { mealAt, type Meal } from "@/lib/food/speech";
import { USDA_CREDIT } from "@/lib/food/usda";
import { OFF_CREDIT } from "@/lib/food/off";
import { PageHeader } from "@/components/ui";
import { FoodSummary } from "@/components/food/food-summary";
import { FoodLog } from "@/components/food/food-log";
import { FoodTrend } from "@/components/food/food-trend";
import { FoodPhotos, type WaitingPhoto } from "@/components/food/food-photos";
import { MyFoods, type SavedFood } from "@/components/food/my-foods";

const TONE = { good: "#15a690", info: "var(--color-muted)", nudge: "#c98420" };

function dayLabel(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
}

/**
 * Food: today's calories and macros, what you ate by meal, and five ways to
 * add more (search 14,000+ foods, say it, a photo for Claude, a barcode, or custom).
 */
export default async function FoodPage({ searchParams }: PageProps<"/food">) {
  const params = await searchParams;
  const supabase = await createClient();
  const { timeZone } = await loadSettings(supabase);
  const now = new Date();
  const today = toLocalDate(now, timeZone);
  const asked = typeof params.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.d) ? params.d : today;
  const date = asked > today ? today : asked;
  const isToday = date === today;

  const [day, trend, { data: photoRows }, { data: recentRows }, { data: myRows }] = await Promise.all([
    loadFoodDay(supabase, date, timeZone),
    loadFoodTrend(supabase, date, 14),
    supabase.from("food_photos").select("id, storage_path, meal, note, on_date").eq("status", "waiting").order("created_at", { ascending: false }).limit(12),
    supabase
      .from("food_entries")
      .select(ENTRY_COLUMNS)
      .gte("on_date", addDays(today, -30))
      .order("created_at", { ascending: false })
      .limit(400),
    supabase.from("my_foods").select("id, name, brand, serving, grams, calories, protein_g, carbs_g, fat_g, barcode").order("name").limit(300),
  ]);
  const myFoods: SavedFood[] = (myRows ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    brand: f.brand,
    serving: f.serving,
    grams: f.grams === null ? null : Number(f.grams),
    calories: f.calories,
    protein: Number(f.protein_g),
    carbs: Number(f.carbs_g),
    fat: Number(f.fat_g),
    barcode: f.barcode,
  }));

  // Signed links (one hour) so only you can see your photos.
  const paths = (photoRows ?? []).map((p) => p.storage_path);
  const { data: signed } = paths.length ? await supabase.storage.from("user-files").createSignedUrls(paths, 3600) : { data: [] };
  const photos: WaitingPhoto[] = (photoRows ?? []).map((p, i) => ({
    id: p.id,
    url: signed?.[i]?.signedUrl ?? null,
    meal: p.meal as Meal | null,
    note: p.note,
    date: p.on_date,
  }));

  // Your usual foods over the last month, overall and per meal.
  const usual = usualFoods((recentRows ?? []).map((r) => toEntry(r, timeZone)));

  const { hour, minute } = zonedParts(now, timeZone);
  const tips = foodTips({ totals: day.totals, goals: day.goals, isToday, hour, trend, missing: day.missing });
  const suggestedMeal = isToday ? mealAt(hour + minute / 60) : "snack";

  return (
    <div className="stagger flex flex-col gap-4">
      <PageHeader title="Food" subtitle="Calories & macros" />

      <nav className="flex items-center justify-between gap-2" aria-label="Pick a day">
        <Link href={`/food?d=${addDays(date, -1)}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-ink" aria-label="Day before">
          ←
        </Link>
        <p className="font-display text-base font-semibold">{dayLabel(date, today)}</p>
        {isToday ? (
          <span className="w-[42px]" />
        ) : (
          <Link href={date === addDays(today, -1) ? "/food" : `/food?d=${addDays(date, 1)}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-ink" aria-label="Next day">
            →
          </Link>
        )}
      </nav>

      <FoodSummary totals={day.totals} goals={day.goals} bodyWeightLb={day.bodyWeightLb} plan={day.plan} label={isToday ? "Today" : dayLabel(date, today)} />

      <FoodPhotos photos={photos} />

      <FoodLog date={date} meals={day.meals} usual={usual} suggestedMeal={suggestedMeal} />

      {tips.length > 0 && (
        <section className="rounded-3xl border border-line bg-surface/85 p-4 shadow-card">
          <h2 className="mb-2 text-xs font-semibold tracking-[0.16em] text-muted uppercase">🧠 Food coach</h2>
          <ul className="flex flex-col gap-2">
            {tips.map((t) => (
              <li key={t.text} className="rounded-2xl border border-line bg-raised/60 p-3 text-sm" style={{ borderLeft: `3px solid ${TONE[t.tone]}` }}>
                {t.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <FoodTrend days={trend} goal={day.goals.calories} selected={date} />

      <MyFoods foods={myFoods} />

      <p className="px-1 text-center text-[11px] leading-relaxed text-faint">
        Calories are estimates and can be off by 20–30%, especially for restaurant food and photos. {USDA_CREDIT} (public domain). {OFF_CREDIT}.
      </p>
    </div>
  );
}
