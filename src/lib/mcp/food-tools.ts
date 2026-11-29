import "server-only";
/**
 * Food tools for the Claude connector: look foods up in our database, see a
 * day, read meal photos Ethan took in the app, and log what he ate.
 *
 * Same rule as everywhere: nothing is saved or changed until Ethan has seen
 * the exact list in the chat and said yes (confirmed_by_user).
 */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";
import { addDays, toLocalDate } from "@/lib/time";
import { ENTRY_COLUMNS, dayFromWords, loadFoodDay, loadFoodTrend, loadGoals, toEntry } from "@/lib/food/day";
import { usualFoods } from "@/lib/food/usual";
import { weekReport } from "@/lib/food/week";
import { fillUnknowns, searchEverything } from "@/lib/food/search";
import { MEALS, mealAt, readMeal, type Meal } from "@/lib/food/speech";
import { zonedParts } from "@/lib/time";

type Text = { content: { type: "text"; text: string }[] };

const mealSchema = z.enum(MEALS as [Meal, ...Meal[]]);

const fmt = (n: number | null | undefined, unit = "") => (n === null || n === undefined ? "?" : `${Math.round(n)}${unit}`);

export function registerFoodTools(
  server: McpServer,
  db: SupabaseClient<Database>,
  userId: string,
  timeZone: () => Promise<string>,
  text: (t: string) => Text,
) {
  server.registerTool(
    "search_foods",
    {
      title: "Search Ethan's food database",
      description:
        "Look a food up in the dashboard's database (Ethan's saved foods, 1,000+ restaurant and everyday foods, and 13,000+ USDA foods). Returns calories and macros per serving plus other serving sizes in grams. Use it to get good numbers before logging.",
      inputSchema: { query: z.string().min(2).max(80).describe("e.g. 'chipotle chicken bowl', 'banana', 'greek yogurt'") },
    },
    async ({ query }) => {
      const found = await searchEverything(db, query, 10, userId);
      if (!found.length) return text(`No match for "${query}". Estimate it yourself and say it's an estimate.`);
      return text(
        found
          .map((f) => {
            const units = Object.entries(f.units)
              .slice(0, 5)
              .map(([u, g]) => `${u}=${g}g`)
              .join(", ");
            return `• ${f.name}${f.brand ? ` (${f.brand})` : ""} [key ${f.key}]: ${f.serving} (${f.grams} g) = ${f.cal} cal, ${f.protein}g P, ${f.carbs}g C, ${f.fat}g F${units ? `. Other sizes: ${units}` : ""}`;
          })
          .join("\n") + "\n\nFood data from USDA FoodData Central where marked usda:.",
      );
    },
  );

  server.registerTool(
    "estimate_meal",
    {
      title: "Estimate a meal from words",
      description:
        "Run the dashboard's own meal reader on a sentence ('2 eggs, toast and a large oj'). Returns each food with an amount and numbers from the database. Nothing is saved.",
      inputSchema: { text: z.string().min(1).max(600) },
    },
    async ({ text: said }) => {
      const read = await fillUnknowns(db, readMeal(said), userId);
      if (!read.items.length) return text("No foods found in that sentence.");
      const lines = read.items.map((i) => `• ${i.name}, ${i.serving}: ${fmt(i.cal)} cal, ${fmt(i.protein, "g")} P, ${fmt(i.carbs, "g")} C, ${fmt(i.fat, "g")} F${i.food ? ` [key ${i.food.key}]` : " (unknown: estimate it)"}`);
      return text(`${read.meal ? `Meal: ${read.meal}\n` : ""}${lines.join("\n")}\nTotal: ${read.total.cal} cal, ${Math.round(read.total.protein)}g protein`);
    },
  );

  server.registerTool(
    "get_food_day",
    {
      title: "What Ethan ate on a day",
      description: "Calories, protein, carbs and fat for a day, each food by meal (with ids for fixing), and his goals.",
      inputSchema: { when_text: z.string().max(40).optional().describe("'today' (default), 'yesterday', '3 days ago' or YYYY-MM-DD") },
    },
    async ({ when_text }) => {
      const tz = await timeZone();
      const date = dayFromWords(when_text, toLocalDate(new Date(), tz));
      if (!date) return text("Use today, yesterday, 'N days ago' or a past date like 2026-11-20.");
      const day = await loadFoodDay(db, date, tz, userId);
      const g = day.goals;
      const head = `${date}: ${day.totals.cal} cal${g.calories ? ` of ${g.calories}` : ""}, ${Math.round(day.totals.protein)}g protein${g.protein ? ` of ${g.protein}` : ""}, ${Math.round(day.totals.carbs)}g carbs, ${Math.round(day.totals.fat)}g fat.`;
      if (!day.entries.length) return text(`${head}\nNothing logged.`);
      const body = MEALS.filter((m) => day.meals[m].length)
        .map((m) => `${m}:\n${day.meals[m].map((e) => `  • ${e.name}${e.serving ? `, ${e.serving}` : ""}: ${fmt(e.cal)} cal, ${fmt(e.protein, "g")} P [id ${e.id}]`).join("\n")}`)
        .join("\n");
      return text(`${head}\n${body}`);
    },
  );

  server.registerTool(
    "get_food_week",
    {
      title: "Ethan's food check-in (last week or more)",
      description:
        "Calories and protein for each of the last 7 days (or up to 28), averages on logged days vs his goals, how many days were on goal, his logging streak, and the foods he eats most. Use it for a weekly check-in: say what's going well and one or two simple, specific things to try. Not medical advice; be encouraging.",
      inputSchema: { days: z.number().int().min(7).max(28).optional().describe("How many days to look back (default 7)") },
    },
    async ({ days = 7 }) => {
      const tz = await timeZone();
      const today = toLocalDate(new Date(), tz);
      const from = addDays(today, -days);
      const [trend, settings, { data: rows }] = await Promise.all([
        loadFoodTrend(db, today, days + 1, userId),
        loadGoals(db, userId),
        db.from("food_entries").select(ENTRY_COLUMNS).eq("user_id", userId).gte("on_date", from).limit(1000),
      ]);
      const top = usualFoods((rows ?? []).map((r) => toEntry(r, tz)), 6).all;
      return text(weekReport({ days: trend, today, goals: settings.goals, top }));
    },
  );

  server.registerTool(
    "get_food_photos",
    {
      title: "Meal photos waiting to be logged",
      description:
        "Photos of meals (or Nutrition Facts labels) Ethan took in the dashboard, with his notes. Look at each one, estimate every food and portion, check numbers with search_foods, show him the list, and log it with log_food (photo_id) only after he says yes. If a photo isn't food, or he doesn't want it, use dismiss_food_photo.",
      inputSchema: {},
    },
    async () => {
      const { data } = await db
        .from("food_photos")
        .select("id, storage_path, meal, note, on_date, created_at")
        .eq("user_id", userId)
        .eq("status", "waiting")
        .order("created_at")
        .limit(3);
      if (!data?.length) return text("No meal photos waiting.");
      const content: ({ type: "text"; text: string } | { type: "image"; data: string; mimeType: string })[] = [];
      for (const p of data) {
        content.push({ type: "text", text: `Photo ${p.id} · ${p.on_date}${p.meal ? ` · ${p.meal}` : ""}${p.note ? ` · Ethan's note: "${p.note}"` : ""}` });
        const { data: file } = await db.storage.from("user-files").download(p.storage_path);
        if (file) content.push({ type: "image", data: Buffer.from(await file.arrayBuffer()).toString("base64"), mimeType: "image/jpeg" });
        else content.push({ type: "text", text: "(The picture couldn't be loaded.)" });
      }
      return { content };
    },
  );

  server.registerTool(
    "dismiss_food_photo",
    {
      title: "Skip a meal photo",
      description: "Mark a waiting meal photo as not to be logged (it's deleted).",
      inputSchema: { photo_id: z.string().uuid() },
    },
    async ({ photo_id }) => {
      const { data } = await db.from("food_photos").select("storage_path").eq("id", photo_id).eq("user_id", userId).maybeSingle();
      if (!data) return text("No such photo.");
      await db.from("food_photos").update({ status: "dismissed" }).eq("id", photo_id).eq("user_id", userId);
      await db.storage.from("user-files").remove([data.storage_path]);
      return text("Photo skipped.");
    },
  );

  const itemSchema = z.object({
    name: z.string().min(1).max(120).describe("e.g. 'Scrambled eggs'"),
    serving: z.string().max(60).optional().describe("e.g. '2 large', '1 cup', '6 oz'"),
    grams: z.number().min(0).max(20000).optional(),
    calories: z.number().int().min(0).max(10000),
    protein_g: z.number().min(0).max(1000).optional(),
    carbs_g: z.number().min(0).max(2000).optional(),
    fat_g: z.number().min(0).max(2000).optional(),
    fiber_g: z.number().min(0).max(500).optional(),
    sugar_g: z.number().min(0).max(2000).optional(),
    food_key: z.string().max(120).optional().describe("The [key …] from search_foods, if it came from there"),
  });

  server.registerTool(
    "log_food",
    {
      title: "Log food Ethan ate",
      description:
        "Save one or more foods to Ethan's Food page, with calories and macros. First show him the exact list (food, amount, calories, protein) and ask; call with confirmed_by_user: true only after he says yes. Use search_foods for numbers when you can. For a photo, pass its photo_id so it's marked done.",
      inputSchema: {
        items: z.array(itemSchema).min(1).max(30),
        meal: mealSchema.optional().describe("Default: from the time of day"),
        when_text: z.string().max(40).optional().describe("'today' (default), 'yesterday' or YYYY-MM-DD"),
        photo_id: z.string().uuid().optional(),
        confirmed_by_user: z.boolean().optional(),
      },
    },
    async ({ items, meal, when_text, photo_id, confirmed_by_user }) => {
      const tz = await timeZone();
      const now = new Date();
      const date = dayFromWords(when_text, toLocalDate(now, tz));
      if (!date) return text("Use today, yesterday or a past date like 2026-11-20.");
      const { hour, minute } = zonedParts(now, tz);
      const m: Meal = meal ?? (photo_id ? (await db.from("food_photos").select("meal").eq("id", photo_id).eq("user_id", userId).maybeSingle()).data?.meal as Meal | undefined : undefined) ?? mealAt(hour + minute / 60);
      const total = items.reduce((n, i) => n + i.calories, 0);
      const protein = Math.round(items.reduce((n, i) => n + (i.protein_g ?? 0), 0));
      const list = items.map((i) => `${i.name}${i.serving ? ` (${i.serving})` : ""} ${i.calories} cal`).join("; ");
      if (!confirmed_by_user)
        return text(
          `Not saved yet. Show Ethan this and ask if it's right: ${m} on ${date}: ${list}. Total ${total} cal, ${protein}g protein. Then call again with confirmed_by_user: true (fix anything he changes).`,
        );
      if (photo_id) {
        const { data: photo } = await db.from("food_photos").select("id").eq("id", photo_id).eq("user_id", userId).maybeSingle();
        if (!photo) return text("That photo isn't Ethan's. Nothing saved.");
      }
      const r1 = (n: number | undefined) => (n === undefined ? null : Math.round(n * 10) / 10);
      const { error } = await db.from("food_entries").insert(
        items.map((i) => ({
          user_id: userId,
          on_date: date,
          meal: m,
          name: i.name,
          serving: i.serving ?? null,
          grams: r1(i.grams),
          calories: i.calories,
          protein_g: r1(i.protein_g),
          carbs_g: r1(i.carbs_g),
          fat_g: r1(i.fat_g),
          fiber_g: r1(i.fiber_g),
          sugar_g: r1(i.sugar_g),
          food_key: i.food_key ?? null,
          source: photo_id ? "photo" : "claude",
          photo_id: photo_id ?? null,
        })),
      );
      if (error) return text(`Couldn't save: ${error.message}`);
      if (photo_id) await db.from("food_photos").update({ status: "logged" }).eq("id", photo_id).eq("user_id", userId);
      const day = await loadFoodDay(db, date, tz, userId);
      const left = day.goals.calories ? ` ${Math.max(0, day.goals.calories - day.totals.cal)} cal left today.` : "";
      return text(`Saved to ${m}: ${list}. Day so far: ${day.totals.cal} cal, ${Math.round(day.totals.protein)}g protein.${left}`);
    },
  );

  server.registerTool(
    "fix_food",
    {
      title: "Fix or remove a logged food",
      description:
        "Change the numbers, name, amount or meal of a logged food (ids from get_food_day), or remove it. Show Ethan the exact change first; call with confirmed_by_user: true after he says yes.",
      inputSchema: {
        id: z.string().uuid(),
        remove: z.boolean().optional(),
        name: z.string().min(1).max(120).optional(),
        serving: z.string().max(60).optional(),
        calories: z.number().int().min(0).max(10000).optional(),
        protein_g: z.number().min(0).max(1000).optional(),
        carbs_g: z.number().min(0).max(2000).optional(),
        fat_g: z.number().min(0).max(2000).optional(),
        meal: mealSchema.optional(),
        confirmed_by_user: z.boolean().optional(),
      },
    },
    async ({ id, remove, confirmed_by_user, ...change }) => {
      const { data: row } = await db.from("food_entries").select("name, calories").eq("id", id).eq("user_id", userId).maybeSingle();
      if (!row) return text("No logged food with that id.");
      const what = remove ? `remove "${row.name}"` : `change "${row.name}": ${JSON.stringify(change)}`;
      if (!confirmed_by_user) return text(`Not changed yet. Show Ethan exactly this and ask: ${what}. Then call again with confirmed_by_user: true.`);
      const { error } = remove
        ? await db.from("food_entries").delete().eq("id", id).eq("user_id", userId)
        : await db
            .from("food_entries")
            .update({
              ...(change.name !== undefined && { name: change.name }),
              ...(change.serving !== undefined && { serving: change.serving }),
              ...(change.calories !== undefined && { calories: change.calories }),
              ...(change.protein_g !== undefined && { protein_g: change.protein_g }),
              ...(change.carbs_g !== undefined && { carbs_g: change.carbs_g }),
              ...(change.fat_g !== undefined && { fat_g: change.fat_g }),
              ...(change.meal !== undefined && { meal: change.meal }),
            })
            .eq("id", id)
            .eq("user_id", userId);
      if (error) return text(`Couldn't change it: ${error.message}`);
      return text(remove ? `Removed "${row.name}".` : `Updated "${row.name}".`);
    },
  );
}
