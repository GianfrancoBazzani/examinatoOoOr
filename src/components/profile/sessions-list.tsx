"use client";

import { useState } from "react";
import { LocalDate } from "@/components/local-date";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { endOtherSessionsAction, endSessionAction } from "@/lib/actions/sessions";

export type SessionItem = { id: string; createdAt: string; device: string; current: boolean };

const FAILED = "The session was not ended. Try again.";
const FAILED_ALL = "The other sessions were not ended. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// The Sessions list of spec 18 and the button "Sign out of other sessions".
// Each action calls refresh(), thus the page sends the new list.
export function SessionsList({ sessions }: { sessions: SessionItem[] }) {
  // The id of the session that ends, or "others".
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<{ ok: boolean }>, failed: string) {
    if (busy) return;
    setBusy(key);
    setError(null);
    try {
      const { ok } = await action();
      if (!ok) setError(failed);
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(null);
  }

  const hasOthers = sessions.some((session) => !session.current);

  return (
    <>
      {error ? (
        <div className="mb-3">
          <Banner tone="danger" title={error} />
        </div>
      ) : null}
      <ul role="list" className="overflow-hidden rounded-card bg-surface">
        {sessions.map((session, index) => (
          <li key={session.id} className="flex min-h-16 items-center gap-3 px-4">
            <div
              className={`flex min-w-0 flex-1 items-center justify-between gap-3 py-3${index < sessions.length - 1 ? " border-b border-separator" : ""}`}
            >
              <div className="min-w-0">
                <p className="truncate text-headline">{session.device}</p>
                <p className="truncate text-footnote text-ink-muted">
                  Signed in <LocalDate iso={session.createdAt} />
                </p>
              </div>
              {session.current ? (
                <Chip tone="neutral">This device</Chip>
              ) : (
                <Button
                  variant="gray"
                  size="sm"
                  busy={busy === session.id}
                  aria-label={`Sign out of ${session.device}`}
                  onClick={() => run(session.id, () => endSessionAction(session.id), FAILED)}
                  className="flex-none"
                >
                  Sign out
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {hasOthers ? (
        <Button
          variant="gray"
          size="lg"
          busy={busy === "others"}
          onClick={() => run("others", endOtherSessionsAction, FAILED_ALL)}
          className="mt-6 w-full md:w-auto"
        >
          Sign out of other sessions
        </Button>
      ) : null}
    </>
  );
}
