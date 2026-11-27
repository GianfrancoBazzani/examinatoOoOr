"use client";

import { useId, useSyncExternalStore } from "react";
import { applyChoice, readStoredChoice, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const listeners = new Set<() => void>();

// The choice of this page when localStorage does not keep it, for example in private mode.
let unsavedChoice: ThemeChoice | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ThemeChoice {
  return unsavedChoice ?? readStoredChoice();
}

function getServerSnapshot(): ThemeChoice {
  return "system";
}

function select(choice: ThemeChoice) {
  applyChoice(choice);
  unsavedChoice = readStoredChoice() === choice ? null : choice;
  for (const listener of listeners) listener();
}

// Section 11.11 of STYLE.md. A group of radio buttons, thus the arrow keys work.
// `labelledBy`: the id of a visible heading that names the group. Without it,
// the group has the name "Appearance".
export function ThemeSwitch({ labelledBy }: { labelledBy?: string } = {}): React.JSX.Element {
  const choice = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : "Appearance"}
      className="grid grid-cols-3 rounded-full bg-fill p-1 text-subhead font-semibold"
    >
      {OPTIONS.map(({ value, label }) => (
        <label
          key={value}
          className="focus-ring-within grid h-9 place-items-center rounded-full has-[:checked]:bg-ink has-[:checked]:text-canvas"
        >
          <input
            type="radio"
            name={name}
            value={value}
            checked={choice === value}
            onChange={() => select(value)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  );
}
