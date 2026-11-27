"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button, buttonClass } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { startAttemptAction } from "@/lib/actions/attempts";
import { formatMinutes } from "@/lib/format";

export type ActionError = { title: string; signIn: boolean };

export const SIGNED_OUT: ActionError = { title: "You are signed out. Sign in again.", signIn: true };

const REASONS: Record<"no_attempts_left" | "closed" | "not_found", ActionError> = {
  no_attempts_left: { title: "You used all attempts", signIn: false },
  closed: { title: "This exam is closed", signIn: false },
  not_found: { title: "This exam is closed", signIn: false },
};

const NO_CONNECTION: ActionError = {
  title: "The app cannot reach the server. Check your connection and try again.",
  signIn: false,
};

/** The banner of an error of a button of the exam page. "Signed out" has a link to the sign-in page. */
export function ActionErrorBanner({ error }: { error: ActionError }): React.JSX.Element {
  return (
    <Banner
      tone="danger"
      title={error.title}
      action={
        error.signIn ? (
          // A full page load: the sign-in page starts with no state of this page.
          <a href="/sign-in" className={buttonClass("gray", "sm")}>
            Sign in
          </a>
        ) : null
      }
    />
  );
}

/**
 * True for the redirect of a Server Action. Next.js rejects the promise of the
 * action with it and already opens the target page (spec 7.5).
 */
function isNavigation(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}

/**
 * The start of an attempt (spec 13.2 and 14.2). With `confirm`, a press opens
 * the dialog first. The button is busy while the action runs, thus a second
 * press does nothing. On success the action opens the runner.
 */
export function StartExamButton({
  slug,
  label,
  confirm,
}: {
  slug: string;
  label: "Start exam" | "Try again";
  confirm: { timeLimitSeconds: number | null; attemptNumber: number; maxAttempts: number | null } | null;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
  // A second press in the same frame does not see the state yet.
  const running = useRef(false);

  async function start() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await startAttemptAction(slug);
      setError(result.reason === "signed_out" ? SIGNED_OUT : REASONS[result.reason]);
    } catch (caught) {
      // The redirect to the runner: the button stays busy until the runner shows.
      if (isNavigation(caught)) return;
      setError(NO_CONNECTION);
    }
    setOpen(false);
    setBusy(false);
    running.current = false;
  }

  // The dialog stays open while the action runs.
  function closeSheet() {
    if (!busy) setOpen(false);
  }

  return (
    <div className="grid gap-3">
      {error ? <ActionErrorBanner error={error} /> : null}
      <Button
        size="lg"
        busy={busy}
        onClick={confirm ? () => setOpen(true) : start}
        className="w-full md:w-auto md:justify-self-start"
      >
        {label}
      </Button>
      {confirm ? (
        <Sheet open={open} onClose={closeSheet} title="Start the exam?">
          <div className="grid gap-2 text-body">
            {confirm.timeLimitSeconds !== null ? (
              <p>Time limit: {formatMinutes(confirm.timeLimitSeconds)}. The timer cannot stop.</p>
            ) : null}
            <p>
              {confirm.maxAttempts !== null
                ? `This is attempt ${confirm.attemptNumber} of ${confirm.maxAttempts}.`
                : `This is attempt ${confirm.attemptNumber}.`}
            </p>
          </div>
          {/* STYLE 11.12: the main action at the top on phone and at the right on desktop. */}
          <div className="mt-6 flex flex-col gap-3 md:flex-row-reverse">
            <Button size="lg" busy={busy} onClick={start} className="w-full md:w-auto">
              Start exam
            </Button>
            <Button variant="gray" size="lg" disabled={busy} onClick={closeSheet} className="w-full md:w-auto">
              Cancel
            </Button>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
