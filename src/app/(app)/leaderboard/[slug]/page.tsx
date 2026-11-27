import { TrophyIcon } from "@phosphor-icons/react/ssr";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { LeaderboardRow } from "@/components/leaderboard/leaderboard-row";
import { ViewerCard } from "@/components/leaderboard/viewer-card";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getLeaderboard } from "@/lib/data/leaderboard";

// The leaderboard of an exam (spec 17.3 and 17.4). A public page. The list
// reads no session. Only the card at the top and the chip "You" read it, each
// below its own <Suspense> (spec 17.5).
export default function LeaderboardPage({ params }: PageProps<"/leaderboard/[slug]">) {
  return (
    <Suspense
      fallback={
        <Skeleton
          className="max-w-180"
          bars={[
            "h-4 w-32 rounded-full",
            "mt-2 h-10 w-56 max-w-full rounded-full lg:h-15",
            "mt-6 h-20 w-full rounded-card lg:mt-10",
            "mt-6 h-64 w-full rounded-card",
          ]}
        />
      }
    >
      <LeaderboardContent params={params} />
    </Suspense>
  );
}

async function LeaderboardContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // The list reads no request data. Without this call, Next.js can prerender the page of a
  // known slug, and the query of the database would run in that prerender (spec 17.5: the page
  // reads the database at each view).
  await connection();
  const board = await getLeaderboard(slug);
  if (!board) notFound();
  // The title of an exam is public only when the exam has an entry (spec 17.5).
  const hasRows = board.rows.length > 0;

  return (
    <div className="max-w-180">
      <PageHeader
        eyebrow={hasRows ? board.title : "Exam"}
        eyebrowLang={hasRows ? board.language : undefined}
        title="Leaderboard"
      />
      <Suspense fallback={<Skeleton className="mt-6 lg:mt-10" bars={["h-20 w-full rounded-card"]} />}>
        <ViewerCard slug={board.slug} className="mt-6 lg:mt-10" />
      </Suspense>
      {hasRows ? (
        <ul role="list" aria-label="Ranking" className="mt-6 overflow-hidden rounded-card bg-surface">
          {board.rows.map((row) => (
            <LeaderboardRow key={row.position} slug={board.slug} row={row} />
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-card bg-surface p-4 lg:p-5">
          <EmptyState
            icon={<TrophyIcon size={28} />}
            title="No results yet"
            text="Finish this exam and turn on the switch to show your score here."
          />
        </div>
      )}
    </div>
  );
}
