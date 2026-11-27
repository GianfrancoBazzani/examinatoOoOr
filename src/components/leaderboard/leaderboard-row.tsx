import { Suspense } from "react";
import { YouChip } from "@/components/leaderboard/you-chip";
import type { LeaderboardRow as Row } from "@/lib/data/leaderboard";
import { percentFloor } from "@/lib/exam/score";
import { formatDuration, initials } from "@/lib/format";

/**
 * One row of a leaderboard (STYLE 13.13, spec 17.3): the rank, the initials,
 * the name, `31:02 · attempt 2`, and the percent. It renders the <li>; the
 * parent renders the <ul> and uses the position as the key.
 */
export function LeaderboardRow({ slug, row }: { slug: string; row: Row }): React.JSX.Element {
  const percent = percentFloor(row.scorePoints, row.maxPoints);
  return (
    <li className="group flex min-h-16 items-center gap-3 px-4">
      <span className="numeral w-8 flex-none text-center text-headline text-ink-muted">{row.rank}</span>
      <span
        aria-hidden
        className="grid size-11 flex-none place-items-center rounded-full bg-fill text-headline"
      >
        {initials(row.name)}
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3 group-last:border-b-0">
        <span className="block min-w-0">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-headline">{row.name}</span>
            <Suspense>
              <YouChip slug={slug} position={row.position} />
            </Suspense>
          </span>
          <span className="block truncate text-footnote text-ink-muted">
            {formatDuration(row.durationSeconds)} · attempt {row.attemptNumber}
          </span>
        </span>
        <span className="numeral flex-none text-title-3 text-score">
          {percent}
          <span className="text-footnote text-ink-muted">%</span>
        </span>
      </span>
    </li>
  );
}
