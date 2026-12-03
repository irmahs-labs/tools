import type { Language } from "../../../lib/language";
import { SOURCES } from "./data";
import type { SourceId, SourceKind, Words } from "./schema";

export type { SourceId, SourceKind } from "./schema";

/**
 * An anime or a game the dishes come from, from its file in
 * `data/sources/`. Its name is the same in both languages; `scenes` names
 * where each of its dishes appears.
 */
export interface Source {
  id: SourceId;
  kind: SourceKind;
  name: string;
  scenes: Readonly<Record<string, Words>>;
}

/**
 * A dish, read from its source's file: its name as the show or game gives
 * it (the same in both languages), who cooked it ("" when nobody in
 * particular), where it appears (a key of its source's `scenes`), a theme
 * ingredient when the challenge had one, its ingredients in English (the
 * keys of `data/ingredients.json`, a game's own names already turned into
 * real food), and its one-liner.
 */
export interface Dish {
  source: SourceId;
  name: string;
  cook: string;
  scene: string;
  theme?: string;
  ingredients: readonly string[];
  blurb: Words;
}

/** The source a dish comes from. */
export const sourceOf = (dish: Dish): Source => {
  const source = SOURCES.find((s) => s.id === dish.source);

  if (!source) {
    throw new Error(`No source ${dish.source}`);
  }

  return source;
};

/** "Season 1 · Training camp", in the page's language. */
export const sceneOf = (dish: Dish, language: Language): string =>
  sourceOf(dish).scenes[dish.scene]?.[language] ?? "";

/** The one line on a dish, in the page's language. */
export const blurbOf = (dish: Dish, language: Language): string =>
  dish.blurb[language];

/** The ids of every source of a kind, or of every source. */
export const sourcesOfKind = (kind?: SourceKind): SourceId[] =>
  SOURCES.flatMap((s) => (!kind || s.kind === kind ? [s.id] : []));

/** "Yukihira Sōma and Tadokoro Megumi" with the "and" in the page's language. */
export const cookOf = (dish: Dish, language: Language): string =>
  language === "fr"
    ? dish.cook
        .replaceAll(" and ", " et ")
        .replace(/^Team (?<team>.+)$/u, "L’équipe $<team>")
        .replace(/^Yukihira diner$/u, "Le restaurant Yukihira")
    : dish.cook;

/**
 * A dish from one of `sources`, never the one just shown when there's
 * another to pick. `random` is Math.random's shape, so tests can pass
 * their own. Null when no source is picked.
 */
export const pickDish = (
  dishes: readonly Dish[],
  sources: ReadonlySet<SourceId>,
  previous: Dish | null,
  random: () => number = Math.random
): Dish | null => {
  const from = dishes.filter((d) => sources.has(d.source));
  const fresh = from.length > 1 ? from.filter((d) => d !== previous) : from;

  if (fresh.length === 0) {
    return null;
  }

  return fresh[Math.floor(random() * fresh.length)] ?? null;
};
