// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { App } from "../../../app";
import { setUpDom } from "../../../components/dom-test-setup";
import { CARDS } from "../lib/decks";
import { STORAGE_KEY } from "../lib/storage";
import { FLASHCARDS_HOME } from "../paths";

setUpDom();

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", FLASHCARDS_HOME);
});

/** The card on screen and its right answer's button. */
const currentCard = () => {
  const article = screen.getByRole("article");
  const question = within(article).getByRole("heading", { level: 2 });
  const options = within(article).getAllByRole("button");

  return { article, options, question: question.textContent ?? "" };
};

const savedProgress = (): object =>
  JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").progress ?? {};

describe("Dev Flashcards", () => {
  it("starts on Java and Spring Boot with every card new", () => {
    render(<App />);
    expect(screen.getByRole("checkbox", { name: "Java" })).toHaveProperty(
      "checked",
      true
    );
    expect(
      screen.getByRole("checkbox", { name: "Spring Boot 4" })
    ).toHaveProperty("checked", true);
    expect(screen.getByText(/^0 due · \d+ new$/u)).toBeTruthy();
  });

  it("turns the picked answer green or red, shows the right one and saves it", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "start" }));

    const { options } = currentCard();
    const [first] = options;

    if (!first) {
      throw new Error("No options");
    }

    await userEvent.click(first);

    const right = screen.getByText(/Correct answer|Your answer · correct/u);
    expect(right.closest("button")?.className).toContain("right");

    if (first.className.includes("wrong")) {
      expect(within(first).getByText("Your answer")).toBeTruthy();
    } else {
      expect(first.className).toContain("right");
    }

    expect(screen.getByRole("link", { name: /Read more/u })).toBeTruthy();
    expect(Object.keys(savedProgress())).toHaveLength(1);
  });

  it("answers with the keyboard and moves on with Enter", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "start" }));
    const before = currentCard().question;

    await userEvent.keyboard("2");
    expect(screen.getByRole("button", { name: "next card" })).toBeTruthy();

    await userEvent.keyboard("{Enter}");
    expect(currentCard().question).not.toBe(before);
    expect(screen.getByText(/^Card 2 of 20/u)).toBeTruthy();
  });

  it("shows only the version picked's cards", async () => {
    render(<App />);
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Spring Boot 4" })
    );

    const all = screen.getByText(/^0 due · \d+ new$/u).textContent;
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Java version" }),
      "21"
    );

    expect(screen.getByText(/^0 due · \d+ new$/u).textContent).not.toBe(all);
  });

  it("picks decks with the shortcuts, and asks for one when none is picked", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "C# + .NET" }));
    expect(screen.getByRole("checkbox", { name: "C#" })).toHaveProperty(
      "checked",
      true
    );
    expect(screen.getByRole("checkbox", { name: "Java" })).toHaveProperty(
      "checked",
      false
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "C#" }));
    await userEvent.click(screen.getByRole("checkbox", { name: ".NET 10" }));
    expect(screen.getByText("Pick at least one deck.")).toBeTruthy();
  });

  it("names a card's twin in the other language, then shows the result", async () => {
    // Every Java card waits for later except the one on `==` and `.equals()`
    const progress = Object.fromEntries(
      CARDS.filter(
        (c) => c.deck === "java" && c.id !== "java-string-equals"
      ).map((c) => [c.id, { box: 5, due: "2999-01-01" }])
    );

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ decks: ["java"], progress, versions: {} })
    );

    render(<App />);
    expect(screen.getByText("0 due · 1 new")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "start" }));
    await userEvent.keyboard("1");

    expect(document.querySelector(".flash-twin")?.textContent).toMatch(
      /^Same question in C#: In C#, what does == do/u
    );

    await userEvent.click(screen.getByRole("button", { name: "see results" }));
    expect(screen.getByText(/^You knew [01] of 1\.$/u)).toBeTruthy();
  });
});
