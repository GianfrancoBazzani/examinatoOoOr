import { CaretRightIcon, TrophyIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { leaderboardPath } from "@/lib/attempt-api";
import { listLeaderboards } from "@/lib/data/leaderboard";
import { plural } from "@/lib/format";

// The list of leaderboards (spec 17.4). A public page: it reads no session.
export default function LeaderboardsPage() {
  return (
    <div className="max-w-180">
      <PageHeader title="Leaderboard" />
      <Suspense
        fallback={<Skeleton className="mt-6 lg:mt-10" bars={["h-40 w-full rounded-card"]} />}
      >
        <LeaderboardList />
      </Suspense>
    </div>
  );
}

async function LeaderboardList() {
  // The list reads the database at each request, not while `next build` renders the static shell.
  await connection();
  const boards = await listLeaderboards();

  if (boards.length === 0) {
    return (
      <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <EmptyState
          icon={<TrophyIcon size={28} />}
          title="No results yet"
          text="The ranking shows here after the first exam."
        />
      </div>
    );
  }

  // A grouped list (STYLE 11.4): one row for each exam with an entry.
  return (
    <ul role="list" className="mt-6 overflow-hidden rounded-card bg-surface lg:mt-10">
      {boards.map((board) => (
        <li key={board.slug} className="group">
          <Link
            href={leaderboardPath(board.slug)}
            className="pressable hoverable flex min-h-13 items-center gap-3 px-4 -outline-offset-2"
          >
            <span aria-hidden className="grid size-8 flex-none place-items-center rounded-tile bg-fill">
              <TrophyIcon size={20} />
            </span>
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3.5 group-last:border-b-0">
              <span lang={board.language} className="truncate">
                {board.title}
              </span>
              <span className="flex flex-none items-center gap-1 text-ink-muted">
                {plural(board.entryCount, "student", "students")}
                <CaretRightIcon aria-hidden weight="bold" size={13} className="text-ink-faint" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
