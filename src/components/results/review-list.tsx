import type { Icon } from "@phosphor-icons/react";
import { CaretRightIcon, CheckIcon, FlagIcon, MinusIcon, XIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { InlineFormula } from "@/components/markdown";
import { reviewPath } from "@/lib/attempt-api";
import type { ResultsData } from "@/lib/data/results";
import type { QuestionResult } from "@/lib/exam/score";

// STYLE 13.8: the status badge at the start of a row and the status as a word at the end.
// The badge has no text alternative: the word says the same.
const RESULT: Record<QuestionResult, { badge: string; Icon: Icon; word: string; wordClass: string }> = {
  correct: { badge: "bg-success-solid text-on-success", Icon: CheckIcon, word: "Correct", wordClass: "text-success" },
  incorrect: { badge: "bg-danger-solid text-on-danger", Icon: XIcon, word: "Incorrect", wordClass: "text-danger" },
  not_answered: { badge: "bg-fill text-ink", Icon: MinusIcon, word: "Not answered", wordClass: "text-ink-muted" },
};

/**
 * The review list of the results page (spec 15.2 and STYLE 13.8): a grouped list (STYLE 11.4)
 * with one row for each question, in the order of the document. A row opens the review of
 * its question. It shows only the result of each question, no part of the answer key.
 */
export function ReviewList({
  slug,
  attemptId,
  language,
  rows,
}: {
  slug: string;
  attemptId: string;
  language: string;
  rows: ResultsData["rows"];
}): React.JSX.Element {
  return (
    <ul role="list" className="overflow-hidden rounded-card bg-surface">
      {rows.map((row) => {
        const result = RESULT[row.result];
        return (
          <li key={row.number} className="group">
            <Link
              href={reviewPath(slug, attemptId, row.number)}
              className="pressable hoverable flex min-h-16 items-center gap-3 px-4 -outline-offset-2"
            >
              <span aria-hidden className={`grid size-7 flex-none place-items-center rounded-full ${result.badge}`}>
                <result.Icon weight="bold" size={16} />
              </span>
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-separator py-3 group-last:border-b-0">
                {/* "Question N" is never cut: it sets the smallest width of this part (no min-w-0
                    here). The excerpt adds no width (contain-inline-size) and is cut. */}
                <span className="block flex-1">
                  <span className="flex items-center gap-1">
                    <span className="flex-none whitespace-nowrap text-headline">
                      Question {row.number}
                      {row.flagged ? <span className="sr-only">, flagged</span> : null}
                    </span>
                    {row.flagged ? (
                      <FlagIcon aria-hidden weight="fill" size={16} className="flex-none text-warning" />
                    ) : null}
                  </span>
                  {/* STYLE 13.8: truncate cuts at the edge of the padding. The padding keeps a formula
                      that goes above or below the line (a fraction) complete, and the negative margin
                      keeps the height of the row. */}
                  <span
                    lang={language}
                    className="-my-1 block truncate py-1 text-footnote text-ink-muted contain-inline-size"
                  >
                    {row.excerpt.map((part, index) =>
                      part.kind === "math" ? <InlineFormula key={index} tex={part.value} /> : part.value,
                    )}
                  </span>
                </span>
                {/* With no space next to the title (a narrow screen, large text), the word and the
                    caret go below it, at the end of the row. The word wraps, never the title. */}
                <span className="ml-auto flex min-w-0 items-center gap-1">
                  <span className={`min-w-0 break-words text-end text-footnote font-semibold ${result.wordClass}`}>
                    {result.word}
                  </span>
                  <CaretRightIcon aria-hidden weight="bold" size={13} className="flex-none text-ink-faint" />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
