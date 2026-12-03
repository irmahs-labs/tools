import * as z from "zod/mini";

/**
 * The shape of the JSON files in `data/`: one file per anime or game in
 * `data/sources/`, and `data/ingredients.json` for what every source
 * shares. `data.ts` reads them through these schemas, so a file that
 * doesn't fit fails the tests.
 */

/** Every anime and game, by the `id` its file gives. */
export const SOURCE_IDS = [
  "food-wars",
  "sweetness-and-lightning",
  "delicious-in-dungeon",
  "campfire-cooking",
  "restaurant-to-another-world",
  "koizumi-ramen",
  "deaimon",
  "pokemon-sleep",
] as const;

export const SourceIdSchema = z.enum(SOURCE_IDS);

export const SourceKindSchema = z.enum(["anime", "game"]);

/** The kinds of ingredient, in the order they're shown. */
export const CATEGORY_IDS = [
  "protein",
  "dairy",
  "vegetable",
  "fruit",
  "carbs",
  "spices",
  "sauce",
  "oils",
  "nuts",
  "sweetener",
  "alcohol",
  "liquid",
  "other",
] as const;

export const CategorySchema = z.enum(CATEGORY_IDS);

/** Words a visitor reads, in both languages. */
const WordsSchema = z.object({ en: z.string(), fr: z.string() });

/**
 * A dish as its source file writes it: its name as the show or game gives
 * it (the same in both languages), who cooked it (left out when nobody in
 * particular), where it appears (a key of the file's `scenes`), the
 * challenge's theme ingredient if it had one, its ingredients, and its
 * one-liner.
 */
const DishEntrySchema = z.object({
  blurb: WordsSchema,
  cook: z.optional(z.string()),
  ingredients: z.array(z.string()),
  name: z.string(),
  scene: z.string(),
  theme: z.optional(z.string()),
});

/**
 * One anime or game. `ingredientNames` is for a game that names its
 * ingredients its own way: its dishes use the game's names, and this
 * gives the real food behind each one ("Fancy Apple" is apple). `notes`
 * says where the list comes from, for whoever edits it.
 */
export const SourceFileSchema = z.object({
  dishes: z.array(DishEntrySchema),
  id: SourceIdSchema,
  ingredientNames: z.optional(z.record(z.string(), z.string())),
  kind: SourceKindSchema,
  name: z.string(),
  notes: z.optional(z.string()),
  scenes: z.record(z.string(), WordsSchema),
});

/**
 * Every ingredient the dishes use, by its English name: its French name
 * and its category. `categories` names each category in both languages
 * and gives it a colour, a light hex the dark ingredient text stays
 * readable on.
 */
export const IngredientsFileSchema = z.object({
  categories: z.record(
    CategorySchema,
    z.object({
      colour: z.string().check(z.regex(/^#[\da-f]{6}$/u)),
      en: z.string(),
      fr: z.string(),
    })
  ),
  ingredients: z.record(
    z.string(),
    z.object({ category: CategorySchema, fr: z.string() })
  ),
});

export type SourceId = z.infer<typeof SourceIdSchema>;

export type SourceKind = z.infer<typeof SourceKindSchema>;

export type Category = z.infer<typeof CategorySchema>;

export type Words = z.infer<typeof WordsSchema>;

export type SourceFile = z.infer<typeof SourceFileSchema>;
