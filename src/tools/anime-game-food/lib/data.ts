import type { Language } from "../../../lib/language";
import ingredientsFile from "./data/ingredients.json";
import campfireCookingFile from "./data/sources/campfire-cooking.json";
import deaimonFile from "./data/sources/deaimon.json";
import deliciousInDungeonFile from "./data/sources/delicious-in-dungeon.json";
import foodWarsFile from "./data/sources/food-wars.json";
import koizumiRamenFile from "./data/sources/koizumi-ramen.json";
import pokemonSleepFile from "./data/sources/pokemon-sleep.json";
import restaurantFile from "./data/sources/restaurant-to-another-world.json";
import sweetnessFile from "./data/sources/sweetness-and-lightning.json";
import type { Dish, Source } from "./dish";
import {
  IngredientsFileSchema,
  SourceFileSchema,
  CATEGORY_IDS,
} from "./schema";
import type { Category, SourceFile } from "./schema";

/**
 * Every source file, checked against the schema, in the order their
 * dishes are listed. To add an anime or a game: its file in
 * `data/sources/`, its id in `SOURCE_IDS` (`schema.ts`), and it here.
 */
export const SOURCE_FILES: readonly SourceFile[] = [
  foodWarsFile,
  sweetnessFile,
  deliciousInDungeonFile,
  campfireCookingFile,
  restaurantFile,
  koizumiRamenFile,
  deaimonFile,
  pokemonSleepFile,
].map((file) => SourceFileSchema.parse(file));

const { categories, ingredients } =
  IngredientsFileSchema.parse(ingredientsFile);

/** An anime or a game the dishes come from. */
export const SOURCES: readonly Source[] = SOURCE_FILES.map(
  ({ id, kind, name, scenes }) => ({ id, kind, name, scenes })
);

/** The real food behind an ingredient as a source writes it. */
const realIngredient = (file: SourceFile, written: string): string => {
  if (!file.ingredientNames) {
    return written;
  }

  const real = file.ingredientNames[written];

  if (real === undefined) {
    throw new Error(`${file.id}: no real ingredient for ${written}`);
  }

  return real;
};

const dishesOf = (file: SourceFile): Dish[] =>
  file.dishes.map((entry) => {
    if (!Object.hasOwn(file.scenes, entry.scene)) {
      throw new Error(`${file.id}: ${entry.name} has no scene ${entry.scene}`);
    }

    const dish: Dish = {
      blurb: entry.blurb,
      cook: entry.cook ?? "",
      ingredients: entry.ingredients.map((i) => realIngredient(file, i)),
      name: entry.name,
      scene: entry.scene,
      source: file.id,
    };

    if (entry.theme) {
      dish.theme = entry.theme;
    }

    return dish;
  });

/** Every dish, from every source. */
export const DISHES: readonly Dish[] = SOURCE_FILES.flatMap(dishesOf);

/** Whether `data/ingredients.json` knows this ingredient. */
export const isKnownIngredient = (english: string): boolean =>
  Object.hasOwn(ingredients, english);

/** An ingredient's name in the page's language. */
export const ingredientName = (english: string, language: Language): string =>
  language === "fr" && isKnownIngredient(english)
    ? (ingredients[english]?.fr ?? english)
    : english;

/** An ingredient's category; "other" for one the data doesn't know. */
export const categoryOf = (english: string): Category =>
  ingredients[english]?.category ?? "other";

/** A category's colour, the background of its ingredients' chips. */
export const categoryColour = (category: Category): string =>
  categories[category].colour;

/** A category's name in the page's language. */
export const categoryName = (category: Category, language: Language): string =>
  categories[category][language];

/**
 * A dish's ingredients, grouped by category in the order of
 * `CATEGORY_IDS`, each kept in the order the dish lists it.
 */
export const byCategory = (
  dishIngredients: readonly string[]
): { category: Category; ingredients: string[] }[] =>
  CATEGORY_IDS.flatMap((category) => {
    const these = dishIngredients.filter((i) => categoryOf(i) === category);

    return these.length > 0 ? [{ category, ingredients: these }] : [];
  });
