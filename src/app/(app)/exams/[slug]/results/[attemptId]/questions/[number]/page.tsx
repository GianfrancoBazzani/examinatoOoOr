import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ReviewCard } from "@/components/results/review-card";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { resultsPath, reviewPath } from "@/lib/attempt-api";
import { requirePageUser } from "@/lib/auth/session";
import { getReviewQuestion } from "@/lib/data/results";
import { questionMarkdown } from "@/lib/exam/markdown-text";

// The review of one question (spec 15.3, STYLE 13.9). This page is the only place where the
// answer key (the correct options and the explanation) goes to a browser, and only for a
// finished attempt of the signed-in student: getReviewQuestion gives null for an attempt in
// progress, thus the page shows "Not found". The review of a finished attempt is always open,
// also during a retake.

/** A position in the document: digits with no leading zero ("7", not "07", "7abc", or "1.0"). */
const NUMBER = /^[1-9][0-9]*$/;

export default function ReviewPage({ params }: PageProps<"/exams/[slug]/results/[attemptId]/questions/[number]">) {
  return (
    <Suspense
      fallback={
        <Skeleton
          className="max-w-180"
          bars={[
            "h-4 w-32 rounded-full",
            "mt-2 h-10 w-40 rounded-full lg:h-15",
            "mt-6 h-96 w-full rounded-card",
            "mt-6 h-11 w-full rounded-full",
          ]}
        />
      }
    >
      <ReviewContent params={params} />
    </Suspense>
  );
}

async function ReviewContent({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string; number: string }>;
}) {
  const { slug, attemptId, number: numberText } = await params;
  const valid = NUMBER.test(numberText);
  const { user } = await requirePageUser(
    valid ? reviewPath(slug, attemptId, Number(numberText)) : resultsPath(slug, attemptId),
  );
  if (!valid) notFound();
  const data = await getReviewQuestion(user.id, slug, attemptId, Number(numberText));
  if (!data) notFound();

  const copyText = questionMarkdown({
    examTitle: data.title,
    number: data.number,
    questionCount: data.questionCount,
    question: data.question,
    selected: data.selected,
  });
  const hasPrevious = data.number > 1;
  const hasNext = data.number < data.questionCount;

  return (
    <div className="max-w-180">
      <PageHeader eyebrow={data.title} eyebrowLang={data.language} title="Review" />
      <div className="mt-6">
        <ReviewCard data={data} copyText={copyText} />
      </div>
      <nav aria-label="Questions" className="mt-6">
        {hasPrevious || hasNext ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {hasPrevious ? (
              <Link
                href={reviewPath(data.slug, data.attemptId, data.number - 1)}
                className={buttonClass("gray", "md", "w-full")}
              >
                <CaretLeftIcon aria-hidden weight="bold" size={16} />
                Previous question
              </Link>
            ) : null}
            {hasNext ? (
              <Link
                href={reviewPath(data.slug, data.attemptId, data.number + 1)}
                className={buttonClass("tinted", "md", "w-full sm:col-start-2")}
              >
                Next question
                <CaretRightIcon aria-hidden weight="bold" size={16} />
              </Link>
            ) : null}
          </div>
        ) : null}
        <div className="mt-3 flex justify-center">
          <Link href={resultsPath(data.slug, data.attemptId)} className={buttonClass("plain", "md")}>
            Back to results
          </Link>
        </div>
      </nav>
    </div>
  );
}
