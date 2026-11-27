import { ExamIcon } from "@phosphor-icons/react/ssr";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { ExamItem } from "@/components/exams/exam-item";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/lib/auth/session";
import { listExamsForStudent, type ExamListItem } from "@/lib/data/exams";

// Spec 13.1: the published exams, then the group "Closed".
export default function ExamsPage() {
  return (
    <>
      <PageHeader title="Exams" />
      <Suspense
        fallback={
          <Skeleton
            className="mt-6 grid gap-3 md:grid-cols-2 md:gap-4 lg:mt-10 lg:grid-cols-3"
            bars={[
              "h-16 w-full rounded-card md:h-26",
              "h-16 w-full rounded-card md:h-26",
              "h-16 w-full rounded-card md:h-26",
            ]}
          />
        }
      >
        <ExamsContent />
      </Suspense>
    </>
  );
}

async function ExamsContent() {
  const { user } = await requirePageUser("/exams");
  const { open, closed } = await listExamsForStudent(user.id);

  if (open.length === 0 && closed.length === 0) {
    return (
      <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <EmptyState icon={<ExamIcon size={28} />} title="No exams yet" text="Your exams show here." />
      </div>
    );
  }

  return (
    <>
      {open.length > 0 ? (
        <div className="mt-6 lg:mt-10">
          <ExamList items={open} />
        </div>
      ) : null}
      {closed.length > 0 ? (
        <section aria-labelledby="closed-title" className="mt-6 lg:mt-10">
          <div className="flex items-center justify-between gap-3">
            <h2 id="closed-title" className="min-w-0 text-title-2">
              Closed
            </h2>
          </div>
          <div className="mt-2 lg:mt-3">
            <ExamList items={closed} />
          </div>
        </section>
      ) : null}
    </>
  );
}

// A grouped list in the compact mode (STYLE 11.4), a grid of cards in the medium and wide modes.
function ExamList({ items }: { items: ExamListItem[] }) {
  return (
    <ul
      role="list"
      className="overflow-hidden rounded-card bg-surface md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:rounded-none md:bg-transparent lg:grid-cols-3"
    >
      {items.map((item) => (
        <ExamItem key={item.slug} item={item} />
      ))}
    </ul>
  );
}
