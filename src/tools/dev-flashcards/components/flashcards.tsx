import { Fragment, useEffect, useState } from "react";

import { Footer } from "../../../components/footer";
import { ToolHeader } from "../../../components/tool-header";
import { Window } from "../../../components/window";
import { LOCALES, useCopy, useLanguage } from "../../../lib/language";
import { cardById, DECKS, deckById, sinceLabel } from "../lib/decks";
import type { Card } from "../lib/decks";
import type { DeckId, Group } from "../lib/schema";
import { loadSaved, save } from "../lib/storage";
import type { Saved } from "../lib/storage";
import {
  answer,
  cardsFor,
  dayOf,
  isDue,
  isNew,
  nextDue,
  optionsOf,
  sessionCards,
  versionOf,
} from "../lib/study";
import type { Selection } from "../lib/study";

const COPY = {
  en: {
    again: "study again",
    anyway: "practise anyway",
    card: (n: number, total: number) => `Card ${n} of ${total}`,
    correct: "Correct answer",
    counts: (due: number, fresh: number) => `${due} due · ${fresh} new`,
    decks: "decks",
    groups: {
      csharp: "C#",
      "front-end": "Front end",
      java: "Java",
    } satisfies Record<Group, string>,
    lead: "Multiple-choice questions on Java, C# and their frameworks, each checked against the official docs. Cards you miss come back sooner.",
    missed: "To look at again",
    next: "next card",
    nextDue: (day: string) => `Next cards due ${day}.`,
    none: "Pick at least one deck.",
    nothingDue: "Nothing due today: well done.",
    readMore: "Read more",
    result: (right: number, total: number) => `You knew ${right} of ${total}.`,
    score: (right: number, wrong: number) => `${right} right, ${wrong} wrong`,
    seeResults: "see results",
    shortcuts: "shortcuts",
    start: "start",
    title: "Test what you know",
    twin: (deck: string) => `Same question in ${deck}:`,
    version: (deck: string) => `${deck} version`,
    yours: "Your answer",
    yoursRight: "Your answer · correct",
  },
  fr: {
    again: "réviser encore",
    anyway: "s’entraîner quand même",
    card: (n: number, total: number) => `Carte ${n} sur ${total}`,
    correct: "Bonne réponse",
    counts: (due: number, fresh: number) =>
      `${due} à revoir · ${fresh} nouvelles`,
    decks: "paquets",
    groups: {
      csharp: "C#",
      "front-end": "Front-end",
      java: "Java",
    } satisfies Record<Group, string>,
    lead: "Des questions à choix multiples sur Java, C# et leurs frameworks, chacune vérifiée dans la documentation officielle (en anglais). Les cartes ratées reviennent plus tôt.",
    missed: "À revoir",
    next: "carte suivante",
    nextDue: (day: string) => `Prochaines cartes le ${day}.`,
    none: "Choisissez au moins un paquet.",
    nothingDue: "Rien à revoir aujourd’hui : bravo.",
    readMore: "En savoir plus",
    result: (right: number, total: number) =>
      `Vous en connaissiez ${right} sur ${total}.`,
    score: (right: number, wrong: number) =>
      `${right} juste${right > 1 ? "s" : ""}, ${wrong} faux`,
    seeResults: "voir le résultat",
    shortcuts: "raccourcis",
    start: "commencer",
    title: "Testez vos connaissances",
    twin: (deck: string) => `La même question en ${deck} :`,
    version: (deck: string) => `Version de ${deck}`,
    yours: "Votre réponse",
    yoursRight: "Votre réponse · juste",
  },
};

const GROUPS: readonly Group[] = ["java", "csharp", "front-end"];

const PRESETS: readonly { label: string; decks: DeckId[] }[] = [
  { decks: ["java", "spring-boot"], label: "Java + Spring Boot" },
  { decks: ["csharp", "dotnet"], label: "C# + .NET" },
  { decks: ["react", "angular"], label: "React + Angular" },
];

const KEYS = ["A", "B", "C", "D"];

/** Text with `code` in backticks, shown as code. */
export const CardText = ({ text }: { text: string }) => (
  <>
    {text.split("`").map((part, i) =>
      i % 2 === 1 ? (
        // oxlint-disable-next-line no-array-index-key -- the pieces of one fixed string
        <code key={i}>{part}</code>
      ) : (
        // oxlint-disable-next-line no-array-index-key -- the pieces of one fixed string
        <Fragment key={i}>{part}</Fragment>
      )
    )}
  </>
);

interface Question {
  card: Card;
  options: string[];
  right: number;
}

type Phase =
  | { kind: "idle" }
  | {
      kind: "playing";
      questions: Question[];
      index: number;
      chosen: number | null;
      results: boolean[];
    }
  | { kind: "done"; questions: Question[]; results: boolean[] };

const sameDecks = (a: readonly DeckId[], b: readonly DeckId[]) =>
  a.length === b.length && b.every((id) => a.includes(id));

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName);

/** A day as the page's language writes it: "Friday 5 December". */
const useDayName = () => {
  const language = useLanguage();

  return (day: string) => {
    const [year = 0, month = 1, date = 1] = day.split("-").map(Number);

    return new Date(year, month - 1, date).toLocaleDateString(
      LOCALES[language],
      { day: "numeric", month: "long", weekday: "long" }
    );
  };
};

const QuestionCard = ({
  question,
  number,
  total,
  chosen,
  results,
  onChoose,
  onNext,
  last,
}: {
  question: Question;
  number: number;
  total: number;
  chosen: number | null;
  results: readonly boolean[];
  onChoose: (option: number) => void;
  onNext: () => void;
  last: boolean;
}) => {
  const t = useCopy(COPY);
  const { card, options, right } = question;
  const twin = card.twin ? cardById(card.twin) : undefined;
  const since = sinceLabel(card);
  const rights = results.filter(Boolean).length;

  const stateOf = (option: number) => {
    if (chosen === null) {
      return "";
    }

    if (option === right) {
      return "right";
    }

    return option === chosen ? "wrong" : "dim";
  };

  return (
    <article className="flash-card" aria-label={t.card(number, total)}>
      <progress
        className="flash-progress"
        aria-label={t.card(number, total)}
        max={total}
        value={results.length}
      />
      <p className="flash-meta">
        <span className="badge">{deckById(card.deck).name}</span>
        <span className="badge">{card.topic}</span>
        {since ? <span className="badge flash-since">{since}</span> : null}
        <span className="flash-count">
          {t.card(number, total)} · {t.score(rights, results.length - rights)}
        </span>
      </p>
      <h2 className="flash-question">
        <CardText text={card.question} />
      </h2>
      <ol className="flash-options">
        {options.map((option, i) => {
          const state = stateOf(i);

          return (
            <li key={option}>
              <button
                type="button"
                className={`flash-option ${state}`}
                aria-disabled={chosen !== null}
                aria-pressed={chosen === i}
                onClick={() => onChoose(i)}
              >
                <span className="flash-key" aria-hidden="true">
                  {state === "right" ? "✓" : ""}
                  {state === "wrong" ? "✗" : ""}
                  {state === "" || state === "dim" ? KEYS[i] : ""}
                </span>
                <span className="flash-text">
                  <CardText text={option} />
                </span>
                {state === "right" ? (
                  <span className="flash-tag">
                    {chosen === i ? t.yoursRight : t.correct}
                  </span>
                ) : null}
                {state === "wrong" ? (
                  <span className="flash-tag">{t.yours}</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
      {chosen === null ? null : (
        <div className="flash-why" aria-live="polite">
          <p>
            <CardText text={card.why} />
          </p>
          {twin ? (
            <p className="flash-twin">
              {t.twin(deckById(twin.deck).name)}{" "}
              <CardText text={twin.question} />
            </p>
          ) : null}
          <p>
            <a href={card.source} target="_blank" rel="noopener noreferrer">
              {t.readMore}: {new URL(card.source).hostname} ↗
            </a>
          </p>
          <button
            type="button"
            className="pill primary big flash-next"
            onClick={onNext}
          >
            {last ? t.seeResults : t.next}
          </button>
        </div>
      )}
    </article>
  );
};

/** The study page: pick decks, then answer cards one at a time. */
export const Flashcards = () => {
  const t = useCopy(COPY);
  const dayName = useDayName();
  const [saved, setSaved] = useState<Saved>(loadSaved);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const { selection, progress } = saved;
  // The day the page counts from, moved on when a session starts
  const [today, setToday] = useState(() => dayOf(new Date()));

  const cards = cardsFor(selection);
  const due = cards.filter((c) => isDue(progress, c, today)).length;
  const fresh = cards.filter((c) => isNew(progress, c)).length;

  const keep = (next: Saved) => {
    setSaved(next);
    save(next);
  };

  const choose = (selectionNext: Selection) => {
    keep({ ...saved, selection: selectionNext });
    setPhase({ kind: "idle" });
  };

  const toggle = (id: DeckId) =>
    choose({
      ...selection,
      decks: selection.decks.includes(id)
        ? selection.decks.filter((d) => d !== id)
        : [...selection.decks, id],
    });

  const start = (anyway: boolean) => {
    const now = dayOf(new Date());
    setToday(now);

    const questions = sessionCards(cardsFor(selection), progress, now, {
      anyway,
    }).map((card) => ({ card, ...optionsOf(card) }));

    setPhase({
      chosen: null,
      index: 0,
      kind: "playing",
      questions,
      results: [],
    });
  };

  const pick = (option: number) => {
    if (phase.kind !== "playing" || phase.chosen !== null) {
      return;
    }

    const question = phase.questions[phase.index];

    if (!question) {
      return;
    }

    const right = option === question.right;
    keep({ ...saved, progress: answer(progress, question.card, right, today) });
    setPhase({ ...phase, chosen: option, results: [...phase.results, right] });
  };

  const advance = () => {
    if (phase.kind !== "playing" || phase.chosen === null) {
      return;
    }

    if (phase.index + 1 >= phase.questions.length) {
      setPhase({
        kind: "done",
        questions: phase.questions,
        results: phase.results,
      });
    } else {
      setPhase({ ...phase, chosen: null, index: phase.index + 1 });
    }
  };

  useEffect(() => {
    if (phase.kind !== "playing") {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey) {
        return;
      }

      const key = event.key.toUpperCase();

      const option = "1234".includes(key) ? Number(key) - 1 : KEYS.indexOf(key);

      if (key.length === 1 && option >= 0 && phase.chosen === null) {
        pick(option);
      } else if (event.key === "Enter" && phase.chosen !== null) {
        event.preventDefault();
        advance();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  });

  const nextDay = nextDue(cards, progress, today);

  const idle = () => {
    if (selection.decks.length === 0) {
      return <p className="muted">{t.none}</p>;
    }

    if (due + fresh > 0) {
      return (
        <>
          <p className="flash-counts">{t.counts(due, fresh)}</p>
          <button
            type="button"
            className="pill primary big"
            onClick={() => start(false)}
          >
            {t.start}
          </button>
        </>
      );
    }

    return (
      <>
        <p className="flash-counts">
          {t.nothingDue} {nextDay ? t.nextDue(dayName(nextDay)) : ""}
        </p>
        <button
          type="button"
          className="pill primary big"
          onClick={() => start(true)}
        >
          {t.anyway}
        </button>
      </>
    );
  };

  const done = (questions: Question[], results: boolean[]) => {
    const missed = questions.filter((_, i) => !results[i]);

    return (
      <section className="flash-done" aria-live="polite">
        <h2 className="flash-question">
          {t.result(results.filter(Boolean).length, results.length)}
        </h2>
        {missed.length > 0 ? (
          <>
            <h3 className="dish-heading">{t.missed}</h3>
            <ul className="flash-missed">
              {missed.map(({ card }) => (
                <li key={card.id}>
                  <CardText text={card.question} />
                  <strong>
                    <CardText text={card.answer} />
                  </strong>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {nextDay ? (
          <p className="muted">{t.nextDue(dayName(nextDay))}</p>
        ) : null}
        <button
          type="button"
          className="pill primary big"
          onClick={() => setPhase({ kind: "idle" })}
        >
          {t.again}
        </button>
      </section>
    );
  };

  const body = () => {
    if (phase.kind === "playing") {
      const question = phase.questions[phase.index];

      return question ? (
        <QuestionCard
          key={question.card.id}
          question={question}
          number={phase.index + 1}
          total={phase.questions.length}
          chosen={phase.chosen}
          results={phase.results}
          onChoose={pick}
          onNext={advance}
          last={phase.index + 1 >= phase.questions.length}
        />
      ) : null;
    }

    if (phase.kind === "done") {
      return done(phase.questions, phase.results);
    }

    return idle();
  };

  return (
    <div className="page dotted">
      <ToolHeader slug="dev-flashcards" />

      <main className="landing flash">
        <Window name="flashcards.md" className="hero flash-hero">
          <div className="hero-copy flash-copy">
            <h1>{t.title}</h1>
            {phase.kind === "idle" ? (
              <p className="hero-lead">{t.lead}</p>
            ) : null}
            {body()}
          </div>
        </Window>

        <fieldset className="panel flash-decks">
          <legend>{t.decks}</legend>
          <p className="flash-shortcuts-name">{t.shortcuts}</p>
          <div className="food-presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="toggle food-preset"
                aria-pressed={sameDecks(selection.decks, preset.decks)}
                onClick={() => choose({ ...selection, decks: preset.decks })}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {GROUPS.map((group) => (
            <div key={group} className="food-group">
              <h2 className="food-group-name">{t.groups[group]}</h2>
              {DECKS.filter((d) => d.group === group).map((deck) => (
                <div key={deck.id} className="flash-deck">
                  <label className="switch-row food-source">
                    <span>{deck.name}</span>
                    <input
                      type="checkbox"
                      checked={selection.decks.includes(deck.id)}
                      onChange={() => toggle(deck.id)}
                    />
                  </label>
                  {deck.versions ? (
                    <select
                      className="select flash-version"
                      aria-label={t.version(deck.name)}
                      value={versionOf(selection, deck.id)}
                      onChange={(event) =>
                        choose({
                          ...selection,
                          versions: {
                            ...selection.versions,
                            [deck.id]: Number(event.target.value),
                          },
                        })
                      }
                    >
                      {deck.versions.map((version) => (
                        <option key={version} value={version}>
                          {version}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </fieldset>
      </main>

      <Footer />
    </div>
  );
};
