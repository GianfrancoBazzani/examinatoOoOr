"use client";

import { TimerIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Rings } from "@/components/rings";
import { formatDuration } from "@/lib/format";

// The timer capsule of STYLE 13.7 (spec 14.7). The choice to hide the time
// stays in the browser: localStorage, key `runner-hide-time`. The storage is
// read when the capsule subscribes (an effect), never while it renders.

const HIDE_KEY = "runner-hide-time";

const hideTime = {
  value: false,
  listeners: new Set<() => void>(),
  read(): void {
    try {
      hideTime.value = window.localStorage.getItem(HIDE_KEY) === "1";
    } catch {
      // No storage: the time shows.
    }
  },
  subscribe(listener: () => void): () => void {
    hideTime.listeners.add(listener);
    if (hideTime.listeners.size === 1) {
      hideTime.read();
      window.addEventListener("storage", hideTime.onStorage);
    }
    listener();
    return () => {
      hideTime.listeners.delete(listener);
      if (hideTime.listeners.size === 0) window.removeEventListener("storage", hideTime.onStorage);
    };
  },
  onStorage(event: StorageEvent): void {
    if (event.key !== HIDE_KEY) return;
    hideTime.read();
    hideTime.listeners.forEach((listener) => listener());
  },
  set(hidden: boolean): void {
    hideTime.value = hidden;
    try {
      window.localStorage.setItem(HIDE_KEY, hidden ? "1" : "0");
    } catch {
      // The choice stays only for this page.
    }
    hideTime.listeners.forEach((listener) => listener());
  },
  get: (): boolean => hideTime.value,
  server: (): boolean => false,
};

export type TimerLevel = "normal" | "warning" | "critical";

/** STYLE 13.7: warning at 10% of the time limit or less, critical at 60 seconds or less. Critical wins. */
export function timerLevel(secondsLeft: number, timeLimitSeconds: number): TimerLevel {
  if (secondsLeft <= 60) return "critical";
  if (secondsLeft <= timeLimitSeconds * 0.1) return "warning";
  return "normal";
}

function minutesText(minutes: number): string {
  return minutes === 1 ? "1 minute left" : `${minutes} minutes left`;
}

const LOOK: Record<TimerLevel, string> = {
  normal: "glass text-ink",
  warning: "bg-warning-solid text-on-warning shadow-float",
  critical: "bg-danger-solid text-on-danger shadow-float",
};

export function TimerCapsule({
  secondsLeft,
  timeLimitSeconds,
}: {
  secondsLeft: number | null;
  timeLimitSeconds: number;
}): React.JSX.Element {
  const hidden = useSyncExternalStore(hideTime.subscribe, hideTime.get, hideTime.server);
  const level = secondsLeft === null ? null : timerLevel(secondsLeft, timeLimitSeconds);
  const status = useRef<HTMLParagraphElement>(null);
  const timeId = useId();
  const previous = useRef<{ level: TimerLevel | null; zero: boolean }>({ level: null, zero: false });

  // One message for a screen reader when a state starts (STYLE 13.7), and the
  // time shows again when the warning starts. The text of the status element
  // is written directly: it is not React content.
  useEffect(() => {
    if (secondsLeft === null || level === null) return;
    const before = previous.current;
    const zero = secondsLeft === 0;
    let message: string | null = null;
    if (zero && !before.zero) message = "Time is up";
    else if (level === "critical" && before.level !== "critical") message = minutesText(1);
    else if (level === "warning" && before.level !== "warning" && before.level !== "critical") {
      message = minutesText(Math.ceil(secondsLeft / 60));
    }
    if (level !== "normal" && (before.level === null || before.level === "normal")) hideTime.set(false);
    previous.current = { level, zero };
    if (message && status.current) status.current.textContent = message;
  }, [level, secondsLeft]);

  const fraction = secondsLeft === null ? 0 : Math.min(1, secondsLeft / timeLimitSeconds);
  return (
    <>
      {secondsLeft !== null && level !== null ? (
        <button
          type="button"
          aria-label="Show the time"
          aria-pressed={!hidden}
          // The label replaces the content of the button: the description reads the time that is left.
          aria-describedby={timeId}
          onClick={() => hideTime.set(!hidden)}
          className={`pressable flex h-11 items-center gap-2 rounded-full pl-2.5 ${hidden ? "pr-2.5" : "pr-3.5"} ${LOOK[level]}`}
        >
          {level === "normal" ? (
            <Rings
              dense
              animate={false}
              rings={[{ metric: "time", value: fraction }]}
              label={`${Math.round(fraction * 100)}% of the time is left`}
              className="size-6 flex-none"
            />
          ) : (
            <TimerIcon
              aria-hidden
              weight="fill"
              size={20}
              className={`flex-none ${level === "critical" ? "animate-ring-pulse" : ""}`}
            />
          )}
          {/* Hidden time: the element stays for the description, with `hidden`. */}
          <span
            id={timeId}
            role="timer"
            hidden={hidden}
            className={`numeral text-center text-callout ${secondsLeft >= 3600 ? "min-w-[7ch]" : "min-w-[4.5ch]"}`}
          >
            {formatDuration(secondsLeft)}
          </span>
        </button>
      ) : null}
      <p ref={status} role="status" className="sr-only"></p>
    </>
  );
}
