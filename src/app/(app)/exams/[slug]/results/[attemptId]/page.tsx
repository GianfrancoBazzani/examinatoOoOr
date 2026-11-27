import { CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { LeaderboardSwitch } from "@/components/leaderboard/leaderboard-switch";
import { PageHeader } from "@/components/page-header";
import { ReviewList } from "@/components/results/review-list";
import { Rings, type Metric } from "@/components/rings";
import { Banner } from "@/components/ui/banner";
import { Chip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { leaderboardPath, resultsPath, runnerPath } from "@/lib/attempt-api";
import { requirePageUser } from "@/lib/auth/session";
import { confirmOf, getExamPage } from "@/lib/data/exams";
import { getLeaderboardSwitchState } from "@/lib/data/leaderboard";
import { getResults, type ResultsData } from "@/lib/data/results";
import { percentFloor } from "@/lib/exam/score";
import { formatDuration, plural, wholeMinutes } from "@/lib/format";

// The results page (spec 15.2, STYLE 13.8): a finished attempt of the signed-in student. The
// title, the pass mark, and the questions come from the version of the attempt (spec 9.2). An
// attempt in progress opens the runner. The page shows the result of each question, and no
// part of the answer key.
export default function ResultsPage({ params }: PageProps<"/exams/[slug]/results/[attemptId]">) {
  return (
    <Suspense
      fallback={
        <Skeleton
          className="max-w-180"
          bars={[
            "h-4 w-32 rounded-full",
            "mt-2 h-10 w-40 rounded-full lg:h-15",
            "mt-6 h-112 w-full rounded-panel",
            "mt-10 h-7 w-32 rounded-full",
            "mt-3 h-64 w-full rounded-card",
          ]}
        />
      }
    >
      <ResultsContent params={params} />
    </Suspense>
  );
}

async function ResultsContent({ params }: { params: Promise<{ slug: string; attemptId: string }> }) {
  const { slug, attemptId } = await params;
  const { user } = await requirePageUser(resultsPath(slug, attemptId));
  const [result, viewer] = await Promise.all([
    getResults(user.id, slug, attemptId),
    getLeaderboardSwitchState(user.id, slug),
  ]);
  if (result.kind === "in_progress") redirect(runnerPath(slug, attemptId));
  if (result.kind === "not_found") notFound();
  const { data } = result;

  return (
    <div className="max-w-180">
      <PageHeader eyebrow={data.title} eyebrowLang={data.language} title="Results" />
      <Hero data={data} />
      {data.state === "timed_out" ? (
        <div className="mt-6">
          <Banner tone="info" title="The time ended. The app submitted your saved answers." />
        </div>
      ) : null}
      {viewer?.hasFinishedAttempt ? (
        // The leaderboard card (spec 15.2, item 5): the switch of spec 17.1 and a link to the leaderboard.
        <div className="mt-6 rounded-card bg-surface p-4 lg:p-5">
          <LeaderboardSwitch slug={data.slug} initialOn={viewer.hasEntry} />
          <div className="mt-3 border-t border-separator pt-1">
            <Link
              href={leaderboardPath(data.slug)}
              className="inline-flex min-h-11 items-center text-callout font-semibold text-accent"
            >
              Show the leaderboard
            </Link>
          </div>
        </div>
      ) : null}
      {data.canRetry ? <TryAgain userId={user.id} slug={data.slug} /> : null}
      <section aria-labelledby="review-title" className="mt-10">
        <h2 id="review-title" className="text-title-2">
          Questions
        </h2>
        <div className="mt-3">
          <ReviewList slug={data.slug} attemptId={data.attemptId} language={data.language} rows={data.rows} />
        </div>
      </section>
    </div>
  );
}

// The ring values of spec 15.1 and the text alternative of STYLE 12.8, in the order Score,
// Progress, Time. An exam with no time limit has no Time ring.
function ringsOf(data: ResultsData, percent: number): { rings: { metric: Metric; value: number }[]; label: string } {
  const rings: { metric: Metric; value: number }[] = [
    { metric: "score", value: data.maxPoints > 0 ? data.scorePoints / data.maxPoints : 0 },
    { metric: "progress", value: data.questionCount > 0 ? data.answeredCount / data.questionCount : 0 },
  ];
  const parts = [
    `Score ${percent}%`,
    `pass mark ${data.passMarkPercent}%`,
    `progress ${data.answeredCount} of ${data.questionCount}`,
  ];
  if (data.timeLimitSeconds !== null) {
    // The ring stops at a full circle (STYLE 12.6), thus the label stops at the limit too.
    const used = Math.min(data.durationSeconds, data.timeLimitSeconds);
    rings.push({ metric: "time", value: used / data.timeLimitSeconds });
    // A label for a screen reader: words, not the "min" of `formatMinutes`.
    parts.push(`time ${wholeMinutes(used)} of ${plural(wholeMinutes(data.timeLimitSeconds), "minute", "minutes")}`);
  }
  return { rings, label: parts.join(", ") };
}

// Items 2 to 4 of STYLE 13.8: the ring set of 208px with the score in the center, the chip and
// the pass mark, and the numbers in one row. The text is on the surface of the card, not on
// the halo.
function Hero({ data }: { data: ResultsData }) {
  const percent = percentFloor(data.scorePoints, data.maxPoints);
  const { rings, label } = ringsOf(data, percent);
  const timed = data.timeLimitSeconds !== null;

  return (
    <section aria-label="Score" className="mt-6 rounded-panel bg-surface p-5 lg:p-8">
      <Rings rings={rings} passMark={data.passMarkPercent / 100} bead label={label} className="mx-auto size-52">
        <p className="numeral text-title-1">
          {percent}
          <span className="text-footnote text-ink-muted">%</span>
        </p>
      </Rings>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        {data.passed ? (
          <Chip tone="success" icon={<CheckCircleIcon aria-hidden weight="fill" size={16} />}>
            Passed
          </Chip>
        ) : (
          <Chip tone="danger" icon={<XCircleIcon aria-hidden weight="fill" size={16} />}>
            Failed
          </Chip>
        )}
        <p className="text-subhead text-ink-muted">Pass mark {data.passMarkPercent}%</p>
      </div>
      <dl
        className={`mt-6 grid divide-x divide-separator border-t border-separator pt-5 text-center ${timed ? "grid-cols-3" : "grid-cols-2"}`}
      >
        <div className="min-w-0">
          <dt className="text-footnote text-ink-muted">Score</dt>
          <dd className="numeral text-title-2 text-score">
            {percent}
            <span className="text-footnote text-ink-muted">%</span>
          </dd>
          <dd className="text-balance text-footnote text-ink-muted">
            {data.scorePoints} of {plural(data.maxPoints, "point", "points")}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-footnote text-ink-muted">Progress</dt>
          <dd className="numeral text-title-2 text-progress">
            {data.answeredCount}
            <span className="text-footnote text-ink-muted">/{data.questionCount}</span>
          </dd>
        </div>
        {timed ? (
          <div className="min-w-0">
            <dt className="text-footnote text-ink-muted">Time</dt>
            <dd className="numeral text-title-2 text-time">{formatDuration(data.durationSeconds)}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

// "Try again" (spec 15.2, item 6): the same button as "Start exam". The dialog shows the values of
// the current version, because a new attempt uses the current version (spec 9.2). The button
// shows only when the exam page would offer a start: with an attempt in progress or "Time
// ended", the start would open or finish that attempt, not a new one.
async function TryAgain({ userId, slug }: { userId: string; slug: string }) {
  const page = await getExamPage(userId, slug);
  if (!page || page.action !== "start") return null;
  return (
    <div className="mt-6">
      <StartExamButton
        slug={page.slug}
        label="Try again"
        confirm={confirmOf(page)}
      />
    </div>
  );
}
