"use client";

import { Button } from "@/components/ui/button";

// The question navigator of STYLE 13.6: a grid of round cells, the summary
// line, and the "Submit exam" button. The runner shows it in a sheet (compact
// and medium) or in a card at the right (wide). A question counts as answered
// only with one or more selected options.

export function QuestionNavigator({
  questionIds,
  answers,
  flagged,
  current,
  locked,
  onSelect,
  onSubmit,
}: {
  questionIds: string[];
  answers: Record<string, string[]>;
  flagged: Record<string, boolean>;
  current: number;
  locked: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
}): React.JSX.Element {
  const answeredCount = questionIds.filter((id) => (answers[id]?.length ?? 0) > 0).length;
  const flaggedCount = questionIds.filter((id) => flagged[id]).length;
  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2.5 p-1 text-subhead font-semibold">
        {questionIds.map((id, index) => {
          const answered = (answers[id]?.length ?? 0) > 0;
          const isFlagged = flagged[id] === true;
          const isCurrent = index === current;
          const label = `Question ${index + 1}, ${answered ? "answered" : "not answered"}${isFlagged ? ", flagged" : ""}`;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onSelect(index)}
              className={[
                "pressable relative grid aspect-square place-items-center rounded-full",
                // The transparent border shows in a contrast theme of Windows (STYLE 14).
                answered ? "border border-transparent bg-accent-solid text-on-accent" : "inset-ring-2 inset-ring-border",
                isCurrent ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : "",
              ].join(" ")}
            >
              {index + 1}
              {isFlagged ? (
                <span
                  aria-hidden
                  className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface bg-warning"
                ></span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-footnote text-ink-muted">
        {answeredCount} of {questionIds.length} answered · {flaggedCount} flagged
      </p>
      <Button size="lg" disabled={locked} onClick={onSubmit} className="mt-4 w-full">
        Submit exam
      </Button>
    </div>
  );
}
