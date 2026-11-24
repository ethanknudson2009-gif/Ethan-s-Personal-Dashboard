/**
 * Every food list, with the kind of food it holds. The order matters a
 * little: when two foods are equally good matches, the earlier list wins
 * (plain foods come before restaurant items).
 */
import type { FoodKind } from "../library";
import { PROTEIN } from "./protein";
import { DAIRY } from "./dairy";
import { GRAIN } from "./grain";
import { FRUIT, VEGETABLE } from "./produce";
import { LEGUME } from "./legume";
import { SNACK } from "./snack";
import { DRINK } from "./drink";
import { CONDIMENT } from "./condiment";
import { SUPPLEMENT } from "./supplement";
import { MEAL } from "./meal";
import { SIDE } from "./side";
import { RESTAURANT_BURGERS } from "./restaurant-burgers";
import { RESTAURANT_MORE } from "./restaurant-more";

export const DATA: [FoodKind, string][] = [
  ["protein", PROTEIN],
  ["dairy", DAIRY],
  ["grain", GRAIN],
  ["fruit", FRUIT],
  ["vegetable", VEGETABLE],
  ["legume", LEGUME],
  ["snack", SNACK],
  ["drink", DRINK],
  ["condiment", CONDIMENT],
  ["supplement", SUPPLEMENT],
  ["meal", MEAL],
  ["meal", SIDE],
  ["restaurant", RESTAURANT_BURGERS],
  ["restaurant", RESTAURANT_MORE],
];
