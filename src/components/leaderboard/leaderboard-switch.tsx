"use client";

import { useRef, useState } from "react";
import { useResetWhenShown } from "@/components/exams/use-reset-when-shown";
import { Banner } from "@/components/ui/banner";
import { Switch } from "@/components/ui/switch";
import { setLeaderboardEntryAction } from "@/lib/actions/leaderboard";

/**
 * The switch of spec 17.1. It shows the state that the server confirmed. While
 * the action runs, it shows the requested position and is disabled with
 * `aria-disabled` (it keeps the keyboard focus, STYLE 11.10). If the
 * action fails, it goes back to the state of the answer (or to its previous
 * position) and a banner tells the student. Thus a student never sees "off"
 * while the entry exists.
 */
export function LeaderboardSwitch({ slug, initialOn }: { slug: string; initialOn: boolean }): React.JSX.Element {
  // The state that the server confirmed last, and the prop that it came with.
  const [confirmed, setConfirmed] = useState({ on: initialOn, prop: initialOn });
  // The requested position while the action runs.
  const [pending, setPending] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  // A second change in the same frame does not see the state yet.
  const running = useRef(false);

  // A new render of the page from the server (for example the refresh() of the
  // action) brings the state of the database: it replaces the local state.
  if (confirmed.prop !== initialOn) setConfirmed({ on: initialOn, prop: initialOn });

  // Next.js keeps a page that the student left: the banner of an old failure
  // does not show again when the page shows again.
  useResetWhenShown(() => setFailed(false));

  async function change(next: boolean) {
    if (running.current) return;
    running.current = true;
    const previous = confirmed.on;
    setPending(next);
    setFailed(false);
    let on = previous;
    try {
      const result = await setLeaderboardEntryAction(slug, next);
      on = result.on;
      if (!result.ok) setFailed(true);
    } catch {
      setFailed(true);
    }
    setConfirmed((state) => ({ on, prop: state.prop }));
    setPending(null);
    running.current = false;
  }

  return (
    <div className="grid gap-3">
      {failed ? (
        <Banner tone="danger" title="The change is not saved">
          Try again.
        </Banner>
      ) : null}
      <Switch
        label="Show my best score on the public leaderboard"
        help="All visitors of this app see your display name, your best score, its time, and the number of that attempt."
        checked={pending ?? confirmed.on}
        disabled={pending !== null}
        onChange={change}
      />
    </div>
  );
}
