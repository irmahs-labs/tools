import * as z from "zod/mini";

/**
 * The shape of the decks in `data/`, one JSON file per deck. `decks.ts`
 * reads them through these schemas, so a file that doesn't fit fails the
 * tests. The cards are in English only; the page around them is in both
 * languages.
 */

/** Every deck, by the `id` its file gives, in the order the picker lists them. */
export const DECK_IDS = [
  "java",
  "spring-boot",
  "csharp",
  "dotnet",
  "react",
  "angular",
] as const;

export const DeckIdSchema = z.enum(DECK_IDS);

/** The picker's groups: a language with its framework, and the front ends. */
export const GROUP_IDS = ["java", "csharp", "front-end"] as const;

export const GroupSchema = z.enum(GROUP_IDS);

/**
 * One multiple-choice card: the right answer and three wrong ones, shuffled
 * when shown; why the answer is right; and the official docs page it was
 * checked against. `since` is the language version a card needs (a Java 25
 * card isn't shown to someone studying Java 21). `twin` is the id of the
 * card that asks the same thing in another deck, which names this one back.
 */
export const CardSchema = z.object({
  answer: z.string(),
  id: z.string(),
  question: z.string(),
  since: z.optional(z.number()),
  source: z.string(),
  topic: z.string(),
  twin: z.optional(z.string()),
  why: z.string(),
  wrong: z.tuple([z.string(), z.string(), z.string()]),
});

/**
 * A deck: its name as the picker shows it ("Java", "Spring Boot 4"), its
 * group, the versions a visitor can pick, newest first (languages only:
 * each framework is its current version), and its cards.
 */
export const DeckFileSchema = z.object({
  cards: z.array(CardSchema),
  group: GroupSchema,
  id: DeckIdSchema,
  name: z.string(),
  versions: z.optional(z.array(z.number())),
});

export type DeckId = z.infer<typeof DeckIdSchema>;

export type Group = z.infer<typeof GroupSchema>;

export type CardEntry = z.infer<typeof CardSchema>;

export type DeckFile = z.infer<typeof DeckFileSchema>;
