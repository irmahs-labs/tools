import { CARDS, deckById } from "./decks";
import type { Card } from "./decks";
import type { DeckId } from "./schema";

/**
 * Spaced repetition in five boxes. A new card counts as box 1. A right
 * answer moves it up a box, a wrong one sends it back to box 1, and its box
 * says how many days until it's due again: a missed card comes back the
 * same day, one known for a while in two weeks.
 */
export const BOX_DAYS = [0, 1, 3, 7, 14] as const;

export const TOP_BOX = BOX_DAYS.length;

/** Where a card is: its box (1 to 5) and the day it's next due. */
export interface CardProgress {
  box: number;
  due: string;
}

export type Progress = Readonly<Record<string, CardProgress>>;

/** What a visitor picked: the decks, and the version of each language. */
export interface Selection {
  decks: readonly DeckId[];
  versions: Readonly<Partial<Record<DeckId, number>>>;
}

/** The most cards in one session. */
export const SESSION_SIZE = 20;

const pad = (n: number) => String(n).padStart(2, "0");

/** A day as `YYYY-MM-DD`, in the visitor's own time zone. */
export const dayOf = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const addDays = (day: string, days: number): string => {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);

  return dayOf(new Date(year, month - 1, date + days));
};

/** The version picked for a language deck, else its newest. */
export const versionOf = (
  selection: Selection,
  deck: DeckId
): number | undefined => {
  const { versions } = deckById(deck);

  if (!versions) {
    return undefined;
  }

  const picked = selection.versions[deck];

  return picked !== undefined && versions.includes(picked)
    ? picked
    : versions[0];
};

/** The cards in the picked decks that the picked versions have. */
export const cardsFor = (selection: Selection): Card[] =>
  CARDS.filter((card) => {
    if (!selection.decks.includes(card.deck)) {
      return false;
    }

    const version = versionOf(selection, card.deck);

    return (
      card.since === undefined || version === undefined || card.since <= version
    );
  });

export const isNew = (progress: Progress, card: Card): boolean =>
  !Object.hasOwn(progress, card.id);

/** A card seen before whose day has come. */
export const isDue = (progress: Progress, card: Card, today: string) => {
  const entry = progress[card.id];

  return entry !== undefined && entry.due <= today;
};

/** Where a card goes after an answer. */
export const answer = (
  progress: Progress,
  card: Card,
  right: boolean,
  today: string
) => {
  const box = right ? Math.min((progress[card.id]?.box ?? 1) + 1, TOP_BOX) : 1;

  return {
    ...progress,
    [card.id]: { box, due: addDays(today, BOX_DAYS[box - 1] ?? 0) },
  } satisfies Progress;
};

/** A shuffled copy, Fisher–Yates. */
export const shuffle = <T>(
  items: readonly T[],
  random: () => number = Math.random
): T[] => {
  const out = [...items];

  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }

  return out;
};

/**
 * The cards for one session: due ones first, then new ones, at most
 * `SESSION_SIZE`. With `anyway`, any of the cards when none are waiting.
 */
export const sessionCards = (
  cards: readonly Card[],
  progress: Progress,
  today: string,
  { anyway = false, random = Math.random } = {}
): Card[] => {
  if (anyway) {
    return shuffle(cards, random).slice(0, SESSION_SIZE);
  }

  const due = shuffle(
    cards.filter((c) => isDue(progress, c, today)),
    random
  );

  const fresh = shuffle(
    cards.filter((c) => isNew(progress, c)),
    random
  );

  return [...due, ...fresh].slice(0, SESSION_SIZE);
};

/** The soonest day after today that one of these cards is due, or "". */
export const nextDue = (
  cards: readonly Card[],
  progress: Progress,
  today: string
): string => {
  let soonest = "";

  for (const card of cards) {
    const due = progress[card.id]?.due ?? "";

    if (due > today && (soonest === "" || due < soonest)) {
      soonest = due;
    }
  }

  return soonest;
};

/** The card's four answers, shuffled, and which of them is right. */
export const optionsOf = (card: Card, random: () => number = Math.random) => {
  const options = shuffle([card.answer, ...card.wrong], random);

  return { options, right: options.indexOf(card.answer) };
};
