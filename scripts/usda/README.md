# USDA food import

**Food data from USDA FoodData Central** ([fdc.nal.usda.gov](https://fdc.nal.usda.gov)).
It's public domain (CC0), so it can be used freely; we credit it in the app.

What we use (downloaded Nov 24, 2026):

| File | What's in it | Size |
| --- | --- | --- |
| `FoodData_Central_sr_legacy_food_csv_2018-04.zip` | SR Legacy: ~7,800 basic foods with household portions | 6.7 MB |
| `FoodData_Central_survey_food_json_2024-10-31.zip` | FNDDS 2021–2023: ~5,400 foods "as eaten" (mixed dishes, fast food) | 3.7 MB |

`convert.py` (our own script) turns them into SQL for the `usda_foods` table
(migration `0023_usda_foods.sql`): calories, protein, carbs, fat, fiber and
sugar per 100 g, plus up to 10 portion sizes ("1 cup" = 140 g).

To redo it:

1. Download both zips from the FoodData Central download page into an empty folder and unzip them there (`sr/` and `fndds/`).
2. `python -I convert.py <that folder> <output folder>`
3. Run each `usda_NN.sql` against the database (the loader is idempotent: re-running updates rows).

The downloads and the generated SQL are not committed (they're big and easy to rebuild).
