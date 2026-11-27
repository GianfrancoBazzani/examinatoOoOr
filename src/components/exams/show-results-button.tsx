"use client";

import { useRef, useState } from "react";
import { ActionErrorBanner, SIGNED_OUT, type ActionError } from "@/components/exams/action-error-banner";
import { useResetWhenShown } from "@/components/exams/use-reset-when-shown";
import { Button } from "@/components/ui/button";
import type { ApiErrorBody, SubmitBody } from "@/lib/attempt-api";

const NOT_AVAILABLE: ActionError = { title: "This exam is not available", signIn: false };
const NOT_LOADED: ActionError = { title: "The results did not load. Try again.", signIn: false };

/** The address of the results from the answer of the submit endpoint, or null. */
function resultsUrlOf(body: unknown): string | null {
  const url = (body as Partial<SubmitBody> | null)?.resultsUrl;
  return typeof url === "string" && url.startsWith("/") ? url : null;
}

/**
 * "Show results" of an attempt that is "Time ended" (spec 14.9): the submit
 * request with no answers finishes the attempt, then the results page opens.
 */
export function ShowResultsButton({ attemptId }: { attemptId: string }): React.JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
  // A second press in the same frame does not see the state yet.
  const running = useRef(false);

  // After the results page opened, Back can show this page from the cache: the button is usable.
  useResetWhenShown(() => {
    running.current = false;
    setBusy(false);
  });

  async function onClick() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    let next: ActionError = NOT_LOADED;
    try {
      const response = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: [] }),
        cache: "no-store",
      });
      const body: unknown = await response.json().catch(() => null);
      const code = (body as Partial<ApiErrorBody> | null)?.code;
      const url = resultsUrlOf(body);
      if ((response.ok || code === "finished") && url) {
        // A full page load: the results page reads the finished attempt. The button stays busy.
        window.location.assign(url);
        return;
      }
      if (code === "signed_out") next = SIGNED_OUT;
      else if (code === "not_found") next = NOT_AVAILABLE;
    } catch {
      // No answer from the server: NOT_LOADED.
    }
    setError(next);
    setBusy(false);
    running.current = false;
  }

  return (
    <div className="grid gap-3">
      {error ? <ActionErrorBanner error={error} /> : null}
      <Button size="lg" busy={busy} onClick={onClick} className="w-full md:w-auto md:justify-self-start">
        Show results
      </Button>
    </div>
  );
}
