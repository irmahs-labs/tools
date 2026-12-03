import * as z from "zod/mini";

import { DeckIdSchema } from "./schema";
import type { Progress, Selection } from "./study";

/**
 * What a visitor picked and how each card is going, kept in this browser's
 * localStorage only: nothing leaves the browser. Read through a schema, so
 * a damaged save starts over instead of breaking the page.
 */
export const STORAGE_KEY = "tools:dev-flashcards:v1";

const SavedSchema = z.object({
  decks: z.array(DeckIdSchema),
  progress: z.record(
    z.string(),
    z.object({ box: z.number(), due: z.string() })
  ),
  versions: z.record(z.string(), z.number()),
});

export interface Saved {
  selection: Selection;
  progress: Progress;
}

export const DEFAULT_SELECTION: Selection = {
  decks: ["java", "spring-boot"],
  versions: {},
};

export const loadSaved = (): Saved => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = SavedSchema.safeParse(raw ? JSON.parse(raw) : null);

    if (parsed.success) {
      const { decks, progress, versions } = parsed.data;

      return { progress, selection: { decks, versions } };
    }
  } catch {
    // Storage off or damaged: start over
  }

  return { progress: {}, selection: DEFAULT_SELECTION };
};

export const save = ({ selection, progress }: Saved) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        decks: selection.decks,
        progress,
        versions: selection.versions,
      })
    );
  } catch {
    // Storage full or off: progress stays for this visit
  }
};
