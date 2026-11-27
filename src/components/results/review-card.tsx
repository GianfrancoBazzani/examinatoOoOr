import type { Icon } from "@phosphor-icons/react";
import { CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import { Markdown } from "@/components/markdown";
import { CopyButton } from "@/components/results/copy-button";
import { Chip } from "@/components/ui/chip";
import type { ReviewData } from "@/lib/data/results";
import { optionLetter } from "@/lib/exam/letters";
import { isLongPrompt } from "@/lib/exam/long-prompt";
import type { QuestionResult } from "@/lib/exam/score";
import { QUESTION_TYPES, type Option } from "@/lib/exam/types";

// STYLE 13.9: the result chip, with the words and the icons of the results page.
const RESULT_CHIP: Record<QuestionResult, React.JSX.Element> = {
  correct: (
    <Chip tone="success" icon={<CheckCircleIcon aria-hidden weight="fill" size={16} />}>
      Correct
    </Chip>
  ),
  incorrect: (
    <Chip tone="danger" icon={<XCircleIcon aria-hidden weight="fill" size={16} />}>
      Incorrect
    </Chip>
  ),
  not_answered: <Chip tone="neutral">Not answered</Chip>,
};

type ReviewState = "selected_correct" | "selected_incorrect" | "missed_correct" | "other";

// The review states of STYLE 13.5 (its table with four rows). "other" has the default badge and
// nothing at the end.
const STATES: Record<
  ReviewState,
  { option: string; badge: string; end: { Icon: Icon; weight: "fill" | "regular"; alt: string; word: string; color: string } | null }
> = {
  selected_correct: {
    option: "bg-success-soft inset-ring-2 inset-ring-success",
    badge: "bg-success-solid text-on-success",
    end: { Icon: CheckCircleIcon, weight: "fill", alt: "Correct", word: "Your answer", color: "text-success" },
  },
  selected_incorrect: {
    option: "bg-danger-soft inset-ring-2 inset-ring-danger",
    badge: "bg-danger-solid text-on-danger",
    end: { Icon: XCircleIcon, weight: "fill", alt: "Incorrect", word: "Your answer", color: "text-danger" },
  },
  missed_correct: {
    option: "bg-surface-inset inset-ring-2 inset-ring-success",
    badge: "border-[1.5px] border-ink-muted text-ink-muted",
    end: { Icon: CheckCircleIcon, weight: "regular", alt: "Correct", word: "Correct answer", color: "text-success" },
  },
  other: {
    option: "bg-surface-inset",
    badge: "border-[1.5px] border-ink-muted text-ink-muted",
    end: null,
  },
};

function stateOf(option: Option, selected: string[]): ReviewState {
  if (selected.includes(option.id)) return option.correct ? "selected_correct" : "selected_incorrect";
  return option.correct ? "missed_correct" : "other";
}

/**
 * The question card of the review (spec 15.3, STYLE 13.4 and 13.9). It shows the answer key: the
 * page renders it only for a finished attempt of the signed-in student. The options are not
 * inputs; each option shows its result with words and an icon at the end. `copyText` is the
 * Markdown text of spec 16.1 for the copy button.
 */
export function ReviewCard({ data, copyText }: { data: ReviewData; copyText: string }): React.JSX.Element {
  const { question, language, selected } = data;
  // Unique for each review page: Next.js can keep a page that the student left in the document, hidden.
  const idBase = `review-${data.attemptId}-${data.number}`;
  const headingId = `${idBase}-question`;
  const single = question.type === "single_choice";
  // An explanation of only spaces has no block, as in the copied text (questionMarkdown).
  const explanation = question.explanation?.trim() ? question.explanation : undefined;

  return (
    <article aria-labelledby={headingId} className="rounded-card bg-surface p-5 lg:p-8">
      {/* Spec 7.10: the result chip is in the line of the eyebrow, immediately before the copy button. */}
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-caption font-semibold uppercase tracking-wide text-ink/60">
          {/* No break inside "7 of 30" when the line is narrow. */}
          Question {`${data.number}\u00a0of\u00a0${data.questionCount}`}
        </p>
        {RESULT_CHIP[data.result]}
        <div className="-my-2 -mr-2.5 flex-none">
          <CopyButton text={copyText} />
        </div>
      </div>
      {/* The prompt is Markdown with block elements, thus not an <h2> (STYLE 13.4). */}
      <div
        role="heading"
        aria-level={2}
        id={headingId}
        className={`mt-2 ${isLongPrompt(question.prompt) ? "max-w-[65ch] text-body" : "text-title-3"}`}
      >
        <Markdown source={question.prompt} lang={language} />
      </div>
      <p className="mt-4 text-footnote text-ink-muted">{QUESTION_TYPES[question.type].instruction}</p>
      <ul role="list" className="mt-2 grid grid-cols-1 gap-2.5">
        {question.options.map((option, index) => {
          const state = STATES[stateOf(option, selected)];
          return (
            <li
              key={option.id}
              className={`flex min-h-14 items-center gap-3 rounded-block px-4 py-3.5 ${state.option}`}
            >
              <span
                className={`grid size-7 flex-none place-items-center text-footnote font-semibold ${single ? "rounded-full" : "rounded-badge"} ${state.badge}`}
              >
                {optionLetter(index)}
              </span>
              {/* On a narrow screen the words at the end go below the text, at the end of the option. */}
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                <div className="min-w-0 flex-[1_1_10rem] break-words">
                  <Markdown source={option.text} lang={language} />
                </div>
                {state.end ? (
                  <span
                    className={`ml-auto flex flex-none items-center gap-1 text-footnote font-semibold ${state.end.color}`}
                  >
                    <state.end.Icon aria-hidden weight={state.end.weight} size={20} />
                    <span className="sr-only">{state.end.alt}</span>
                    {state.end.word}
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {explanation ? (
        <section aria-labelledby={`${idBase}-explanation`} className="mt-6 rounded-block bg-surface-inset p-4">
          <h3 id={`${idBase}-explanation`} className="text-footnote font-semibold text-ink-muted">
            Explanation
          </h3>
          <Markdown source={explanation} lang={language} className="mt-1 text-body" />
        </section>
      ) : null}
    </article>
  );
}
