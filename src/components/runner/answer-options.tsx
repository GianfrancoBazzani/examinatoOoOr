"use client";

import { toggleOption } from "@/components/runner/sync-rules";

// The answer options of STYLE 13.5: a <label> with a real radio button or
// checkbox, hidden with sr-only. The state comes from the input. The Markdown
// of an option is in the label (ruling of the controller): a press on a link
// in it does not change the answer, because the label ignores a press on
// interactive content (HTML, the activation behavior of <label>).

const OPTION =
  "focus-ring-within flex min-h-14 items-center gap-3 rounded-block bg-surface-inset px-4 py-3.5 has-[:checked]:bg-accent-soft has-[:checked]:inset-ring-2 has-[:checked]:inset-ring-accent";

const BADGE =
  "grid size-7 flex-none place-items-center border-[1.5px] border-ink-muted text-footnote font-semibold text-ink-muted peer-checked:border-transparent peer-checked:bg-accent-solid peer-checked:text-on-accent";

export function AnswerOptions({
  questionId,
  type,
  labelledBy,
  options,
  selected,
  locked,
  onChange,
}: {
  questionId: string;
  type: "single_choice" | "multiple_choice";
  labelledBy: string;
  options: { id: string; letter: string; content: React.ReactNode }[];
  selected: string[];
  locked: boolean;
  onChange: (optionIds: string[]) => void;
}): React.JSX.Element {
  const single = type === "single_choice";
  return (
    <div role={single ? "radiogroup" : "group"} aria-labelledby={labelledBy} className="mt-2 grid grid-cols-1 gap-2.5">
      {options.map((option) => {
        const checked = selected.includes(option.id);
        return (
          <label key={option.id} className={`${OPTION} ${locked ? "" : "pressable hoverable"}`}>
            <input
              type={single ? "radio" : "checkbox"}
              name={`question-${questionId}`}
              value={option.id}
              checked={checked}
              disabled={locked}
              // A radio button fires `change` only when it becomes selected.
              onChange={() => onChange(toggleOption(type, selected, option.id))}
              // A press on the selected radio button removes the answer.
              onClick={single && checked ? () => onChange([]) : undefined}
              // The same with the keyboard: the browser fires no click for Space on a selected radio button.
              onKeyDown={
                single && checked
                  ? (event) => {
                      if (event.key !== " ") return;
                      event.preventDefault();
                      onChange([]);
                    }
                  : undefined
              }
              className="peer sr-only"
            />
            <span className={`${BADGE} ${single ? "rounded-full" : "rounded-badge"}`}>
              {option.letter}
            </span>
            <div className="min-w-0 flex-1 break-words">{option.content}</div>
          </label>
        );
      })}
    </div>
  );
}
