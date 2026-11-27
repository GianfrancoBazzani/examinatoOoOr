import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { Runner, type RunnerQuestion } from "@/components/runner/runner";
import { Skeleton } from "@/components/ui/skeleton";
import { resultsPath } from "@/lib/attempt-api";
import { requirePageUser } from "@/lib/auth/session";
import { getRunnerData } from "@/lib/data/attempts";
import { optionLetter } from "@/lib/exam/letters";
import { QUESTION_TYPES } from "@/lib/exam/types";

// The runner (spec 14.3). The page renders each prompt and each option with
// Markdown on the server and gives the elements to the runner (spec 7.9). The
// props contain no correct flag and no explanation: getRunnerData gives the
// public questions only. A render never changes data: a finished attempt
// opens its results page, and an attempt that is "Time ended" stays as it is.

/** STYLE 13.4: a question of more than 140 characters uses the body text. */
const LONG_PROMPT = 140;

export default function RunnerPage({ params }: PageProps<"/exams/[slug]/attempt/[attemptId]">) {
  return (
    <Suspense fallback={<RunnerSkeleton />}>
      <RunnerContent params={params} />
    </Suspense>
  );
}

/** The question card while the runner loads (STYLE 11.16). */
function RunnerSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas pt-safe">
      <div className="mx-auto w-full max-w-180 px-4 pt-[5.75rem] md:px-6">
        <Skeleton
          className="rounded-card bg-surface p-5 lg:p-8"
          bars={[
            "h-3 w-28 rounded-full",
            "mt-3 h-6 w-full rounded-full",
            "mt-2 h-6 w-2/3 rounded-full",
            "mt-5 h-3 w-36 rounded-full",
            "mt-3 h-14 w-full rounded-block",
            "mt-2.5 h-14 w-full rounded-block",
            "mt-2.5 h-14 w-full rounded-block",
          ]}
        />
      </div>
    </div>
  );
}

async function RunnerContent({ params }: { params: Promise<{ slug: string; attemptId: string }> }) {
  const { user } = await requirePageUser();
  const { slug, attemptId } = await params;
  const result = await getRunnerData(user.id, slug, attemptId);
  if (result.kind === "finished") redirect(resultsPath(slug, attemptId));
  if (result.kind === "not_found") notFound();
  const { data } = result;

  const questions: RunnerQuestion[] = data.questions.map((question) => ({
    id: question.id,
    type: question.type,
    instruction: QUESTION_TYPES[question.type].instruction,
    points: question.points,
    prompt: <Markdown source={question.prompt} lang={data.language} />,
    longPrompt: question.prompt.length > LONG_PROMPT,
    options: question.options.map((option, index) => ({
      id: option.id,
      letter: optionLetter(index),
      content: <Markdown source={option.text} lang={data.language} />,
    })),
  }));

  return (
    <Runner
      attemptId={data.attemptId}
      slug={data.slug}
      title={data.title}
      language={data.language}
      questions={questions}
      initialAnswers={data.answers}
      initialFlags={data.flags}
      deadlineAt={data.deadlineAt}
      timeLimitSeconds={data.timeLimitSeconds}
      timeEnded={data.timeEnded}
    />
  );
}
