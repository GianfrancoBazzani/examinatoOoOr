import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/page-header";
import { Banner } from "@/components/ui/banner";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/lib/auth/session";
import { getExamPage, type ExamPageData } from "@/lib/data/exams";
import { formatMinutes, plural } from "@/lib/format";

// Spec 13.2. In this part: the title, the description, the facts, and the banner of an archived
// exam. Part 3 adds the main action and the attempts, part 4 the leaderboard link.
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
          ]}
        />
      }
    >
      <ExamContent params={params} />
    </Suspense>
  );
}

async function ExamContent({ params }: { params: Promise<{ slug: string }> }) {
  const { user } = await requirePageUser();
  const { slug } = await params;
  const page = await getExamPage(user.id, slug);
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
