import { CaretRightIcon, CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ShowResultsButton } from "@/components/exams/show-results-button";
import { LeaderboardSwitch } from "@/components/leaderboard/leaderboard-switch";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { LocalDate } from "@/components/local-date";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/page-header";
import { Banner } from "@/components/ui/banner";
import { buttonClass } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Skeleton } from "@/components/ui/skeleton";
import { examPath, leaderboardPath, resultsPath, runnerPath } from "@/lib/attempt-api";
import { requirePageUser } from "@/lib/auth/session";
import { confirmOf, getExamPage, type ExamPageAttempt, type ExamPageData } from "@/lib/data/exams";
import { getLeaderboardSwitchState } from "@/lib/data/leaderboard";
import { percentFloor } from "@/lib/exam/score";
import { formatMinutes, plural } from "@/lib/format";

// Spec 13.2: the title, the description, the facts, the main action, the attempts of the
// student, and the leaderboard link with the switch.
export default function ExamPage({ params }: PageProps<"/exams/[slug]">) {
  return (
    <Suspense
      fallback={
        <Skeleton
          className="max-w-180"
          bars={[
            "h-4 w-16 rounded-full",
            "mt-2 h-10 w-64 max-w-full rounded-full lg:h-15",
            "mt-4 h-4 w-full rounded-full",
            "mt-2 h-4 w-3/4 rounded-full",
            "mt-6 h-22 w-full rounded-card md:h-14",
            "mt-6 h-12 w-full rounded-full md:w-40",
          ]}
        />
      }
    >
      <ExamContent params={params} />
    </Suspense>
  );
}

async function ExamContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user } = await requirePageUser(examPath(slug));
  const [page, viewer] = await Promise.all([getExamPage(user.id, slug), getLeaderboardSwitchState(user.id, slug)]);
  if (!page) notFound();

  return (
    <div className="max-w-180">
      <PageHeader eyebrow="Exam" title={page.title} lang={page.language} />
      {page.description ? (
        <Markdown source={page.description} lang={page.language} className="mt-2 text-body text-ink-muted" />
      ) : null}
      <ul
        role="list"
        className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 rounded-card bg-surface p-4 text-headline md:grid-cols-4 lg:p-5"
      >
        {facts(page).map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      {page.examStatus === "archived" ? (
        <div className="mt-6">
          <Banner tone="info" title="This exam is closed" />
        </div>
      ) : null}
      <MainAction page={page} />
      {page.attempts.length > 0 ? <YourAttempts slug={page.slug} attempts={page.attempts} /> : null}
      <section aria-labelledby="leaderboard-title" className="mt-10">
        {/* STYLE 11.5: a title with a chevron is a link. */}
        <h2 id="leaderboard-title" className="min-w-0 text-title-2">
          <Link href={leaderboardPath(page.slug)} className="inline-flex min-h-11 items-center gap-1">
            Leaderboard
            <CaretRightIcon aria-hidden weight="bold" size={16} className="text-ink-muted" />
          </Link>
        </h2>
        {/* The switch shows only with a finished attempt (spec 13.2 and 17.1). */}
        {viewer?.hasFinishedAttempt ? (
          <div className="mt-2 rounded-card bg-surface p-4 lg:p-5">
            <LeaderboardSwitch slug={page.slug} initialOn={viewer.hasEntry} />
          </div>
        ) : null}
      </section>
    </div>
  );
}

// The facts of spec 13.2: questions, time limit, pass mark, and the attempts that the student used.
function facts(page: ExamPageData): string[] {
  return [
    plural(page.questionCount, "question", "questions"),
    page.timeLimitSeconds === null ? "No time limit" : formatMinutes(page.timeLimitSeconds),
    `Pass mark ${page.passMarkPercent}%`,
    page.maxAttempts === null
      ? plural(page.attemptsUsed, "attempt", "attempts")
      : `${page.attemptsUsed} of ${plural(page.maxAttempts, "attempt", "attempts")}`,
  ];
}

// The main action of spec 13.2. "closed" has no button: the banner above says it.
function MainAction({ page }: { page: ExamPageData }) {
  switch (page.action) {
    case "continue":
      return page.activeAttemptId ? (
        <div className="mt-6">
          <Link
            href={runnerPath(page.slug, page.activeAttemptId)}
            className={buttonClass("primary", "lg", "w-full md:w-auto")}
          >
            Continue exam
          </Link>
        </div>
      ) : null;
    case "show_results":
      return page.activeAttemptId ? (
        <div className="mt-6">
          <ShowResultsButton attemptId={page.activeAttemptId} />
        </div>
      ) : null;
    case "start":
      return (
        <div className="mt-6">
          <StartExamButton
            slug={page.slug}
            label="Start exam"
            confirm={confirmOf(page)}
          />
        </div>
      );
    case "used_all":
      return <p className="mt-6 text-body text-ink-muted">You used all attempts</p>;
    case "closed":
      return null;
  }
}

// The chip of an attempt (STYLE 11.2). "Time ended" uses the neutral chip.
function AttemptChip({ attempt }: { attempt: ExamPageAttempt }) {
  if (attempt.state === "in_progress") return <Chip tone="accent">In progress</Chip>;
  if (attempt.state === "time_ended") return <Chip tone="neutral">Time ended</Chip>;
  return attempt.passed ? (
    <Chip tone="success" icon={<CheckCircleIcon aria-hidden weight="fill" size={16} />}>
      Passed
    </Chip>
  ) : (
    <Chip tone="danger" icon={<XCircleIcon aria-hidden weight="fill" size={16} />}>
      Failed
    </Chip>
  );
}

// "Your attempts" of spec 13.2: a grouped list (STYLE 11.4), one row with two lines for each
// attempt. A row of a finished attempt opens its results page.
function YourAttempts({ slug, attempts }: { slug: string; attempts: ExamPageAttempt[] }) {
  return (
    <section aria-labelledby="attempts-title" className="mt-10">
      <h2 id="attempts-title" className="text-title-2">
        Your attempts
      </h2>
      <ul role="list" className="mt-3 overflow-hidden rounded-card bg-surface">
        {attempts.map((attempt) => {
          const finished = attempt.state === "submitted" || attempt.state === "timed_out";
          const content = (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3 group-last:border-b-0">
              <span className="block min-w-0">
                <span className="block truncate text-headline">Attempt {attempt.number}</span>
                <span className="block truncate text-footnote text-ink-muted">
                  <LocalDate iso={attempt.startedAt} />
                </span>
              </span>
              <span className="flex flex-none items-center gap-2">
                {attempt.scorePoints !== null && attempt.maxPoints !== null ? (
                  <span className="numeral text-headline">{percentFloor(attempt.scorePoints, attempt.maxPoints)}%</span>
                ) : null}
                <AttemptChip attempt={attempt} />
                {finished ? <CaretRightIcon aria-hidden weight="bold" size={13} className="text-ink-faint" /> : null}
              </span>
            </span>
          );
          return (
            <li key={attempt.id} className="group">
              {finished ? (
                <Link
                  href={resultsPath(slug, attempt.id)}
                  className="pressable hoverable flex min-h-16 items-center gap-3 px-4 -outline-offset-2"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex min-h-16 items-center gap-3 px-4">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
