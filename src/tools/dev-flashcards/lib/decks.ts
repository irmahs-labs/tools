import angularFile from "./data/angular.json";
import csharpFile from "./data/csharp.json";
import dotnetFile from "./data/dotnet.json";
import javaFile from "./data/java.json";
import reactFile from "./data/react.json";
import springBootFile from "./data/spring-boot.json";
import { DeckFileSchema } from "./schema";
import type { CardEntry, DeckFile, DeckId } from "./schema";

/**
 * Every deck, checked against the schema, in the picker's order. To add
 * one: its file in `data/`, its id in `DECK_IDS` (`schema.ts`), and it here.
 */
export const DECKS: readonly DeckFile[] = [
  javaFile,
  springBootFile,
  csharpFile,
  dotnetFile,
  reactFile,
  angularFile,
].map((file) => DeckFileSchema.parse(file));

/** A card with the deck it belongs to. */
export type Card = CardEntry & { deck: DeckId };

/** Every card, from every deck. */
export const CARDS: readonly Card[] = DECKS.flatMap((deck) =>
  deck.cards.map((card) => ({ ...card, deck: deck.id }))
);

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export const cardById = (id: string): Card | undefined => BY_ID.get(id);

export const deckById = (id: DeckId): DeckFile => {
  const deck = DECKS.find((d) => d.id === id);

  if (!deck) {
    throw new Error(`No deck ${id}`);
  }

  return deck;
};

/** The deck's name, with the version picked for a language: "Java 21". */
export const deckLabel = (id: DeckId, version?: number): string => {
  const { name, versions } = deckById(id);

  return versions && version !== undefined ? `${name} ${version}` : name;
};

/** "Java 25+" for a card that needs a version, or "". */
export const sinceLabel = (card: Card): string =>
  card.since === undefined ? "" : `${deckById(card.deck).name} ${card.since}+`;
