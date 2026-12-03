import { describe, expect, it } from "vitest";

import { CARDS, cardById, DECKS, deckLabel, sinceLabel } from "./decks";
import type { Card } from "./decks";
import { DECK_IDS } from "./schema";
import type { DeckId } from "./schema";
import {
  addDays,
  answer,
  cardsFor,
  dayOf,
  nextDue,
  optionsOf,
  SESSION_SIZE,
  sessionCards,
  shuffle,
  versionOf,
} from "./study";

/** Where each deck's cards may point: its official docs. */
const OFFICIAL = {
  angular: ["angular.dev"],
  csharp: ["learn.microsoft.com"],
  dotnet: ["learn.microsoft.com", "dotnet.microsoft.com"],
  java: ["docs.oracle.com", "openjdk.org"],
  react: ["react.dev"],
  "spring-boot": ["docs.spring.io"],
} satisfies Record<DeckId, readonly string[]>;

const card = (id: string): Card => {
  const found = cardById(id);

  if (!found) {
    throw new Error(`No card ${id}`);
  }

  return found;
};

describe("the decks", () => {
  it("has a file for every deck, each once", () => {
    const ids = DECKS.map((d) => d.id);
    expect(new Set(ids)).toEqual(new Set(DECK_IDS));
    expect(ids).toHaveLength(DECK_IDS.length);
  });

  it("has at least 25 cards in each deck", () => {
    for (const deck of DECKS) {
      expect(deck.cards.length, deck.id).toBeGreaterThanOrEqual(25);
    }
  });

  it("gives every card a unique id that starts like its deck's", () => {
    const prefixes = {
      angular: "ng-",
      csharp: "cs-",
      dotnet: "net-",
      java: "java-",
      react: "react-",
      "spring-boot": "sb-",
    } satisfies Record<DeckId, string>;

    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);

    for (const c of CARDS) {
      expect(c.id.startsWith(prefixes[c.deck]), c.id).toBe(true);
    }
  });

  it("gives every card a question, four different answers and why", () => {
    for (const c of CARDS) {
      expect(c.question.trim(), c.id).not.toBe("");
      expect(c.why.trim(), c.id).not.toBe("");
      expect(c.topic.trim(), c.id).not.toBe("");
      expect(new Set([c.answer, ...c.wrong]).size, c.id).toBe(4);
    }
  });

  it("closes every backtick, so code shows as code", () => {
    for (const c of CARDS) {
      for (const text of [c.question, c.answer, ...c.wrong, c.why]) {
        expect(text.split("`").length % 2, `${c.id}: ${text}`).toBe(1);
      }
    }
  });

  it("links every card to its deck's official docs over https", () => {
    for (const c of CARDS) {
      const url = new URL(c.source);
      expect(url.protocol, c.id).toBe("https:");
      expect(OFFICIAL[c.deck], c.id).toContain(url.hostname);
    }
  });

  it("only sets `since` on a language deck, no newer than its newest version", () => {
    for (const deck of DECKS) {
      for (const c of deck.cards) {
        if (c.since !== undefined) {
          expect(deck.versions, c.id).toBeDefined();
          expect(c.since, c.id).toBeLessThanOrEqual(deck.versions?.[0] ?? 0);
        }
      }
    }
  });

  it("pairs every twin both ways, across two decks", () => {
    for (const c of CARDS) {
      if (c.twin) {
        const twin = card(c.twin);
        expect(twin.twin, c.id).toBe(c.id);
        expect(twin.deck, c.id).not.toBe(c.deck);
      }
    }
  });

  it("names decks with their version", () => {
    expect(deckLabel("java", 21)).toBe("Java 21");
    expect(deckLabel("react")).toBe("React 19");
    expect(sinceLabel(card("java-compact-main"))).toBe("Java 25+");
    expect(sinceLabel(card("java-string-equals"))).toBe("");
  });
});

describe("picking cards", () => {
  it("defaults each language to its newest version", () => {
    expect(versionOf({ decks: ["java"], versions: {} }, "java")).toBe(25);
    expect(versionOf({ decks: ["java"], versions: { java: 9 } }, "java")).toBe(
      25
    );
    expect(versionOf({ decks: [], versions: {} }, "react")).toBeUndefined();
  });

  it("leaves out cards newer than the version picked", () => {
    const java21 = cardsFor({ decks: ["java"], versions: { java: 21 } });
    const java25 = cardsFor({ decks: ["java"], versions: { java: 25 } });
    const ids21 = java21.map((c) => c.id);

    expect(ids21).not.toContain("java-compact-main");
    expect(ids21).toContain("java-switch-patterns");
    expect(java25.map((c) => c.id)).toContain("java-compact-main");
    expect(java21.length).toBeLessThan(java25.length);
  });

  it("only takes cards from the decks picked", () => {
    const cards = cardsFor({ decks: ["react", "dotnet"], versions: {} });
    expect(new Set(cards.map((c) => c.deck))).toEqual(
      new Set(["react", "dotnet"])
    );
    expect(cardsFor({ decks: [], versions: {} })).toEqual([]);
  });
});

describe("spaced repetition", () => {
  const today = "2026-12-03";
  const strings = card("java-string-equals");

  it("moves a right answer up a box, a wrong one back to box 1", () => {
    let progress = answer({}, strings, true, today);
    expect(progress[strings.id]).toEqual({ box: 2, due: "2026-12-04" });

    progress = answer(progress, strings, true, today);
    expect(progress[strings.id]).toEqual({ box: 3, due: "2026-12-06" });

    progress = answer(progress, strings, true, today);
    expect(progress[strings.id]).toEqual({ box: 4, due: "2026-12-10" });

    progress = answer(progress, strings, false, today);
    expect(progress[strings.id]).toEqual({ box: 1, due: today });
    expect(answer({}, strings, false, today)[strings.id]).toEqual({
      box: 1,
      due: today,
    });
  });

  it("stops at the top box, two weeks out", () => {
    let progress = {};

    for (let i = 0; i < 8; i += 1) {
      progress = answer(progress, strings, true, today);
    }

    expect(answer(progress, strings, true, today)[strings.id]).toEqual({
      box: 5,
      due: "2026-12-17",
    });
  });

  it("counts days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(dayOf(new Date(2026, 1, 5))).toBe("2026-02-05");
  });

  it("starts with due cards, then new ones, at most a session's worth", () => {
    const cards = cardsFor({ decks: ["java"], versions: {} });
    const [first, second] = cards;

    if (!first || !second) {
      throw new Error("No cards");
    }

    const progress = {
      [first.id]: { box: 2, due: today },
      [second.id]: { box: 3, due: "2026-12-10" },
    };

    const session = sessionCards(cards, progress, today);
    expect(session).toHaveLength(SESSION_SIZE);
    expect(session[0]).toBe(first);
    expect(session).not.toContain(second);
    expect(nextDue(cards, progress, today)).toBe("2026-12-10");
  });

  it("has nothing to study when every card is waiting, unless asked anyway", () => {
    const cards = cardsFor({ decks: ["angular"], versions: {} });

    const later = Object.fromEntries(
      cards.map((c) => [c.id, { box: 5, due: "2027-01-01" }])
    );

    expect(sessionCards(cards, later, today)).toEqual([]);
    expect(sessionCards(cards, later, today, { anyway: true })).toHaveLength(
      SESSION_SIZE
    );
  });

  it("shuffles the answers and knows which one is right", () => {
    const { options, right } = optionsOf(strings, () => 0);
    expect(options).toHaveLength(4);
    expect(options[right]).toBe(strings.answer);
    expect(new Set(shuffle([1, 2, 3, 4], () => 0.5))).toEqual(
      new Set([1, 2, 3, 4])
    );
  });
});
