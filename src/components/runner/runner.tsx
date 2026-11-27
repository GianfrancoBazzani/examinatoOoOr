"use client";

import { ArrowLeftIcon, CaretDownIcon, FlagIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useId, useReducer, useRef } from "react";
import { EmptyState } from "@/components/empty-state";
import { AnswerOptions } from "@/components/runner/answer-options";
import { QuestionNavigator } from "@/components/runner/question-navigator";
import { TimerCapsule } from "@/components/runner/timer-capsule";
import { useAttemptSync } from "@/components/runner/use-attempt-sync";
import { useCountdown } from "@/components/runner/use-countdown";
import { LEAVE_WAIT_MS } from "@/components/runner/sync-rules";
import { Banner } from "@/components/ui/banner";
import { Button, buttonClass } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { examPath } from "@/lib/attempt-api";

// The runner (spec 14.3, 14.5 to 14.10): the focus mode shell of STYLE 6.5
// and 13.3. All questions are in memory: a change of question makes no
// request. The page renders the Markdown on the server and gives the elements
// as props (spec 7.9). The address and localStorage are read only in an effect
// or in an event handler.

export type RunnerQuestion = {
  id: string;
  type: "single_choice" | "multiple_choice";
  instruction: string;
  /** The eyebrow shows it: "Question 7 · 2 points" ("1 point" for one). */
  points: number;
  prompt: React.ReactNode;
  /** The source has more than 140 characters (STYLE 13.4). */
  longPrompt: boolean;
  options: { id: string; letter: string; content: React.ReactNode }[];
};

type OpenSheet = "none" | "navigator" | "submit" | "leave";

type Ui = {
  current: number;
  /** +1 at each change of question by the student: the focus goes to the question card. */
  focusToken: number;
  sheet: OpenSheet;
  submitBusy: boolean;
  submitFailed: boolean;
  resultsBusy: boolean;
  resultsFailed: boolean;
  /** An answer was not saved when the dialog of the close button opened. */
  leaveUnsaved: boolean;
  /** "Leave" waits for the requests that run. */
  leaveBusy: boolean;
  /** After the wait, an answer is still not saved. */
  leaveFailed: boolean;
};

type UiAction =
  | { type: "restore" | "go"; index: number }
  | { type: "open"; sheet: Exclude<OpenSheet, "none">; unsaved: boolean }
  | {
      type:
        | "close"
        | "submitStart"
        | "submitFailed"
        | "resultsStart"
        | "resultsFailed"
        | "leaveStart"
        | "leaveFailed"
        | "leaveCancel";
    };

const INITIAL_UI: Ui = {
  current: 0,
  focusToken: 0,
  sheet: "none",
  submitBusy: false,
  submitFailed: false,
  resultsBusy: false,
  resultsFailed: false,
  leaveUnsaved: false,
  leaveBusy: false,
  leaveFailed: false,
};

function uiReducer(ui: Ui, action: UiAction): Ui {
  switch (action.type) {
    case "restore":
      return { ...ui, current: action.index };
    case "go":
      return { ...ui, current: action.index, sheet: "none", focusToken: ui.focusToken + 1 };
    case "open":
      return { ...ui, sheet: action.sheet, submitFailed: false, leaveUnsaved: action.unsaved, leaveFailed: false };
    case "close":
      // The dialogs of the submit and of "Leave" stay open while their requests run.
      return ui.submitBusy || ui.leaveBusy ? ui : { ...ui, sheet: "none" };
    case "leaveStart":
      return { ...ui, leaveBusy: true, leaveFailed: false };
    case "leaveFailed":
      return { ...ui, leaveBusy: false, leaveFailed: true };
    case "leaveCancel":
      return { ...ui, leaveBusy: false, sheet: "none" };
    case "submitStart":
      return { ...ui, submitBusy: true, submitFailed: false };
    case "submitFailed":
      return { ...ui, submitBusy: false, submitFailed: true };
    case "resultsStart":
      return { ...ui, resultsBusy: true, resultsFailed: false };
    case "resultsFailed":
      return { ...ui, resultsBusy: false, resultsFailed: true };
  }
}

function countText(count: number, one: string, many: string): string {
  return count === 1 ? `1 question ${one}` : `${count} questions ${many}`;
}

/** The content column and, in the wide mode, the column of the navigator card (STYLE 13.3). */
const COLUMNS =
  "mx-auto w-full max-w-180 px-4 md:px-6 lg:grid lg:max-w-[67rem] lg:grid-cols-[minmax(0,45rem)_20rem] lg:gap-6 lg:px-8";

function SignedOutBanner(): React.JSX.Element {
  return (
    <Banner
      tone="danger"
      title="You are signed out"
      action={
        // A new tab: this tab keeps the answers that are not saved (spec 14.6).
        <a href="/sign-in" target="_blank" rel="noopener" className={buttonClass("gray", "sm")}>
          Sign in
        </a>
      }
    >
      Sign in again in a new tab. Your answers stay here.
    </Banner>
  );
}

export function Runner({
  attemptId,
  slug,
  title,
  language,
  questions,
  initialAnswers,
  initialFlags,
  deadlineAt,
  timeLimitSeconds,
  timeEnded,
}: {
  attemptId: string;
  slug: string;
  title: string;
  language: string;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, string[]>;
  initialFlags: string[];
  deadlineAt: string | null;
  timeLimitSeconds: number | null;
  /** "Time ended" at the render of the page: the dialog starts in its last state, also with no network. */
  timeEnded: boolean;
}): React.JSX.Element {
  const questionIds = questions.map((question) => question.id);
  const { state, store } = useAttemptSync({
    attemptId,
    questionIds,
    initialAnswers,
    initialFlags,
    deadlineAt,
    timeEnded,
  });
  const secondsLeft = useCountdown(deadlineAt, state.offsetMs);
  const [ui, dispatch] = useReducer(uiReducer, INITIAL_UI);
  const card = useRef<HTMLElement>(null);
  const headingId = useId();

  // The number of the current question is in the address (spec 14.3).
  useEffect(() => {
    const number = Number(new URLSearchParams(window.location.search).get("q"));
    if (Number.isInteger(number) && number >= 1 && number <= questions.length) {
      dispatch({ type: "restore", index: number - 1 });
    }
  }, [questions.length]);

  // After a change of question. It runs after the effect of a sheet that closes, which returns the focus to its opener.
  useEffect(() => {
    if (ui.focusToken > 0) card.current?.focus();
  }, [ui.focusToken]);

  // The timer got to zero (spec 14.7).
  useEffect(() => {
    if (secondsLeft === 0) store.timeUp();
  }, [secondsLeft, store]);

  if (state.status === "not_found") {
    return (
      <main className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4 pt-safe pb-safe md:px-6">
        <EmptyState
          icon={<MagnifyingGlassIcon size={28} />}
          title="This exam is not available"
          text="The app cannot save answers for this exam."
        >
          <Link href="/exams" className={buttonClass("primary", "md")}>
            Go to exams
          </Link>
        </EmptyState>
      </main>
    );
  }

  const total = questions.length;
  const question = questions[ui.current];
  const number = ui.current + 1;
  const last = ui.current === total - 1;
  const locked = state.phase !== "open";
  const selected = state.answers[question.id] ?? [];
  const flagged = state.flagged[question.id] === true;
  const answeredCount = questionIds.filter((id) => (state.answers[id]?.length ?? 0) > 0).length;
  const flaggedCount = questionIds.filter((id) => state.flagged[id]).length;
  const notAnswered = total - answeredCount;

  function go(index: number) {
    if (index < 0 || index >= total) return;
    if (index !== ui.current) {
      store.leaveQuestion(question.id);
      const url = new URL(window.location.href);
      url.searchParams.set("q", String(index + 1));
      window.history.replaceState(null, "", url);
    }
    dispatch({ type: "go", index });
  }

  const openSheet = (sheet: Exclude<OpenSheet, "none">) =>
    dispatch({ type: "open", sheet, unsaved: state.unsavedCount > 0 || state.status !== "ok" });
  const closeSheet = () => dispatch({ type: "close" });

  async function submit() {
    dispatch({ type: "submitStart" });
    // On success the results page opens, and the button stays busy.
    if ((await store.submit()) === "failed") dispatch({ type: "submitFailed" });
  }

  // "Leave" (spec 14.10): flush, wait for the requests that run, and leave only if all answers are saved.
  async function leave() {
    dispatch({ type: "leaveStart" });
    const saved = await store.settle(LEAVE_WAIT_MS);
    const { phase, status } = store.getSnapshot();
    // The time got to zero during the wait: the "Time is up" dialog and its submit take over.
    // `finished`: the store opens the results; `not_found`: the page says that the exam is not
    // available. In each case the runner does not open the exam page.
    // `signed_out` with all answers saved: the exam page opens, and it sends the student to the sign-in.
    if (phase !== "open" || status === "finished" || status === "not_found") dispatch({ type: "leaveCancel" });
    else if (saved && (status === "ok" || status === "signed_out")) store.navigate(examPath(slug));
    else dispatch({ type: "leaveFailed" });
  }

  async function showResults() {
    if (state.phase === "submitted" && state.resultsUrl) {
      store.navigate(state.resultsUrl);
      return;
    }
    dispatch({ type: "resultsStart" });
    if (!(await store.showResults())) dispatch({ type: "resultsFailed" });
  }

  const navigator = (
    <QuestionNavigator
      questionIds={questionIds}
      answers={state.answers}
      flagged={state.flagged}
      current={ui.current}
      locked={locked}
      onSelect={go}
      onSubmit={() => openSheet("submit")}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas [--ring-glow:none]">
      <div className="sticky top-0 z-20 bg-canvas pt-safe">
        <div className={`${COLUMNS} py-3`}>
          <div className="min-w-0">
            <header className="grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3">
              <button
                type="button"
                aria-label="Close the exam"
                onClick={() => openSheet("leave")}
                className="glass pressable grid size-11 place-items-center justify-self-start rounded-full"
              >
                <XIcon aria-hidden weight="bold" size={20} />
              </button>
              {/* Compact and medium: the title opens the navigator. Wide: plain text, the card is visible. */}
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Question ${number} of ${total}. Show all questions`}
                onClick={() => openSheet("navigator")}
                className="pressable hoverable min-h-11 min-w-0 rounded-full px-3 text-center lg:hidden"
              >
                <span lang={language} className="block truncate text-headline">
                  {title}
                </span>
                <span className="flex items-center justify-center gap-1 text-footnote text-ink-muted">
                  {number} of {total}
                  <CaretDownIcon aria-hidden weight="bold" size={12} />
                </span>
              </button>
              <div className="hidden min-w-0 px-3 text-center lg:block">
                <p lang={language} className="truncate text-headline">
                  {title}
                </p>
                <p className="text-footnote text-ink-muted">
                  {number} of {total}
                </p>
              </div>
              <div className="justify-self-end">
                {timeLimitSeconds !== null ? (
                  <TimerCapsule secondsLeft={secondsLeft} timeLimitSeconds={timeLimitSeconds} />
                ) : null}
              </div>
            </header>
            <div
              role="progressbar"
              aria-label="Answered questions"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={answeredCount}
              className="mt-3 h-1 overflow-hidden rounded-full bg-fill"
            >
              <div className="h-full rounded-full bg-progress" style={{ width: `${(answeredCount / total) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <main className={`${COLUMNS} flex-1 pt-2`}>
        <div className="min-w-0">
          {state.status === "signed_out" ? (
            <div className="mb-4">
              <SignedOutBanner />
            </div>
          ) : state.saveFailed ? (
            <div className="mb-4">
              <Banner tone="danger" title="Your last answer is not saved">
                Check your connection. The app tries again.
              </Banner>
            </div>
          ) : null}
          <article
            ref={card}
            tabIndex={-1}
            aria-labelledby={headingId}
            className="rounded-card bg-surface p-5 lg:p-8"
          >
            <p className="text-caption font-semibold uppercase tracking-wide text-ink/60">
              Question {number} · {question.points === 1 ? "1 point" : `${question.points} points`}
            </p>
            {/* The prompt is Markdown with block elements, thus not an <h1> (STYLE 13.4). */}
            <div
              role="heading"
              aria-level={1}
              id={headingId}
              className={`mt-2 ${question.longPrompt ? "max-w-[65ch] text-body" : "text-title-3"}`}
            >
              {question.prompt}
            </div>
            <p className="mt-4 text-footnote text-ink-muted">{question.instruction}</p>
            <AnswerOptions
              key={question.id}
              questionId={question.id}
              type={question.type}
              labelledBy={headingId}
              options={question.options}
              selected={selected}
              locked={locked}
              onChange={(optionIds) => store.setAnswer(question.id, optionIds)}
            />
          </article>
        </div>
        <aside aria-labelledby="navigator-title" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-card bg-surface p-4 lg:p-5">
            <h2 id="navigator-title" className="text-headline">
              Questions
            </h2>
            <div className="mt-3">{navigator}</div>
          </div>
        </aside>
      </main>

      <div className="pointer-events-none sticky bottom-0 z-20 pb-safe">
        <div className={COLUMNS}>
          <div className="mx-auto w-full max-w-120 px-1 pb-6 pt-4 lg:max-w-none lg:px-0">
            <div className="glass pointer-events-auto flex items-center gap-2 rounded-full p-1.5">
              <button
                type="button"
                aria-label="Previous question"
                disabled={ui.current === 0}
                onClick={() => go(ui.current - 1)}
                className="pressable grid size-12 flex-none place-items-center rounded-full bg-fill disabled:pointer-events-none disabled:opacity-40"
              >
                <ArrowLeftIcon aria-hidden weight="bold" size={20} />
              </button>
              <button
                type="button"
                aria-label="Flag this question"
                aria-pressed={flagged}
                disabled={locked}
                onClick={() => store.setFlag(question.id, !flagged)}
                className={`pressable grid size-12 flex-none place-items-center rounded-full disabled:pointer-events-none ${
                  // The transparent border shows in a contrast theme of Windows (STYLE 14).
                  flagged ? "border border-transparent bg-warning-solid text-on-warning" : "bg-fill"
                }`}
              >
                <FlagIcon aria-hidden weight={flagged ? "fill" : "regular"} size={20} />
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={last ? () => openSheet("submit") : () => go(ui.current + 1)}
                className="pressable h-12 min-w-0 flex-1 truncate rounded-full bg-accent-solid px-4 text-headline text-on-accent hover:brightness-90 disabled:pointer-events-none"
              >
                {last ? "Submit exam" : "Next question"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Sheet open={ui.sheet === "navigator" && !locked} onClose={closeSheet} title="Questions">
        {navigator}
      </Sheet>

      <Sheet open={ui.sheet === "submit" && !locked} onClose={closeSheet} title="Submit the exam?">
        {ui.submitFailed ? (
          <div className="mb-4">
            {state.status === "signed_out" ? (
              <SignedOutBanner />
            ) : (
              <Banner tone="danger" title="The exam is not submitted">
                Check your connection and try again.
              </Banner>
            )}
          </div>
        ) : null}
        <div className="grid gap-2 text-body">
          {notAnswered === 0 && flaggedCount === 0 ? <p>All questions have an answer.</p> : null}
          {notAnswered > 0 ? <p>{countText(notAnswered, "has no answer.", "have no answer.")}</p> : null}
          {flaggedCount > 0 ? <p>{countText(flaggedCount, "is flagged.", "are flagged.")}</p> : null}
        </div>
        {/* STYLE 11.12: the main action at the top on phone and at the right on desktop. */}
        <div className="mt-6 flex flex-col gap-3 md:flex-row-reverse">
          <Button size="lg" busy={ui.submitBusy} onClick={submit} className="w-full md:w-auto">
            Submit exam
          </Button>
          <Button variant="gray" size="lg" disabled={ui.submitBusy} onClick={closeSheet} className="w-full md:w-auto">
            Go back
          </Button>
        </div>
      </Sheet>

      <Sheet open={ui.sheet === "leave" && !locked} onClose={closeSheet} title="Leave the exam?">
        <p className="text-body">
          {ui.leaveFailed
            ? "Some answers are not saved. Check your connection, or sign in again."
            : [
                ui.leaveUnsaved ? "The app saves your answers before you leave." : "Your answers are saved.",
                timeLimitSeconds === null ? null : "The timer does not stop.",
              ]
                .filter(Boolean)
                .join(" ")}
        </p>
        <div className="mt-6 flex flex-col gap-3 md:flex-row-reverse">
          {ui.leaveFailed ? (
            <Button
              variant="destructive"
              size="lg"
              onClick={() => store.navigate(examPath(slug))}
              className="w-full md:w-auto"
            >
              Leave anyway
            </Button>
          ) : (
            <Button size="lg" busy={ui.leaveBusy} onClick={leave} className="w-full md:w-auto">
              Leave
            </Button>
          )}
          <Button variant="gray" size="lg" disabled={ui.leaveBusy} onClick={closeSheet} className="w-full md:w-auto">
            Stay
          </Button>
        </div>
      </Sheet>

      <Sheet open={locked} onClose={() => {}} dismissible={false} title="Time is up">
        {state.phase === "submitted" ? <p className="text-body">Your answers are submitted.</p> : null}
        {state.phase === "time_ended" ? <p className="text-body">The app uses the answers that it saved.</p> : null}
        {ui.resultsFailed ? (
          <div className="mt-4">
            {state.status === "signed_out" ? (
              <SignedOutBanner />
            ) : (
              <Banner tone="danger" title="The results did not load. Try again." />
            )}
          </div>
        ) : null}
        <div className="mt-6 flex flex-col md:flex-row-reverse">
          <Button
            size="lg"
            busy={state.phase === "time_up" || ui.resultsBusy}
            onClick={showResults}
            className="w-full md:w-auto"
          >
            Show results
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
