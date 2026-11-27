import { TrophyIcon } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function LeaderboardPage() {
  return (
    <>
      <PageHeader title="Leaderboard" />
      <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <EmptyState
          icon={<TrophyIcon size={28} />}
          title="No results yet"
          text="The ranking shows here after the first exam."
        />
      </div>
    </>
  );
}
