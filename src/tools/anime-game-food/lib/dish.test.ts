import { describe, expect, it } from "vitest";

import {
  byCategory,
  categoryColour,
  categoryName,
  categoryOf,
  DISHES,
  ingredientName,
  isKnownIngredient,
  SOURCE_FILES,
} from "./data";
import ingredientsFile from "./data/ingredients.json";
import { cookOf, pickDish, sceneOf, sourcesOfKind } from "./dish";
import type { SourceId } from "./dish";
import { CATEGORY_IDS, SOURCE_IDS } from "./schema";

const ofSource = (id: SourceId) => DISHES.filter((d) => d.source === id);

describe("the dishes", () => {
  it("has a file for every source, each once", () => {
    const ids = SOURCE_FILES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids)).toEqual(new Set(SOURCE_IDS));
  });

  it("has every Pokémon Sleep recipe but the three Mixed ones", () => {
    const pokemonSleep = ofSource("pokemon-sleep");
    expect(pokemonSleep).toHaveLength(81);
    expect(pokemonSleep.some((d) => d.name.startsWith("Mixed"))).toBe(false);
  });

  it("gives every dish a name, a known scene and at least one ingredient", () => {
    for (const dish of DISHES) {
      expect(dish.name.trim(), dish.name).not.toBe("");
      expect(sceneOf(dish, "en"), `${dish.name}: ${dish.scene}`).not.toBe("");
      expect(sceneOf(dish, "fr"), `${dish.name}: ${dish.scene}`).not.toBe("");
      expect(dish.ingredients.length, dish.name).toBeGreaterThan(0);
    }
  });

  it("names each dish once within its source, cook included", () => {
    const seen = new Set<string>();

    for (const dish of DISHES) {
      const key = `${dish.source}:${dish.name}:${dish.cook}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });

  it("lists an ingredient once per dish", () => {
    for (const dish of DISHES) {
      expect(new Set(dish.ingredients).size, dish.name).toBe(
        dish.ingredients.length
      );
    }
  });

  it("knows every ingredient and theme, with its French name and category", () => {
    for (const dish of DISHES) {
      for (const ingredient of [...dish.ingredients, dish.theme ?? "egg"]) {
        expect(isKnownIngredient(ingredient), ingredient).toBe(true);
      }
    }
  });

  it("only keeps ingredients a dish uses", () => {
    const used = new Set(
      DISHES.flatMap((d) => [...d.ingredients, d.theme ?? "egg"])
    );

    for (const ingredient of Object.keys(ingredientsFile.ingredients)) {
      expect(used.has(ingredient), ingredient).toBe(true);
    }
  });

  it("gives every dish a one-liner in both languages", () => {
    for (const dish of DISHES) {
      expect(dish.blurb.en.trim(), dish.name).not.toBe("");
      expect(dish.blurb.fr.trim(), dish.name).not.toBe("");
    }
  });

  it("only keeps scenes a dish uses", () => {
    for (const file of SOURCE_FILES) {
      for (const scene of Object.keys(file.scenes)) {
        expect(
          file.dishes.some((d) => d.scene === scene),
          `${file.id}: ${scene}`
        ).toBe(true);
      }
    }
  });

  it("uses real food for the game's ingredient names", () => {
    const pokemonSleep = ofSource("pokemon-sleep");
    const apples = pokemonSleep.find((d) => d.name === "Fancy Apple Curry");
    const tail = pokemonSleep.find((d) => d.name === "Grilled Tail Curry");

    expect(apples?.ingredients).toEqual(["apple"]);
    expect(tail?.ingredients).toContain("protein");
    expect(pokemonSleep.flatMap((d) => d.ingredients)).not.toContain(
      "Fancy Apple"
    );
  });

  it("sorts every ingredient into a category named in both languages", () => {
    expect(categoryOf("egg")).toBe("protein");
    expect(categoryOf("soy sauce")).toBe("sauce");
    expect(categoryOf("ginger")).toBe("spices");
    expect(categoryOf("rice")).toBe("carbs");
    expect(categoryOf("sake")).toBe("alcohol");
    expect(categoryOf("dashi")).toBe("liquid");
    expect(categoryOf("not food")).toBe("other");
    expect(categoryName("protein", "fr")).toBe("Protéines");

    for (const category of CATEGORY_IDS) {
      expect(categoryName(category, "en"), category).not.toBe("");
      expect(categoryName(category, "fr"), category).not.toBe("");
    }
  });

  it("gives each category its own colour", () => {
    const colours = CATEGORY_IDS.map(categoryColour);
    expect(new Set(colours).size).toBe(CATEGORY_IDS.length);
  });

  it("groups a dish's ingredients by category, in the categories' order", () => {
    expect(
      byCategory(["soy sauce", "rice", "egg", "scallion", "salt"])
    ).toEqual([
      { category: "protein", ingredients: ["egg"] },
      { category: "vegetable", ingredients: ["scallion"] },
      { category: "carbs", ingredients: ["rice"] },
      { category: "sauce", ingredients: ["soy sauce", "salt"] },
    ]);
  });

  it("says who cooked a dish in French", () => {
    const duo = ofSource("food-wars").find(
      (d) => d.name === "Bœuf Bourguignon"
    );

    expect(duo && cookOf(duo, "fr")).toBe("Yukihira Sōma et Tadokoro Megumi");
    expect(ingredientName("egg", "fr")).toBe("œuf");
    expect(ingredientName("egg", "en")).toBe("egg");
  });
});

describe("pickDish", () => {
  const all = new Set(sourcesOfKind());

  it("only picks from the sources chosen", () => {
    const games = new Set<SourceId>(sourcesOfKind("game"));

    for (let i = 0; i < 20; i += 1) {
      expect(pickDish(DISHES, games, null)?.source).toBe("pokemon-sleep");
    }

    const anime = new Set<SourceId>(sourcesOfKind("anime"));

    for (let i = 0; i < 20; i += 1) {
      expect(pickDish(DISHES, anime, null)?.source).not.toBe("pokemon-sleep");
    }
  });

  it("never shows the same dish twice in a row", () => {
    const first = pickDish(DISHES, all, null, () => 0);
    expect(first).toBe(DISHES[0]);
    expect(pickDish(DISHES, all, first, () => 0)).toBe(DISHES[1]);
  });

  it("keeps the one dish when there's only one", () => {
    const only = [DISHES[0]].filter((d) => d !== undefined);
    expect(pickDish(only, all, only[0] ?? null)).toBe(only[0]);
  });

  it("picks nothing when no source is chosen", () => {
    expect(pickDish(DISHES, new Set(), null)).toBeNull();
  });

  it("can reach the last dish", () => {
    expect(pickDish(DISHES, all, null, () => 0.999999)).toBe(DISHES.at(-1));
  });
});
