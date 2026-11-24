"""Turn the USDA SR Legacy CSV + FNDDS JSON into rows for our usda_foods table.
Per 100 g: kcal, protein, carbs, fat, fiber, sugar. Portions: [label, grams]."""
import csv, json, sys, os
raw, out = sys.argv[1], sys.argv[2]
S = os.path.join(raw, "sr", "FoodData_Central_sr_legacy_food_csv_2018-04")
WANT = {"1008": "kcal", "1003": "protein", "1005": "carbs", "1004": "fat", "1079": "fiber", "2000": "sugar"}

def rows(name):
    with open(os.path.join(S, name), encoding="utf-8") as f:
        yield from csv.DictReader(f)

cats = {r["id"]: r["description"] for r in rows("food_category.csv")}
units = {r["id"]: r["name"] for r in rows("measure_unit.csv")}
foods = {}
for r in rows("food.csv"):
    foods[r["fdc_id"]] = {"id": int(r["fdc_id"]), "source": "sr", "name": r["description"].strip(), "category": cats.get(r["food_category_id"]), "n": {}, "portions": []}
for r in rows("food_nutrient.csv"):
    k = WANT.get(r["nutrient_id"])
    if k and r["fdc_id"] in foods and r["amount"]:
        foods[r["fdc_id"]]["n"][k] = float(r["amount"])
for r in sorted(rows("food_portion.csv"), key=lambda r: (r["fdc_id"], int(r["seq_num"] or 0))):
    f = foods.get(r["fdc_id"])
    if not f or not r["gram_weight"]:
        continue
    amt = r["amount"] or "1"
    try:
        amt = ("%g" % float(amt))
    except ValueError:
        pass
    unit = units.get(r["measure_unit_id"], "")
    unit = "" if unit == "undetermined" else unit
    desc = " ".join(x for x in [amt, unit, r["portion_description"], r["modifier"]] if x).strip()
    f["portions"].append([desc[:60], float(r["gram_weight"])])

with open(os.path.join(raw, "fndds", "surveyDownload.json"), encoding="utf-8") as fh:
    survey = json.load(fh)["SurveyFoods"]
for s in survey:
    n = {}
    for fn in s.get("foodNutrients", []):
        k = WANT.get(str(fn.get("nutrient", {}).get("id")))
        if k and fn.get("amount") is not None:
            n[k] = float(fn["amount"])
    portions = [[p.get("portionDescription", "")[:60], float(p["gramWeight"])] for p in sorted(s.get("foodPortions", []), key=lambda p: p.get("sequenceNumber", 0)) if p.get("gramWeight")]
    foods["f%s" % s["fdcId"]] = {"id": int(s["fdcId"]), "source": "fndds", "name": s["description"].strip(), "category": (s.get("wweiaFoodCategory") or {}).get("wweiaFoodCategoryDescription"), "n": n, "portions": portions}

kept = [f for f in foods.values() if "kcal" in f["n"] and f["name"]]
def q(v):
    if v is None: return "null"
    if isinstance(v, (int, float)): return repr(round(v, 2))
    return "'" + str(v).replace("'", "''") + "'"
CHUNK = 1500
os.makedirs(out, exist_ok=True)
for i in range(0, len(kept), CHUNK):
    part = kept[i:i + CHUNK]
    vals = []
    for f in part:
        n = f["n"]
        por = json.dumps([[l, round(g, 1)] for l, g in f["portions"][:10]], ensure_ascii=False)
        vals.append("(%d,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb)" % (f["id"], q(f["source"]), q(f["name"][:200]), q(f["category"]), q(n.get("kcal")), q(n.get("protein", 0)), q(n.get("carbs", 0)), q(n.get("fat", 0)), q(n.get("fiber")), q(n.get("sugar")), q(por)))
    with open(os.path.join(out, "usda_%02d.sql" % (i // CHUNK)), "w", encoding="utf-8") as w:
        w.write("insert into public.usda_foods (id, source, name, category, kcal, protein, carbs, fat, fiber, sugar, portions) values\n")
        w.write(",\n".join(vals))
        w.write("\non conflict (id) do update set name = excluded.name, category = excluded.category, kcal = excluded.kcal, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat, fiber = excluded.fiber, sugar = excluded.sugar, portions = excluded.portions;\n")
print("foods:", len(kept), "sr:", sum(f["source"] == "sr" for f in kept), "fndds:", sum(f["source"] == "fndds" for f in kept), "files:", (len(kept) + CHUNK - 1) // CHUNK)
ex = [f for f in kept if f["name"].lower().startswith(("cheeseburger", "egg, whole, cooked, scrambled", "chicken, broilers or fryers, breast, meat only, cooked, roasted"))][:3]
for f in ex: print(f["name"], f["n"], f["portions"][:3])
