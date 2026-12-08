// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { App } from "../app";
import { chooseLanguage } from "../lib/language";
import { setUpDom } from "./dom-test-setup";

setUpDom();

afterEach(() => {
  act(() => chooseLanguage("en"));
  localStorage.clear();
});

describe("the header's language pill", () => {
  it("puts the page in French and back, and remembers it", async () => {
    const user = userEvent.setup();
    render(<App />);
    const english = screen.getByRole("button", { name: "EN, English" });
    expect(english.getAttribute("aria-pressed")).toBe("true");

    await user.click(screen.getByRole("button", { name: "FR, Français" }));
    expect(
      screen.getByRole("heading", {
        name: "Ma boîte à outils funky : de petits outils pour me faciliter un peu la vie.",
      })
    ).toBeTruthy();
    expect(localStorage.getItem("lang")).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");

    await user.click(screen.getByRole("button", { name: "EN, English" }));
    expect(
      screen.getByRole("heading", {
        name: "My funky toolbox: little tools to make my life a bit easier.",
      })
    ).toBeTruthy();
  });
});
