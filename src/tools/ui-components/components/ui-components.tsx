import { useEffect, useEffectEvent, useRef, useState } from "react";
import * as z from "zod/mini";

import { Footer } from "../../../components/footer";
import { ToolHeader } from "../../../components/tool-header";
import { Window } from "../../../components/window";
import { useCopy, useLanguage } from "../../../lib/language";
import { COMPONENTS } from "../lib/components";
import type { UiComponent } from "../lib/components";
import {
  DEFAULT_COUNT,
  clampCount,
  newRound,
  verdictOf,
  wheelStep,
} from "../lib/round";
import type { Question } from "../lib/round";
import { Preview } from "./previews";

/** The page's words, in each of the site's languages. */
const COPY = {
  en: {
    again: "Play again",
    all: "All",
    change: "Change the number",
    colon: ": ",
    count: "How many questions?",
    countHint:
      "Scroll over the box with the mouse wheel, or tap − and +. Each question asks for a different component.",
    fewer: "One fewer",
    how: "How to play",
    missed: "The ones to look at again",
    more: "One more",
    next: "Next question",
    noneMissed: "Not one missed. You know your components.",
    of: (n: number, total: number) => `Question ${n} of ${total}`,
    pick: "Pick the picture that matches",
    quit: "Stop here",
    right: "Right!",
    score: "See my score",
    start: "Start",
    step1: "Choose how many questions you want, from 1 to every component.",
    step2: "Each question names a component and shows three pictures.",
    step3: "Pick the picture that matches the name.",
    step4:
      "You'll see the right one, and what it's for, before the next question.",
    title: "Do You Know Your UI Components?",
    verdicts: {
      fair: "Not bad. A few more rounds and they'll all stick.",
      good: "Nicely done. You know most of them.",
      learning: "A good start. Every round teaches a few.",
      perfect: "Perfect! Every single one.",
    },
    wrong: (name: string) => `Not quite: that one is “${name}”.`,
    yourScore: "Your score",
  },
  fr: {
    again: "Rejouer",
    all: "Tout",
    change: "Changer le nombre",
    colon: " : ",
    count: "Combien de questions ?",
    countHint:
      "Faites tourner la molette de la souris sur la case, ou touchez − et +. Chaque question porte sur un composant différent.",
    fewer: "Une de moins",
    how: "Comment jouer",
    missed: "Ceux à revoir",
    more: "Une de plus",
    next: "Question suivante",
    noneMissed: "Aucune erreur. Vous connaissez vos composants.",
    of: (n: number, total: number) => `Question ${n} sur ${total}`,
    pick: "Choisissez l’image qui correspond",
    quit: "Arrêter là",
    right: "Bonne réponse !",
    score: "Voir mon score",
    start: "Commencer",
    step1:
      "Choisissez combien de questions vous voulez, d’une à tous les composants.",
    step2: "Chaque question nomme un composant et montre trois images.",
    step3: "Choisissez l’image qui correspond au nom.",
    step4:
      "Vous verrez la bonne réponse, et à quoi elle sert, avant la question suivante.",
    title: "Connaissez-vous vos composants d’interface ?",
    verdicts: {
      fair: "Pas mal. Encore quelques parties et ils resteront tous en tête.",
      good: "Bien joué. Vous en connaissez la plupart.",
      learning: "Un bon début. Chaque partie en apprend quelques-uns.",
      perfect: "Parfait ! Tous sans exception.",
    },
    wrong: (name: string) => `Pas tout à fait : celui-ci, c’est « ${name} ».`,
    yourScore: "Votre score",
  },
};

type Copy = (typeof COPY)["en"];

const LETTERS = ["A", "B", "C", "D"];

/** Quick picks for the number of questions, beside − and +. */
const PRESETS = [5, 10, 20];

const MOST = COMPONENTS.length;

const BY_ID = new Map(COMPONENTS.map((one) => [one.id, one]));

const STORAGE_KEY = "tools:ui-components:v1";

const SAVED = z.object({ count: z.number() });

/**
 * The number of questions last picked, kept in localStorage only. A blocked
 * or full store (a private window) never breaks the page: the quiz plays on
 * from memory.
 */
const loadCount = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw === null ? undefined : SAVED.safeParse(JSON.parse(raw));

    return clampCount(saved?.success ? saved.data.count : DEFAULT_COUNT, MOST);
  } catch {
    return DEFAULT_COUNT;
  }
};

const saveCount = (count: number) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ count }));
  } catch {
    // Nothing to do: the open page keeps the count in memory.
  }
};

/** A fair 0 ≤ n < 1 from the browser's crypto, for drawing the questions. */
const cryptoRandom = (): number =>
  (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

const componentOf = (id: string): UiComponent | undefined => BY_ID.get(id);

interface CountBoxProps {
  count: number;
  t: Copy;
  onStep: (step: number) => void;
  onSet: (count: number) => void;
}

/**
 * The number of questions: rolled up or down with the mouse wheel while the
 * pointer is over the box, or tapped with − and +.
 */
const CountBox = ({ count, t, onStep, onSet }: CountBoxProps) => {
  const box = useRef<HTMLDivElement>(null);
  const rolled = useRef(0);

  const onWheel = useEffectEvent((event: WheelEvent) => {
    // The page stays put while the wheel counts.
    event.preventDefault();

    const wheel = wheelStep(rolled.current, event.deltaY, event.deltaMode);

    rolled.current = wheel.rolled;

    if (wheel.step !== 0) {
      onStep(wheel.step);
    }
  });

  useEffect(() => {
    const element = box.current;

    if (!element) {
      return;
    }

    // React's own wheel handler is passive, so it can't keep the page still.
    const listener = (event: WheelEvent) => onWheel(event);

    element.addEventListener("wheel", listener, { passive: false });

    return () => element.removeEventListener("wheel", listener);
  }, []);

  return (
    <div className="ui-count">
      <p className="uic-kicker" id="ui-count-label">
        {t.count}
      </p>
      <div className="ui-count__box" ref={box}>
        <button
          type="button"
          className="ui-count__step"
          aria-label={t.fewer}
          disabled={count <= 1}
          onClick={() => onStep(-1)}
        >
          −
        </button>
        <output
          className="ui-count__value"
          aria-labelledby="ui-count-label"
          aria-live="polite"
        >
          {count}
        </output>
        <button
          type="button"
          className="ui-count__step"
          aria-label={t.more}
          disabled={count >= MOST}
          onClick={() => onStep(1)}
        >
          +
        </button>
      </div>
      <div className="ui-count__presets">
        {[...PRESETS, MOST].map((preset) => (
          <button
            key={preset}
            type="button"
            className="ui-count__preset"
            aria-pressed={count === preset}
            onClick={() => onSet(preset)}
          >
            {preset === MOST ? `${t.all} (${MOST})` : preset}
          </button>
        ))}
      </div>
      <p className="uic-hint">{t.countHint}</p>
    </div>
  );
};

/** How an option looks once the question is answered. */
const markOf = (id: string, question: Question, picked: string | undefined) => {
  if (picked === undefined) {
    return;
  }

  if (id === question.answer) {
    return "right";
  }

  return id === picked ? "wrong" : "other";
};

interface QuestionViewProps {
  question: Question;
  index: number;
  total: number;
  picked: string | undefined;
  t: Copy;
  onPick: (id: string) => void;
  onNext: () => void;
  onQuit: () => void;
}

const QuestionView = ({
  question,
  index,
  total,
  picked,
  t,
  onPick,
  onNext,
  onQuit,
}: QuestionViewProps) => {
  const language = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  const answer = componentOf(question.answer);

  // A new question: bring the reader to it, as the button pressed is gone.
  useEffect(() => {
    if (index > 0) {
      heading.current?.focus();
    }
  }, [index]);

  if (!answer) {
    return null;
  }

  const last = index === total - 1;

  return (
    <div className="ui-quiz">
      <div className="uic-head">
        <p className="uic-kicker">{t.of(index + 1, total)}</p>
        <span className="uic-progress" aria-hidden="true">
          <span style={{ width: `${(index / total) * 100}%` }} />
        </span>
      </div>
      <h2
        ref={heading}
        tabIndex={-1}
        className="ui-quiz__question"
        id="ui-question"
      >
        {answer.question[language]}
      </h2>
      <p className="uic-hint">{t.pick}</p>
      <ul className="ui-quiz__options" aria-labelledby="ui-question">
        {question.options.map((id, i) => {
          const one = componentOf(id);
          const mark = markOf(id, question, picked);

          return one ? (
            <li key={id}>
              <button
                type="button"
                className="ui-quiz__option"
                data-mark={mark}
                aria-pressed={picked === id}
                disabled={picked !== undefined}
                onClick={() => onPick(id)}
              >
                <span className="uic-letter">{LETTERS[i]}</span>
                <Preview id={id} looks={one.looks[language]} />
                {mark ? (
                  <span className="ui-quiz__name">{one.name[language]}</span>
                ) : null}
              </button>
            </li>
          ) : null;
        })}
      </ul>
      <div className="ui-quiz__feedback" aria-live="polite">
        {picked === undefined ? null : (
          <>
            <p
              className="ui-quiz__verdict"
              data-mark={markOf(picked, question, picked)}
            >
              {picked === question.answer
                ? t.right
                : t.wrong(componentOf(picked)?.name[language] ?? "")}
            </p>
            <p className="ui-quiz__about">
              <strong>{answer.name[language]}</strong>
              {t.colon}
              {answer.about[language]}
            </p>
          </>
        )}
      </div>
      <div className="uic-actions">
        {picked === undefined ? null : (
          <button type="button" className="pill primary" onClick={onNext}>
            {last ? t.score : t.next}
          </button>
        )}
        <button type="button" className="pill" onClick={onQuit}>
          {t.quit}
        </button>
      </div>
    </div>
  );
};

interface ResultViewProps {
  round: readonly Question[];
  picks: readonly string[];
  t: Copy;
  onAgain: () => void;
  onChange: () => void;
}

const ResultView = ({
  round,
  picks,
  t,
  onAgain,
  onChange,
}: ResultViewProps) => {
  const language = useLanguage();

  const missed = round.flatMap((question, i) => {
    const one =
      picks[i] === question.answer ? undefined : componentOf(question.answer);

    return one ? [one] : [];
  });

  const right = round.length - missed.length;

  return (
    <div className="ui-quiz">
      <p className="uic-kicker">{t.yourScore}</p>
      <p className="ui-quiz__score">
        {right} / {round.length}
      </p>
      <p className="ui-quiz__about">
        {t.verdicts[verdictOf(right, round.length)]}
      </p>
      {missed.length > 0 ? (
        <>
          <h2 className="ui-quiz__subtitle">{t.missed}</h2>
          <ul className="ui-quiz__missed">
            {missed.map((one) => (
              <li key={one.id} className="ui-quiz__miss">
                <Preview id={one.id} looks={one.looks[language]} />
                <div>
                  <p className="ui-quiz__name">{one.name[language]}</p>
                  <p className="ui-quiz__about">{one.about[language]}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="uic-hint">{t.noneMissed}</p>
      )}
      <div className="uic-actions">
        <button type="button" className="pill primary" onClick={onAgain}>
          {t.again}
        </button>
        <button type="button" className="pill" onClick={onChange}>
          {t.change}
        </button>
      </div>
    </div>
  );
};

/** One round being played: its questions and the picture picked for each so far. */
interface Playing {
  round: readonly Question[];
  picks: readonly string[];
  index: number;
}

/**
 * Do You Know Your UI Components?: pick how many questions, then for each
 * one the picture that matches a component's name, and see the ones to look
 * at again. It came from Mini Games.
 */
export const UiComponents = () => {
  const t = useCopy(COPY);
  const [count, setCount] = useState(loadCount);
  const [playing, setPlaying] = useState<Playing | null>(null);

  useEffect(() => {
    saveCount(count);
  }, [count]);

  const start = () =>
    setPlaying({
      index: 0,
      picks: [],
      round: newRound(COMPONENTS, count, cryptoRandom),
    });

  const pick = (id: string) =>
    setPlaying((now) =>
      now && now.picks.length === now.index
        ? { ...now, picks: [...now.picks, id] }
        : now
    );

  const next = () =>
    setPlaying((now) => (now ? { ...now, index: now.index + 1 } : now));

  const question = playing?.round[playing.index];

  const screen = () => {
    if (!playing) {
      return (
        <>
          <CountBox
            count={count}
            t={t}
            onStep={(step) => setCount((now) => clampCount(now + step, MOST))}
            onSet={(chosen) => setCount(clampCount(chosen, MOST))}
          />
          <div className="uic-actions">
            <button type="button" className="pill primary" onClick={start}>
              {t.start}
            </button>
          </div>
        </>
      );
    }

    if (question) {
      return (
        <QuestionView
          key={playing.index}
          question={question}
          index={playing.index}
          total={playing.round.length}
          picked={playing.picks[playing.index]}
          t={t}
          onPick={pick}
          onNext={next}
          onQuit={() => setPlaying(null)}
        />
      );
    }

    return (
      <ResultView
        round={playing.round}
        picks={playing.picks}
        t={t}
        onAgain={start}
        onChange={() => setPlaying(null)}
      />
    );
  };

  return (
    <div className="page dotted">
      <ToolHeader slug="ui-components" />

      <main className="landing">
        <Window name="ui-components.exe" className="uic">
          <h1 className="uic-title">{t.title}</h1>
          {screen()}
        </Window>

        <Window name="how-to-play.txt" className="uic-how">
          <h2 className="uic-title">{t.how}</h2>
          <ol className="uic-steps">
            <li>{t.step1}</li>
            <li>{t.step2}</li>
            <li>{t.step3}</li>
            <li>{t.step4}</li>
          </ol>
        </Window>
      </main>

      <Footer />
    </div>
  );
};
