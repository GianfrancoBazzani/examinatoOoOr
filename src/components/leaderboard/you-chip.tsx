import { Chip } from "@/components/ui/chip";
import { getPageSession } from "@/lib/auth/session";
import { getLeaderboardViewer } from "@/lib/data/leaderboard";

/**
 * The chip "You" of spec 17.3, on the own row of a signed-in student. Each row
 * renders it below its own <Suspense>: the list needs no session, and the page
 * compares positions on the server, thus no user id goes to the browser. All
 * rows of one request share one read of the session and of the viewer.
 */
export async function YouChip({ slug, position }: { slug: string; position: number }) {
  const session = await getPageSession();
  if (!session) return null;
  const viewer = await getLeaderboardViewer(session.user.id, slug);
  if (viewer?.position !== position) return null;
  // STYLE 13.13: the chip is never cut.
  return (
    <span className="flex flex-none">
      <Chip tone="accent">You</Chip>
    </span>
  );
}
