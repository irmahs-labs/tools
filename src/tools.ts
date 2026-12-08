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
import { Logo as UiComponentsLogo } from "./tools/ui-components/components/logo";
import { UI_HOME } from "./tools/ui-components/paths";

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
      en: "An anime and game food randomizer, from well-known titles.",
      fr: "Des plats d’animés et de jeux tirés au hasard, dans des titres connus.",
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
      en: "Multiple-choice cards on Java, Spring Boot, C#, .NET, React and Angular.",
      fr: "Des cartes à choix multiples sur Java, Spring Boot, C#, .NET, React et Angular.",
    },
    href: FLASHCARDS_HOME,
    legend: "dev-flashcards.exe",
    name: { en: "Dev Flashcards", fr: "Dev Flashcards" },
    pages: [{ href: FLASHCARDS_HOME, name: { en: "Study", fr: "Réviser" } }],
    slug: "dev-flashcards",
  },
  {
    Logo: UiComponentsLogo,
    blurb: {
      en: "Test your knowledge of UI components.",
      fr: "Testez vos connaissances sur les composants d’interface.",
    },
    href: UI_HOME,
    legend: "ui-components.exe",
    name: {
      en: "Do You Know Your UI Components?",
      fr: "Connaissez-vous vos composants d’interface ?",
    },
    pages: [{ href: UI_HOME, name: { en: "Quiz", fr: "Quiz" } }],
    slug: "ui-components",
  },
  {
    Logo: CharacterLogo,
    blurb: {
      en: "Create a level 1 fifth edition character.",
      fr: "Créez un personnage de niveau 1 pour la cinquième édition.",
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
      en: "Drop in a photo and create your album cover.",
      fr: "Glissez une photo et créez votre pochette d’album.",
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
