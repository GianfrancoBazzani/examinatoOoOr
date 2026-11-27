import Link from "next/link";
import { LeaderboardSwitch } from "@/components/leaderboard/leaderboard-switch";
import { buttonClass } from "@/components/ui/button";
import { leaderboardPath } from "@/lib/attempt-api";
import { getPageSession } from "@/lib/auth/session";
import { getLeaderboardViewer } from "@/lib/data/leaderboard";

/**
 * The card at the top of the leaderboard of an exam (spec 17.4). A visitor
 * gets a link to the sign-in page, and no switch and no rank. A signed-in
 * student gets the switch, and the rank with an entry, also above 100.
 */
export async function ViewerCard({ slug, className }: { slug: string; className?: string }) {
  const session = await getPageSession();
  if (!session) {
    return (
      <div className={`rounded-card bg-surface p-4 lg:p-5 ${className ?? ""}`}>
        <Link href={`/sign-in?next=${encodeURIComponent(leaderboardPath(slug))}`} className={buttonClass("tinted", "md", "w-full md:w-auto")}>
          Sign in to show your score
        </Link>
      </div>
    );
  }

  const viewer = await getLeaderboardViewer(session.user.id, slug);
  if (!viewer) return null;

  return (
    <div className={`rounded-card bg-surface p-4 lg:p-5 ${className ?? ""}`}>
      {viewer.hasFinishedAttempt ? (
        <>
          <LeaderboardSwitch slug={slug} initialOn={viewer.hasEntry} />
          {viewer.hasEntry && viewer.rank !== null ? (
            <p className="mt-3 border-t border-separator pt-3 text-body">
              Your rank: {viewer.rank} of {viewer.total}
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-body text-ink-muted">Finish this exam to show your score here.</p>
      )}
    </div>
  );
}
