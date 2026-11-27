import { useId } from "react";

// STYLE 11.10. No "use client": a Client Component renders it with its `onChange`. The full row is the <label>, thus the full row is the touch
// target and the text is the name of the switch. The help text is below the
// row, not in the <label>, and `aria-describedby` connects it (STYLE 11.9).
// A disabled switch (for example while the change is saved) has
// `aria-disabled`, not `disabled`: the input keeps the keyboard focus, and a
// press changes nothing.
export function Switch({
  label,
  help,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}): React.JSX.Element {
  const helpId = useId();
  return (
    <div>
      <label className="group flex min-h-13 items-center justify-between gap-4">
        <span className="min-w-0">{label}</span>
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          aria-disabled={disabled ? true : undefined}
          aria-describedby={help ? helpId : undefined}
          // React puts a controlled input back to `checked` after the event,
          // thus a press on a disabled switch changes nothing.
          onChange={(event) => {
            if (!disabled) onChange(event.target.checked);
          }}
        />
        <span
          aria-hidden
          className="flex h-8 w-13 flex-none items-center rounded-full bg-fill-strong p-0.5 inset-ring-1 inset-ring-border transition-colors duration-150 group-has-[:checked]:bg-accent-solid group-has-[:checked]:inset-ring-transparent group-has-[[aria-disabled=true]]:opacity-40 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
        >
          <span className="size-7 rounded-full bg-white shadow-float transition-[translate] duration-200 ease-spring group-has-[:checked]:translate-x-5"></span>
        </span>
      </label>
      {help ? (
        <p id={helpId} className="text-footnote text-ink-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}
