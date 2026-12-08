import type { ComponentType } from "react";

import type { Language } from "./lib/language";
import { Logo as AlbumCoverLogo } from "./tools/album-cover-maker/components/logo";
import { ALBUM_HOME, ALBUM_MAKER } from "./tools/album-cover-maker/paths";
import { Logo as FoodLogo } from "./tools/anime-game-food/components/logo";
import { FOOD_HOME } from "./tools/anime-game-food/paths";
import { Logo as CharacterLogo } from "./tools/character-maker/components/logo";
import { CHARACTER_HOME } from "./tools/character-maker/paths";
import { Logo as FlashcardsLogo } from "./tools/dev-flashcards/components/logo";
import { FLASHCARDS_HOME } from "./tools/dev-flashcards/paths";

/**
 * Every tool on the site. Adding one is an entry here and a folder under
 * src/tools/<slug>/, its pages under /<slug>; the hub lists it.
 */
export interface Tool {
  slug: string;
  href: string;
  /** Its name and the card's line, in each of the site's languages. */
  name: Record<Language, string>;
  blurb: Record<Language, string>;
  /** The card's window name, a file with an extension that exists. */
  legend: string;
  Logo: ComponentType<{ size?: number }>;
  /** Its own pages, for the phone's menu. */
  pages: readonly { href: string; name: Record<Language, string> }[];
}

export const TOOLS: readonly Tool[] = [
  {
    Logo: FoodLogo,
    blurb: {
      en: "Ever wanted to cook what they eat in anime?",
      fr: "Vous avez déjà eu envie de cuisiner ce qu’on mange dans les animés ?",
    },
    href: FOOD_HOME,
    legend: "anime-game-food.exe",
    name: { en: "Anime & Game Food", fr: "Anime & Game Food" },
    pages: [
      { href: FOOD_HOME, name: { en: "Get a dish", fr: "Tirer un plat" } },
    ],
    slug: "anime-game-food",
  },
  {
    Logo: FlashcardsLogo,
    blurb: {
      en: "Think you know your framework?",
      fr: "Vous pensez connaître votre framework ?",
    },
    href: FLASHCARDS_HOME,
    legend: "dev-flashcards.exe",
    name: { en: "Dev Flashcards", fr: "Dev Flashcards" },
    pages: [{ href: FLASHCARDS_HOME, name: { en: "Study", fr: "Réviser" } }],
    slug: "dev-flashcards",
  },
  {
    Logo: CharacterLogo,
    blurb: {
      en: "Your next character, without the maths.",
      fr: "Votre prochain personnage, sans les calculs.",
    },
    href: CHARACTER_HOME,
    legend: "character-maker.exe",
    name: { en: "Character Maker", fr: "Character Maker" },
    pages: [
      {
        href: CHARACTER_HOME,
        name: { en: "My characters", fr: "Mes personnages" },
      },
    ],
    slug: "character-maker",
  },
  {
    Logo: AlbumCoverLogo,
    blurb: {
      en: "Your album deserves a cover.",
      fr: "Votre album mérite une pochette.",
    },
    href: ALBUM_HOME,
    legend: "album-cover-maker.exe",
    name: { en: "Album Cover Maker", fr: "Album Cover Maker" },
    pages: [
      { href: ALBUM_HOME, name: { en: "About", fr: "À propos" } },
      {
        href: ALBUM_MAKER,
        name: { en: "Make a cover", fr: "Créer une pochette" },
      },
    ],
    slug: "album-cover-maker",
  },
];
